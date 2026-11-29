import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import type {
  ActiveSession,
  AuditLog,
  ManagedAccount,
  OnlineParticipant,
  RecordedSession,
  RemoteInputEvent,
  TranscriptSnippet,
  UserRole,
  WhisperMessage
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral fallback secret per server lifecycle when SESSION_SECRET is unset
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const DATA_DIR = path.resolve(__dirname, '.data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

interface StoredAccount extends ManagedAccount {
  passwordHash: string;
}

interface AuthSessionUser {
  uid: string;
  loginId: string;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthSessionUser;
}

interface AuthenticatedSocket extends WebSocket {
  isAlive?: boolean;
  clientId?: string;
  authUser?: AuthSessionUser;
}

interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  messages?: ChatTurnInput[];
  systemInstruction?: string;
  speedMode?: 'standard' | 'fast';
  sessionContext?: string;
}

// ---------- Password Hashing & Token Utilities ----------

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(plain, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function signSessionToken(user: AuthSessionUser): string {
  const payload = {
    uid: user.uid,
    loginId: user.loginId,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): AuthSessionUser | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!timingSafeCompareStrings(signature, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AuthSessionUser & { exp?: number };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.uid || !decoded.loginId || !decoded.role) return null;
    return {
      uid: decoded.uid,
      loginId: decoded.loginId,
      displayName: decoded.displayName,
      email: decoded.email,
      role: decoded.role
    };
  } catch {
    return null;
  }
}

function toPublicAccount(acc: StoredAccount): ManagedAccount {
  return {
    id: acc.id,
    loginId: acc.loginId,
    displayName: acc.displayName,
    email: acc.email,
    role: acc.role,
    status: acc.status,
    createdAt: acc.createdAt,
    createdBy: acc.createdBy,
    isRootAdmin: Boolean(acc.isRootAdmin)
  };
}

// ---------- Account Store (In-Memory + Safe JSON Persistence without Plaintext Secrets) ----------

const accountsMap = new Map<string, StoredAccount>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadPersistedAccounts(): void {
  try {
    ensureDataDir();
    if (!fs.existsSync(ACCOUNTS_FILE)) return;
    const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAccount[];
    if (Array.isArray(parsed)) {
      for (const acc of parsed) {
        if (acc && acc.id && acc.loginId && acc.passwordHash) {
          accountsMap.set(acc.id, acc);
        }
      }
    }
  } catch (err) {
    console.warn('Could not load persisted accounts file:', err);
  }
}

function persistAccounts(): void {
  try {
    ensureDataDir();
    const list = Array.from(accountsMap.values());
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist accounts file:', err);
  }
}

function findAccountByLoginOrEmail(input: string): StoredAccount | undefined {
  const lower = input.trim().toLowerCase();
  for (const acc of accountsMap.values()) {
    if (acc.loginId.toLowerCase() === lower || acc.email.toLowerCase() === lower) {
      return acc;
    }
  }
  return undefined;
}

function isAdminSetupRequired(): boolean {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 4) {
    return false;
  }
  const hasAdmin = Array.from(accountsMap.values()).some(
    (acc) => acc.role === 'admin' && acc.status === 'active'
  );
  return !hasAdmin;
}

loadPersistedAccounts();

// ---------- Gemini Client ----------

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// ---------- Authoritative Real-Time Workspace State ----------

interface ServerWorkspaceState {
  activeSession: ActiveSession;
  whispers: WhisperMessage[];
  transcripts: TranscriptSnippet[];
  auditLogs: AuditLog[];
  remoteInputs: RemoteInputEvent[];
  isScreenSharing: boolean;
  isVoiceCaptureActive: boolean;
  isSimulatingAudio: boolean;
  isRemoteInputAllowed: boolean;
  isRemoteMouseEnabled: boolean;
  remoteCursorPos: { x: number; y: number } | null;
  lastRemoteAction: string;
  keywordTriggers: string[];
  isRecordingSession: boolean;
  recordingDurationSec: number;
  recordedSessions: RecordedSession[];
  remoteScreenFrame: string | null;
  remoteScreenSender: string | null;
}

function createInitialTranscripts(): TranscriptSnippet[] {
  return [
    {
      id: 't_1',
      speaker: 'client',
      speakerName: 'Dr. Michael Chen (Client CTO)',
      text: 'Thanks for meeting with us today Alex. We are looking into migrating our database clusters, but data residency is our top concern.',
      timestamp: '11:15 AM',
      confidence: 0.98,
      sentiment: 'neutral',
      highlightedKeywords: ['database clusters', 'data residency']
    },
    {
      id: 't_2',
      speaker: 'agent',
      speakerName: 'Alex Vance (User)',
      text: 'Absolutely Michael. We have dedicated regions across Europe and North America with strict tenant isolation.',
      timestamp: '11:16 AM',
      confidence: 0.96,
      sentiment: 'positive',
      highlightedKeywords: ['tenant isolation']
    },
    {
      id: 't_3',
      speaker: 'client',
      speakerName: 'Dr. Michael Chen (Client CTO)',
      text: 'What about your SOC2 Type II report and HIPAA compliance certificates? Do you support on-premise key management?',
      timestamp: '11:18 AM',
      confidence: 0.97,
      sentiment: 'inquisitive',
      highlightedKeywords: ['SOC2 Type II', 'HIPAA', 'key management']
    }
  ];
}

function createInitialWhispers(): WhisperMessage[] {
  return [
    {
      id: 'w_1',
      senderName: 'Sarah Jenkins',
      senderRole: 'company_member',
      content: 'Client CTO is asking about KMS keys. Mention our AWS KMS and HashiCorp Vault bring-your-own-key integration.',
      timestamp: '11:18 AM',
      priority: 'normal',
      readByUser: true
    },
    {
      id: 'w_2',
      senderName: 'Sarah Jenkins',
      senderRole: 'company_member',
      content: 'We also have the fresh SOC2 Type II report from September 2026 ready in the portal.',
      timestamp: '11:19 AM',
      priority: 'normal',
      readByUser: true
    }
  ];
}

function createInitialLogs(): AuditLog[] {
  return [
    {
      id: 'l_1',
      timestamp: '11:14:02 AM',
      actor: 'System Daemon',
      role: 'admin',
      action: 'Session Initialized',
      details: 'Real-time multi-PC WebSocket workspace bridge ready',
      severity: 'info'
    }
  ];
}

function createInitialWorkspaceState(): ServerWorkspaceState {
  const initialTranscripts = createInitialTranscripts();
  const initialWhispers = createInitialWhispers();
  return {
    activeSession: {
      id: 'sess_9942',
      userName: 'Alex Vance (Enterprise Account Rep)',
      userEmail: 'alex.vance@omniassist.enterprise',
      assignedMember: 'Sarah Jenkins (VP Solutions Engineering)',
      meetingPlatform: 'Google Meet',
      meetingTitle: 'Cloud Migration & Security Review with GlobalTech',
      status: 'active',
      startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      screenShareActive: true,
      voiceCaptureActive: true,
      whispersCount: initialWhispers.length,
      transcriptsCount: initialTranscripts.length
    },
    whispers: initialWhispers,
    transcripts: initialTranscripts,
    auditLogs: createInitialLogs(),
    remoteInputs: [
      {
        id: 'ri_0',
        timestamp: '11:20 AM',
        senderName: 'Sarah Jenkins (Supervisor)',
        type: 'type_text',
        content: 'https://security.omniassist.enterprise/soc2-type-2.pdf',
        targetApp: 'Active Window (Browser / CRM)'
      }
    ],
    isScreenSharing: true,
    isVoiceCaptureActive: true,
    isSimulatingAudio: false,
    isRemoteInputAllowed: true,
    isRemoteMouseEnabled: false,
    remoteCursorPos: { x: 45, y: 38 },
    lastRemoteAction: 'Remote Mouse Standby (Click Enable Mouse to Control)',
    keywordTriggers: [
      'data residency',
      'pricing',
      'discount',
      'competitor',
      'SOC2',
      'GDPR',
      'HIPAA',
      'key management'
    ],
    isRecordingSession: true,
    recordingDurationSec: 845,
    recordedSessions: [
      {
        id: 'rec_84920',
        sessionTitle: 'Cloud Migration & Security Review with GlobalTech',
        userName: 'Alex Vance (Enterprise Account Rep)',
        userEmail: 'alex.vance@omniassist.enterprise',
        supervisorName: 'Sarah Jenkins (VP Solutions Engineering)',
        meetingPlatform: 'Google Meet',
        duration: '28m 45s',
        recordedAt: 'Yesterday, 04:30 PM',
        status: 'completed',
        fileSize: '48.2 MB',
        transcripts: initialTranscripts,
        whispers: initialWhispers,
        remoteInputs: [
          {
            id: 'ri_1',
            timestamp: '11:21 AM',
            senderName: 'Sarah Jenkins',
            type: 'type_text',
            content: 'https://trust.company.internal/soc2-report-2026.pdf',
            targetApp: 'Active Window (Browser / CRM)'
          }
        ],
        audioMinutes: 29,
        wdaStealthEnforced: true
      },
      {
        id: 'rec_83109',
        sessionTitle: 'Quarterly Renewal & SLA Negotiation with Acme Corp',
        userName: 'Alex Vance (Enterprise Account Rep)',
        userEmail: 'alex.vance@omniassist.enterprise',
        supervisorName: 'David Zhang (Director Customer Success)',
        meetingPlatform: 'Zoom Call',
        duration: '34m 12s',
        recordedAt: 'Oct 30, 02:15 PM',
        status: 'completed',
        fileSize: '62.7 MB',
        transcripts: [
          {
            id: 't_rec1',
            speaker: 'client',
            speakerName: 'Rachel Green (Acme Procurement)',
            text: 'Can we get 99.99% uptime guarantee backed by financial credits?',
            timestamp: '02:22 PM',
            confidence: 0.99,
            sentiment: 'inquisitive',
            highlightedKeywords: ['uptime guarantee', 'financial credits']
          },
          {
            id: 't_rec2',
            speaker: 'agent',
            speakerName: 'Alex Vance',
            text: 'Yes Rachel, our Enterprise Tier includes 99.99% SLA with 10% credit tiering.',
            timestamp: '02:23 PM',
            confidence: 0.98,
            sentiment: 'positive',
            highlightedKeywords: ['99.99% SLA']
          }
        ],
        whispers: [
          {
            id: 'w_rec1',
            senderName: 'David Zhang',
            senderRole: 'company_member',
            content: 'Confirm the 99.99% SLA applies across both primary and secondary availability regions.',
            timestamp: '02:23 PM',
            priority: 'normal',
            readByUser: true
          }
        ],
        remoteInputs: [],
        audioMinutes: 34,
        wdaStealthEnforced: true
      }
    ],
    remoteScreenFrame: null,
    remoteScreenSender: null
  };
}

let workspaceState: ServerWorkspaceState = createInitialWorkspaceState();

// ---------- Express Auth Middlewares ----------

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  // Re-verify non-env account status if stored in accountsMap
  const stored = accountsMap.get(user.uid);
  if (stored && stored.status === 'suspended') {
    res.status(403).json({ error: 'Account is suspended. Contact your Administrator.' });
    return;
  }

  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

// ---------- Server Bootstrap ----------

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. Auth Status (check if first-run admin setup is needed)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json({
      adminSetupRequired: isAdminSetupRequired()
    });
  });

  // 2. One-Time First-Run Root Admin Setup (when ADMIN_PASSCODE env var is unset)
  app.post('/api/auth/setup-admin', (req: Request, res: Response) => {
    if (!isAdminSetupRequired()) {
      res.status(409).json({
        error: 'Root Administrator is already configured. Please sign in with your User ID and Password.'
      });
      return;
    }

    const body = (req.body || {}) as { password?: string; displayName?: string };
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 64)
        : 'Root Administrator';

    if (password.length < 4) {
      res.status(400).json({ error: 'Admin password must be at least 4 characters long.' });
      return;
    }

    const adminAccount: StoredAccount = {
      id: 'acc_root_admin',
      loginId: 'Admin',
      displayName,
      email: 'admin@omniassist.enterprise',
      role: 'admin',
      status: 'active',
      createdAt: new Date().toISOString(),
      createdBy: 'First-Run Setup',
      isRootAdmin: true,
      passwordHash: hashPassword(password)
    };

    accountsMap.set(adminAccount.id, adminAccount);
    persistAccounts();

    const sessionUser: AuthSessionUser = {
      uid: adminAccount.id,
      loginId: adminAccount.loginId,
      displayName: adminAccount.displayName,
      email: adminAccount.email,
      role: 'admin',
      createdAt: adminAccount.createdAt
    };

    const token = signSessionToken(sessionUser);
    res.status(201).json({ token, user: sessionUser });
  });

  // 3. Login with User ID / Email & Password (across any PC)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = (req.body || {}) as { loginId?: string; password?: string };
    const cleanInput = typeof body.loginId === 'string' ? body.loginId.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!cleanInput || !password) {
      res.status(400).json({ error: 'Please enter both User ID and Password.' });
      return;
    }

    // Check provisioned accounts first
    const matched = findAccountByLoginOrEmail(cleanInput);
    if (matched) {
      if (matched.status === 'suspended') {
        res.status(403).json({
          error: `Account "${matched.loginId}" is currently suspended. Contact your Administrator.`
        });
        return;
      }

      // Allow env ADMIN_PASSCODE as override if configured for root Admin
      const envAdminCode = process.env.ADMIN_PASSCODE?.trim();
      const matchesEnvAdmin =
        matched.isRootAdmin &&
        Boolean(envAdminCode) &&
        timingSafeCompareStrings(password, envAdminCode as string);

      if (!matchesEnvAdmin && !verifyPasswordHash(password, matched.passwordHash)) {
        res.status(401).json({ error: `Incorrect password for User ID "${matched.loginId}".` });
        return;
      }

      const sessionUser: AuthSessionUser = {
        uid: matched.id,
        loginId: matched.loginId,
        displayName: matched.displayName,
        email: matched.email,
        role: matched.role,
        createdAt: matched.createdAt
      };
      const token = signSessionToken(sessionUser);
      res.json({ token, user: sessionUser });
      return;
    }

    // Support direct login for 'Admin' when ADMIN_PASSCODE secret is set in environment
    const envAdminCode = process.env.ADMIN_PASSCODE?.trim();
    if (
      envAdminCode &&
      (cleanInput.toLowerCase() === 'admin' || cleanInput.toLowerCase() === 'admin@omniassist.enterprise') &&
      timingSafeCompareStrings(password, envAdminCode)
    ) {
      const envAdminAccount: StoredAccount = {
        id: 'acc_root_admin',
        loginId: 'Admin',
        displayName: 'Root Administrator',
        email: 'admin@omniassist.enterprise',
        role: 'admin',
        status: 'active',
        createdAt: new Date().toISOString(),
        createdBy: 'Environment Secret',
        isRootAdmin: true,
        passwordHash: hashPassword(envAdminCode)
      };
      accountsMap.set(envAdminAccount.id, envAdminAccount);
      persistAccounts();

      const sessionUser: AuthSessionUser = {
        uid: envAdminAccount.id,
        loginId: envAdminAccount.loginId,
        displayName: envAdminAccount.displayName,
        email: envAdminAccount.email,
        role: 'admin',
        createdAt: envAdminAccount.createdAt
      };
      const token = signSessionToken(sessionUser);
      res.json({ token, user: sessionUser });
      return;
    }

    res.status(401).json({
      error: `User ID "${cleanInput}" was not found. Ask your Administrator to create your ID and Password.`
    });
  });

  // 4. Current User Profile
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  // 5. Admin User Management Endpoints (server-persisted for cross-PC login)
  app.get('/api/admin/users', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const users = Array.from(accountsMap.values())
      .map(toPublicAccount)
      .sort((a, b) => (a.isRootAdmin ? -1 : b.isRootAdmin ? 1 : b.createdAt.localeCompare(a.createdAt)));
    res.json({ users });
  });

  app.post('/api/admin/users', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as {
      loginId?: string;
      password?: string;
      displayName?: string;
      email?: string;
      role?: UserRole;
    };

    const cleanId = typeof body.loginId === 'string' ? body.loginId.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const cleanName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 64)
        : cleanId;
    const role: UserRole =
      body.role === 'admin' || body.role === 'company_member' || body.role === 'user'
        ? body.role
        : 'user';

    if (cleanId.length < 2 || cleanId.length > 40) {
      res.status(400).json({ error: 'User ID must be between 2 and 40 characters.' });
      return;
    }
    if (/\s/.test(cleanId)) {
      res.status(400).json({ error: 'User ID cannot contain spaces.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters long.' });
      return;
    }
    if (findAccountByLoginOrEmail(cleanId)) {
      res.status(409).json({ error: `User ID "${cleanId}" already exists. Please choose a unique User ID.` });
      return;
    }

    const newAccount: StoredAccount = {
      id: `acc_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      loginId: cleanId,
      displayName: cleanName,
      email:
        typeof body.email === 'string' && body.email.trim()
          ? body.email.trim()
          : `${cleanId.toLowerCase()}@omniassist.enterprise`,
      role,
      status: 'active',
      createdAt: new Date().toISOString(),
      createdBy: req.authUser?.loginId || req.authUser?.displayName || 'Admin',
      isRootAdmin: false,
      passwordHash: hashPassword(password)
    };

    accountsMap.set(newAccount.id, newAccount);
    persistAccounts();

    res.status(201).json({
      user: toPublicAccount(newAccount),
      issuedCredential: {
        id: newAccount.id,
        loginId: newAccount.loginId,
        displayName: newAccount.displayName,
        role: newAccount.role,
        password
      }
    });
  });

  app.post(
    '/api/admin/users/:id/reset-password',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const target = accountsMap.get(req.params.id);
      if (!target) {
        res.status(404).json({ error: 'User account not found.' });
        return;
      }

      const body = (req.body || {}) as { password?: string };
      const newPassword = typeof body.password === 'string' ? body.password : '';
      if (newPassword.length < 4) {
        res.status(400).json({ error: 'New password must be at least 4 characters long.' });
        return;
      }

      target.passwordHash = hashPassword(newPassword);
      accountsMap.set(target.id, target);
      persistAccounts();

      res.json({
        user: toPublicAccount(target),
        issuedCredential: {
          id: target.id,
          loginId: target.loginId,
          displayName: target.displayName,
          role: target.role,
          password: newPassword
        }
      });
    }
  );

  app.patch(
    '/api/admin/users/:id/status',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const target = accountsMap.get(req.params.id);
      if (!target) {
        res.status(404).json({ error: 'User account not found.' });
        return;
      }
      if (target.isRootAdmin || target.id === req.authUser?.uid) {
        res.status(400).json({ error: 'Cannot suspend the Root Admin or your own active session.' });
        return;
      }

      target.status = target.status === 'active' ? 'suspended' : 'active';
      accountsMap.set(target.id, target);
      persistAccounts();

      res.json({ user: toPublicAccount(target) });
    }
  );

  app.delete(
    '/api/admin/users/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const target = accountsMap.get(req.params.id);
      if (!target) {
        res.status(404).json({ error: 'User account not found.' });
        return;
      }
      if (target.isRootAdmin || target.id === req.authUser?.uid) {
        res.status(400).json({ error: 'Cannot delete the Root Admin or your own active session.' });
        return;
      }

      accountsMap.delete(target.id);
      persistAccounts();

      res.json({ deletedId: target.id });
    }
  );

  // 6. Multi-turn Gemini Chat endpoint (protected by server auth)
  app.post('/api/chat', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as ChatRequestBody;
      const messages = Array.isArray(body.messages) ? body.messages : [];

      if (messages.length === 0) {
        res.status(400).json({ error: 'At least one user message is required.' });
        return;
      }

      const latestMessage = messages[messages.length - 1];
      if (!latestMessage || latestMessage.role !== 'user' || !latestMessage.text?.trim()) {
        res.status(400).json({ error: 'The latest message must be a non-empty user message.' });
        return;
      }

      const previousHistory = messages.slice(0, -1).map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text || '') }]
      }));

      const model =
        body.speedMode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const baseSystemInstruction =
        body.systemInstruction?.trim() ||
        'You are the OmniAssist Supervisor Co-Pilot, helping a Company Member guide a presenter during live enterprise calls. Give concise, actionable advice and ready-to-send HUD prompts.';

      const fullSystemInstruction = body.sessionContext?.trim()
        ? `${baseSystemInstruction}\n\nLive Session Context:\n${body.sessionContext.trim()}`
        : baseSystemInstruction;

      const ai = getGeminiClient();
      const chat = ai.chats.create({
        model,
        history: previousHistory,
        config: {
          systemInstruction: fullSystemInstruction
        }
      });

      const response = await chat.sendMessage({
        message: latestMessage.text.trim()
      });

      const replyText = (response.text ?? '').trim();
      res.json({
        reply: replyText || 'No response generated.',
        model
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected server error calling Gemini API.';
      const status =
        message.includes('GEMINI_API_KEY')
          ? 500
          : message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      console.error('Gemini /api/chat error:', message);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // ---------- HTTP + WebSocket Server for Real-Time Multi-PC Relay ----------

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 2 * 1024 * 1024
  });

  const onlineParticipants = new Map<string, OnlineParticipant>();

  function getOnlineParticipantsList(): OnlineParticipant[] {
    return Array.from(onlineParticipants.values());
  }

  function appendAuditLog(
    actor: string,
    role: UserRole,
    action: string,
    details: string,
    severity: 'info' | 'warning' | 'security' = 'info'
  ): AuditLog {
    const log: AuditLog = {
      id: `l_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      timestamp: new Date().toLocaleTimeString(),
      actor,
      role,
      action,
      details,
      severity
    };
    workspaceState.auditLogs = [log, ...workspaceState.auditLogs.slice(0, 49)];
    return log;
  }

  function broadcastWs(payload: unknown, excludeClientId?: string): void {
    const encoded = JSON.stringify(payload);
    for (const client of wss.clients) {
      const wsClient = client as AuthenticatedSocket;
      if (
        wsClient.readyState === WebSocket.OPEN &&
        wsClient.authUser &&
        (!excludeClientId || wsClient.clientId !== excludeClientId)
      ) {
        wsClient.send(encoded);
      }
    }
  }

  function syncActiveSessionParticipantNames(): void {
    const users = getOnlineParticipantsList();
    const presenter = users.find((u) => u.role === 'user');
    const supervisor = users.find((u) => u.role === 'company_member');
    if (presenter) {
      workspaceState.activeSession.userName = `${presenter.displayName} (${presenter.loginId})`;
      workspaceState.activeSession.userEmail = `${presenter.loginId}@omniassist.enterprise`;
    }
    if (supervisor) {
      workspaceState.activeSession.assignedMember = `${supervisor.displayName} (${supervisor.loginId})`;
    }
  }

  // Periodic recording duration & simulated speech tick (single authoritative server loop)
  const simScript: Array<{ speaker: 'client' | 'agent'; text: string }> = [
    {
      speaker: 'client',
      text: 'Could you walk through how your failover architecture operates if an AWS region suffers an outage?'
    },
    {
      speaker: 'agent',
      text: 'Certainly. We configure active-active multi-region clustering with automated DNS health checks and under 5-second RTO.'
    },
    {
      speaker: 'client',
      text: 'That sounds solid. Do you offer an enterprise volume discount if we onboard 2,500 seats across EMEA and APAC?'
    },
    {
      speaker: 'agent',
      text: 'Yes, for tiers above 1,000 seats our enterprise pricing schedule unlocks tier-3 discounting and dedicated TAM support.'
    }
  ];
  let simIndex = 0;
  let tickCounter = 0;

  const workspaceTickInterval = setInterval(() => {
    if (onlineParticipants.size === 0) return;

    if (workspaceState.isRecordingSession && workspaceState.activeSession.status === 'active') {
      workspaceState.recordingDurationSec += 1;
      if (workspaceState.recordingDurationSec % 5 === 0) {
        broadcastWs({
          type: 'recording:tick',
          recordingDurationSec: workspaceState.recordingDurationSec
        });
      }
    }

    tickCounter += 1;
    if (
      tickCounter % 14 === 0 &&
      workspaceState.isSimulatingAudio &&
      workspaceState.isVoiceCaptureActive &&
      workspaceState.activeSession.status === 'active'
    ) {
      const item = simScript[simIndex % simScript.length];
      simIndex += 1;
      const snippet: TranscriptSnippet = {
        id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        speaker: item.speaker,
        speakerName:
          item.speaker === 'client' ? 'Dr. Michael Chen (Client CTO)' : workspaceState.activeSession.userName,
        text: item.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: 0.97,
        sentiment: item.text.includes('?') ? 'inquisitive' : 'positive',
        highlightedKeywords: workspaceState.keywordTriggers.filter((kw) =>
          item.text.toLowerCase().includes(kw.toLowerCase())
        )
      };
      workspaceState.transcripts = [...workspaceState.transcripts.slice(-99), snippet];
      workspaceState.activeSession.transcriptsCount += 1;
      broadcastWs({
        type: 'transcript:created',
        transcript: snippet,
        transcriptsCount: workspaceState.activeSession.transcriptsCount
      });
    }
  }, 1000);

  // Heartbeat to prune dead sockets
  const wsHeartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const wsClient = client as AuthenticatedSocket;
      if (wsClient.isAlive === false) {
        wsClient.terminate();
        continue;
      }
      wsClient.isAlive = false;
      wsClient.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(workspaceTickInterval);
    clearInterval(wsHeartbeatInterval);
  });

  wss.on('connection', (rawSocket: WebSocket) => {
    const socket = rawSocket as AuthenticatedSocket;
    socket.isAlive = true;
    socket.clientId = `cli_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const authTimeout = setTimeout(() => {
      if (!socket.authUser && socket.readyState === WebSocket.OPEN) {
        socket.close(4001, 'Authentication timeout');
      }
    }, 5000);

    socket.on('pong', () => {
      socket.isAlive = true;
    });

    socket.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      if (!type) return;

      // Authenticate socket handshake
      if (type === 'auth') {
        const token = typeof msg.token === 'string' ? msg.token : '';
        const user = verifySessionToken(token);
        if (!user) {
          socket.send(JSON.stringify({ type: 'auth:error', error: 'Invalid or expired session token.' }));
          socket.close(4003, 'Unauthorized');
          return;
        }
        const stored = accountsMap.get(user.uid);
        if (stored && stored.status === 'suspended') {
          socket.send(JSON.stringify({ type: 'auth:error', error: 'Account is suspended.' }));
          socket.close(4003, 'Suspended');
          return;
        }

        clearTimeout(authTimeout);
        socket.authUser = user;

        const participant: OnlineParticipant = {
          clientId: socket.clientId as string,
          uid: user.uid,
          loginId: user.loginId,
          displayName: user.displayName,
          role: user.role,
          connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        onlineParticipants.set(participant.clientId, participant);
        syncActiveSessionParticipantNames();

        const joinLog = appendAuditLog(
          `${user.displayName} (${user.loginId})`,
          user.role,
          'PC Connected',
          `Authenticated ${user.role.replace('_', ' ')} joined live multi-PC relay`,
          'info'
        );

        socket.send(
          JSON.stringify({
            type: 'state:sync',
            state: workspaceState,
            onlineUsers: getOnlineParticipantsList()
          })
        );

        broadcastWs({
          type: 'presence:update',
          onlineUsers: getOnlineParticipantsList(),
          activeSession: workspaceState.activeSession,
          log: joinLog
        });
        return;
      }

      // Require authenticated socket for all workspace actions
      const user = socket.authUser;
      if (!user) {
        socket.close(4001, 'Unauthenticated');
        return;
      }

      const actorLabel = `${user.displayName} (${user.loginId})`;

      switch (type) {
        case 'whisper:send': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          const content = typeof msg.content === 'string' ? msg.content.trim().slice(0, 1000) : '';
          if (!content) return;
          const whisper: WhisperMessage = {
            id: `w_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            senderName: user.displayName || user.loginId,
            senderRole: user.role === 'admin' ? 'admin' : 'company_member',
            content,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            priority: 'normal',
            readByUser: false
          };
          workspaceState.whispers = [...workspaceState.whispers.slice(-99), whisper];
          workspaceState.activeSession.whispersCount += 1;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Whisper Transmitted',
            `Guidance sent to user HUD: "${content.substring(0, 45)}${content.length > 45 ? '...' : ''}"`,
            'info'
          );
          broadcastWs({
            type: 'whisper:created',
            whisper,
            whispersCount: workspaceState.activeSession.whispersCount,
            log
          });
          break;
        }

        case 'whisper:clear': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          workspaceState.whispers = [];
          const log = appendAuditLog(actorLabel, user.role, 'Whispers Cleared', 'Cleared HUD coaching prompt list', 'info');
          broadcastWs({ type: 'whispers:cleared', log });
          break;
        }

        case 'transcript:add': {
          const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 1000) : '';
          if (!text) return;
          const speaker = msg.speaker === 'agent' ? 'agent' : 'client';
          const snippet: TranscriptSnippet = {
            id: `t_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            speaker,
            speakerName:
              speaker === 'client' ? 'Dr. Michael Chen (Client CTO)' : actorLabel,
            text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            confidence: 0.97,
            sentiment: text.includes('?') ? 'inquisitive' : 'neutral',
            highlightedKeywords: workspaceState.keywordTriggers.filter((kw) =>
              text.toLowerCase().includes(kw.toLowerCase())
            )
          };
          workspaceState.transcripts = [...workspaceState.transcripts.slice(-99), snippet];
          workspaceState.activeSession.transcriptsCount += 1;
          broadcastWs({
            type: 'transcript:created',
            transcript: snippet,
            transcriptsCount: workspaceState.activeSession.transcriptsCount
          });
          break;
        }

        case 'remote:input': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteInputAllowed) {
            const log = appendAuditLog(
              actorLabel,
              user.role,
              'Remote Input Blocked',
              'Supervisor attempted remote typing but write permissions are revoked.',
              'warning'
            );
            broadcastWs({ type: 'audit:added', log });
            return;
          }
          const content = typeof msg.content === 'string' ? msg.content.slice(0, 500) : '';
          if (!content) return;
          const targetApp =
            typeof msg.targetApp === 'string' ? msg.targetApp.slice(0, 80) : 'Active Window (Browser / CRM)';
          const eventType =
            msg.inputType === 'key_combo' || msg.inputType === 'click' || msg.inputType === 'hotkey'
              ? msg.inputType
              : 'type_text';

          const event: RemoteInputEvent = {
            id: `ri_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            senderName: `${user.displayName} (${user.role === 'admin' ? 'Admin' : 'Supervisor'})`,
            type: eventType,
            content,
            targetApp
          };
          workspaceState.remoteInputs = [event, ...workspaceState.remoteInputs.slice(0, 49)];
          workspaceState.lastRemoteAction = `Typed "${content.slice(0, 28)}" into User PC`;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Remote Keystrokes Injected',
            `Typed directly into user PC [${targetApp}]: "${content}"`,
            'info'
          );
          broadcastWs({
            type: 'remote:input',
            event,
            lastRemoteAction: workspaceState.lastRemoteAction,
            log
          });
          break;
        }

        case 'remote:toggle_mouse': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteInputAllowed) {
            const log = appendAuditLog(
              actorLabel,
              user.role,
              'Remote Mouse Blocked',
              'Cannot enable mouse control: Admin has restricted write access.',
              'warning'
            );
            broadcastWs({ type: 'audit:added', log });
            return;
          }
          const next = !workspaceState.isRemoteMouseEnabled;
          workspaceState.isRemoteMouseEnabled = next;
          workspaceState.lastRemoteAction = next
            ? '🖱️ Mouse Control ACTIVE (Moving/Clicking moves User Mouse)'
            : 'Mouse Control Disabled (View Only)';
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Remote Mouse Control Toggled',
            next
              ? 'Company Member enabled hardware mouse pointer control.'
              : 'Company Member disabled remote mouse control.',
            'security'
          );
          broadcastWs({
            type: 'remote:mouse_state',
            isRemoteMouseEnabled: next,
            lastRemoteAction: workspaceState.lastRemoteAction,
            log
          });
          break;
        }

        case 'remote:mouse_move': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteMouseEnabled || !workspaceState.isRemoteInputAllowed) return;
          const x = typeof msg.x === 'number' ? Math.max(0, Math.min(100, msg.x)) : 50;
          const y = typeof msg.y === 'number' ? Math.max(0, Math.min(100, msg.y)) : 50;
          workspaceState.remoteCursorPos = { x, y };
          workspaceState.lastRemoteAction = `Mouse Move ➔ (${Math.round(x)}%, ${Math.round(y)}%)`;
          broadcastWs(
            {
              type: 'remote:mouse_move',
              pos: workspaceState.remoteCursorPos,
              lastRemoteAction: workspaceState.lastRemoteAction
            },
            socket.clientId
          );
          break;
        }

        case 'remote:mouse_click': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteMouseEnabled || !workspaceState.isRemoteInputAllowed) return;
          const button =
            msg.button === 'right' || msg.button === 'middle' ? msg.button : 'left';
          const clickX =
            typeof msg.x === 'number'
              ? Math.max(0, Math.min(100, msg.x))
              : workspaceState.remoteCursorPos?.x ?? 50;
          const clickY =
            typeof msg.y === 'number'
              ? Math.max(0, Math.min(100, msg.y))
              : workspaceState.remoteCursorPos?.y ?? 50;

          const event: RemoteInputEvent = {
            id: `rc_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            senderName: `${user.displayName} (${user.role === 'admin' ? 'Admin' : 'Supervisor'})`,
            type: 'mouse_click',
            content: `${button.toUpperCase()} Click at (${Math.round(clickX)}%, ${Math.round(clickY)}%)`,
            targetApp: 'User Desktop Window',
            x: clickX,
            y: clickY,
            button
          };
          workspaceState.remoteInputs = [event, ...workspaceState.remoteInputs.slice(0, 49)];
          workspaceState.remoteCursorPos = { x: clickX, y: clickY };
          workspaceState.lastRemoteAction = `${button.toUpperCase()} Click executed on User PC`;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Remote Mouse Click Injected',
            `Executed ${button} click at coordinates (${Math.round(clickX)}%, ${Math.round(clickY)}%)`,
            'info'
          );
          broadcastWs({
            type: 'remote:mouse_click',
            event,
            pos: workspaceState.remoteCursorPos,
            lastRemoteAction: workspaceState.lastRemoteAction,
            log
          });
          break;
        }

        case 'remote:mouse_scroll': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteMouseEnabled || !workspaceState.isRemoteInputAllowed) return;
          const deltaY = typeof msg.deltaY === 'number' ? msg.deltaY : 0;
          const direction = deltaY > 0 ? 'Down' : 'Up';
          workspaceState.lastRemoteAction = `Mouse Wheel Scroll: ${direction}`;
          broadcastWs({
            type: 'remote:mouse_scroll',
            lastRemoteAction: workspaceState.lastRemoteAction
          });
          break;
        }

        case 'remote:hotkey': {
          if (user.role !== 'admin' && user.role !== 'company_member') return;
          if (!workspaceState.isRemoteInputAllowed) return;
          const hotkey = typeof msg.hotkey === 'string' ? msg.hotkey.slice(0, 40) : '';
          if (!hotkey) return;
          const event: RemoteInputEvent = {
            id: `rh_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            senderName: `${user.displayName} (${user.role === 'admin' ? 'Admin' : 'Supervisor'})`,
            type: 'hotkey',
            content: `System Hotkey: [${hotkey}]`,
            targetApp: 'User Desktop Window'
          };
          workspaceState.remoteInputs = [event, ...workspaceState.remoteInputs.slice(0, 49)];
          workspaceState.lastRemoteAction = `Hotkey Injected: ${hotkey}`;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Remote Hotkey Injected',
            `Dispatched hotkey sequence [${hotkey}] to user desktop`,
            'info'
          );
          broadcastWs({
            type: 'remote:hotkey',
            event,
            lastRemoteAction: workspaceState.lastRemoteAction,
            log
          });
          break;
        }

        case 'screen:frame': {
          const frame = msg.frame;
          if (frame === null) {
            workspaceState.remoteScreenFrame = null;
            workspaceState.remoteScreenSender = null;
            broadcastWs({ type: 'screen:frame', frame: null, sender: null });
            return;
          }
          if (
            typeof frame === 'string' &&
            frame.startsWith('data:image/jpeg;base64,') &&
            frame.length < 900_000
          ) {
            workspaceState.remoteScreenFrame = frame;
            workspaceState.remoteScreenSender = actorLabel;
            workspaceState.isScreenSharing = true;
            workspaceState.activeSession.screenShareActive = true;
            broadcastWs(
              { type: 'screen:frame', frame, sender: actorLabel },
              socket.clientId
            );
          }
          break;
        }

        case 'screen:status': {
          const active = Boolean(msg.active);
          workspaceState.isScreenSharing = active;
          workspaceState.activeSession.screenShareActive = active;
          if (!active) {
            workspaceState.remoteScreenFrame = null;
            workspaceState.remoteScreenSender = null;
          }
          const log = appendAuditLog(
            actorLabel,
            user.role,
            active ? 'Screen Share Activated' : 'Screen Share Paused',
            active
              ? 'Presenter desktop display broadcast active'
              : 'Presenter paused active video broadcast stream',
            'info'
          );
          broadcastWs({
            type: 'screen:status',
            active,
            remoteScreenFrame: workspaceState.remoteScreenFrame,
            log
          });
          break;
        }

        case 'voice:status': {
          const active = Boolean(msg.active);
          workspaceState.isVoiceCaptureActive = active;
          workspaceState.activeSession.voiceCaptureActive = active;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            active ? 'Voice Capture Resumed' : 'Voice Capture Muted',
            `Meeting voice capture pipe ${active ? 'enabled' : 'disabled'}`,
            active ? 'info' : 'warning'
          );
          broadcastWs({ type: 'voice:status', active, log });
          break;
        }

        case 'audio_sim:toggle': {
          workspaceState.isSimulatingAudio = !workspaceState.isSimulatingAudio;
          broadcastWs({
            type: 'audio_sim:state',
            isSimulatingAudio: workspaceState.isSimulatingAudio
          });
          break;
        }

        case 'admin:toggle_remote_input': {
          if (user.role !== 'admin') return;
          const next = !workspaceState.isRemoteInputAllowed;
          workspaceState.isRemoteInputAllowed = next;
          if (!next) {
            workspaceState.isRemoteMouseEnabled = false;
          }
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Remote Write Permission Changed',
            next ? 'Supervisor write access granted to user screen.' : 'Supervisor write access revoked by admin.',
            'security'
          );
          broadcastWs({
            type: 'admin:remote_input_policy',
            isRemoteInputAllowed: next,
            isRemoteMouseEnabled: workspaceState.isRemoteMouseEnabled,
            log
          });
          break;
        }

        case 'admin:terminate_session': {
          if (user.role !== 'admin') return;
          workspaceState.activeSession.status = 'ended';
          workspaceState.activeSession.screenShareActive = false;
          workspaceState.activeSession.voiceCaptureActive = false;
          workspaceState.isScreenSharing = false;
          workspaceState.isVoiceCaptureActive = false;
          workspaceState.isSimulatingAudio = false;
          workspaceState.remoteScreenFrame = null;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Session Force Terminated',
            'Administrative override executed. All audio/screen pipes detached.',
            'security'
          );
          broadcastWs({
            type: 'session:terminated',
            activeSession: workspaceState.activeSession,
            log
          });
          break;
        }

        case 'admin:reset_workspace': {
          if (user.role !== 'admin') return;
          workspaceState = createInitialWorkspaceState();
          syncActiveSessionParticipantNames();
          appendAuditLog(actorLabel, user.role, 'Workspace State Restored', 'Reset session to initial state', 'info');
          broadcastWs({
            type: 'state:sync',
            state: workspaceState,
            onlineUsers: getOnlineParticipantsList()
          });
          break;
        }

        case 'admin:add_keyword': {
          if (user.role !== 'admin') return;
          const kw = typeof msg.keyword === 'string' ? msg.keyword.trim().slice(0, 40) : '';
          if (!kw || workspaceState.keywordTriggers.includes(kw)) return;
          workspaceState.keywordTriggers = [...workspaceState.keywordTriggers, kw];
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Trigger Policy Added',
            `Added monitoring keyword rule: "${kw}"`,
            'info'
          );
          broadcastWs({
            type: 'keywords:updated',
            keywordTriggers: workspaceState.keywordTriggers,
            log
          });
          break;
        }

        case 'admin:remove_keyword': {
          if (user.role !== 'admin') return;
          const kw = typeof msg.keyword === 'string' ? msg.keyword : '';
          workspaceState.keywordTriggers = workspaceState.keywordTriggers.filter((k) => k !== kw);
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Trigger Policy Removed',
            `Removed monitoring keyword rule: "${kw}"`,
            'info'
          );
          broadcastWs({
            type: 'keywords:updated',
            keywordTriggers: workspaceState.keywordTriggers,
            log
          });
          break;
        }

        case 'admin:toggle_recording': {
          if (user.role !== 'admin') return;
          const next = !workspaceState.isRecordingSession;
          workspaceState.isRecordingSession = next;
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Session Recording State',
            next ? 'Full session capture & audio logging resumed.' : 'Session recording paused by administrator.',
            'warning'
          );
          broadcastWs({
            type: 'recording:state',
            isRecordingSession: next,
            log
          });
          break;
        }

        case 'admin:save_recording': {
          if (user.role !== 'admin') return;
          const secs = workspaceState.recordingDurationSec;
          const minutes = Math.floor(secs / 60);
          const seconds = secs % 60;
          const durationStr = `${minutes}m ${seconds}s`;
          const newRecord: RecordedSession = {
            id: `rec_${Date.now().toString().slice(-5)}`,
            sessionTitle: workspaceState.activeSession.meetingTitle,
            userName: workspaceState.activeSession.userName,
            userEmail: workspaceState.activeSession.userEmail,
            supervisorName: workspaceState.activeSession.assignedMember,
            meetingPlatform: workspaceState.activeSession.meetingPlatform,
            duration: durationStr,
            recordedAt: new Date().toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }),
            status: 'completed',
            fileSize: `${(secs * 0.05).toFixed(1)} MB`,
            transcripts: [...workspaceState.transcripts],
            whispers: [...workspaceState.whispers],
            remoteInputs: [...workspaceState.remoteInputs],
            audioMinutes: Math.max(1, Math.round(secs / 60)),
            wdaStealthEnforced: true
          };
          workspaceState.recordedSessions = [newRecord, ...workspaceState.recordedSessions];
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Session Recording Finalized',
            `Archived full audio/screen/whisper session package (${durationStr})`,
            'info'
          );
          broadcastWs({
            type: 'recording:saved',
            record: newRecord,
            log
          });
          break;
        }

        case 'admin:delete_recording': {
          if (user.role !== 'admin') return;
          const id = typeof msg.id === 'string' ? msg.id : '';
          workspaceState.recordedSessions = workspaceState.recordedSessions.filter((r) => r.id !== id);
          const log = appendAuditLog(
            actorLabel,
            user.role,
            'Recording Deleted',
            `Deleted archived session recording #${id}`,
            'warning'
          );
          broadcastWs({
            type: 'recording:deleted',
            id,
            log
          });
          break;
        }

        case 'audit:log': {
          const action = typeof msg.action === 'string' ? msg.action.slice(0, 80) : '';
          const details = typeof msg.details === 'string' ? msg.details.slice(0, 300) : '';
          if (!action) return;
          const severity =
            msg.severity === 'warning' || msg.severity === 'security' ? msg.severity : 'info';
          const log = appendAuditLog(actorLabel, user.role, action, details, severity);
          broadcastWs({ type: 'audit:added', log });
          break;
        }
      }
    });

    socket.on('close', () => {
      clearTimeout(authTimeout);
      if (socket.clientId && onlineParticipants.has(socket.clientId)) {
        const departed = onlineParticipants.get(socket.clientId);
        onlineParticipants.delete(socket.clientId);
        if (departed) {
          if (workspaceState.remoteScreenSender?.includes(`(${departed.loginId})`)) {
            workspaceState.remoteScreenFrame = null;
            workspaceState.remoteScreenSender = null;
          }
          const leaveLog = appendAuditLog(
            `${departed.displayName} (${departed.loginId})`,
            departed.role,
            'PC Disconnected',
            `${departed.role.replace('_', ' ')} left the live relay`,
            'info'
          );
          broadcastWs({
            type: 'presence:update',
            onlineUsers: getOnlineParticipantsList(),
            activeSession: workspaceState.activeSession,
            remoteScreenFrame: workspaceState.remoteScreenFrame,
            log: leaveLog
          });
        }
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OmniAssist server + WebSocket relay running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
