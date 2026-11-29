import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  UserRole,
  WhisperMessage,
  TranscriptSnippet,
  AuditLog,
  ActiveSession,
  RemoteInputEvent,
  RecordedSession,
  OnlineParticipant
} from '../types';
import { useAuth } from './AuthContext';

interface WorkspaceContextType {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activeSession: ActiveSession;
  whispers: WhisperMessage[];
  transcripts: TranscriptSnippet[];
  auditLogs: AuditLog[];
  onlineUsers: OnlineParticipant[];
  wsConnected: boolean;

  // Screen Sharing (local + remote cross-PC stream)
  isScreenSharing: boolean;
  screenStream: MediaStream | null;
  remoteScreenFrame: string | null;
  remoteScreenSender: string | null;
  startRealScreenShare: () => Promise<void>;
  stopScreenShare: () => void;
  toggleScreenShare: () => void;

  // Voice capture (Meet / Zoom / Mic)
  isVoiceCaptureActive: boolean;
  isSimulatingAudio: boolean;
  toggleVoiceCapture: () => void;
  toggleAudioSimulation: () => void;
  triggerManualTranscript: (text: string, speaker?: 'client' | 'agent') => void;

  // Member actions
  sendWhisper: (content: string, priority?: 'normal' | 'urgent' | 'highlight') => void;
  clearWhispers: () => void;

  // User HUD settings
  hudOpacity: number;
  setHudOpacity: (opacity: number) => void;
  hudPosition: 'top-right' | 'top-left' | 'bottom-right' | 'floating';
  setHudPosition: (pos: 'top-right' | 'top-left' | 'bottom-right' | 'floating') => void;
  soundAlertsEnabled: boolean;
  setSoundAlertsEnabled: (enabled: boolean) => void;
  hudCollapsed: boolean;
  setHudCollapsed: (collapsed: boolean) => void;

  // Admin authority
  terminateSession: () => void;
  resetWorkspace: () => void;
  logAdminAction: (action: string, details: string, severity?: 'info' | 'warning' | 'security') => void;
  keywordTriggers: string[];
  addKeywordTrigger: (keyword: string) => void;
  removeKeywordTrigger: (keyword: string) => void;

  // Remote Input & Full PC Control (Write & Mouse Permission)
  isRemoteInputAllowed: boolean;
  toggleRemoteInputPermission: () => void;
  isRemoteMouseEnabled: boolean;
  toggleRemoteMouse: () => void;
  remoteCursorPos: { x: number; y: number } | null;
  lastRemoteAction: string;
  remoteInputs: RemoteInputEvent[];
  sendRemoteInput: (text: string, type?: 'type_text' | 'key_combo' | 'click' | 'hotkey', targetApp?: string) => void;
  sendRemoteMouseMove: (normX: number, normY: number) => void;
  sendRemoteMouseClick: (button: 'left' | 'right' | 'middle', normX?: number, normY?: number) => void;
  sendRemoteMouseScroll: (deltaY: number) => void;
  sendRemoteHotkey: (hotkey: string) => void;

  // Session Recording & Governance Vault
  isRecordingSession: boolean;
  toggleSessionRecording: () => void;
  recordingDurationSec: number;
  recordedSessions: RecordedSession[];
  saveCurrentSessionRecording: () => void;
  deleteRecordedSession: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const INITIAL_SESSION: ActiveSession = {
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
  whispersCount: 2,
  transcriptsCount: 3
};

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authToken } = useAuth();

  const [currentRole, setCurrentRole] = useState<UserRole>('company_member');
  const [activeSession, setActiveSession] = useState<ActiveSession>(INITIAL_SESSION);
  const [whispers, setWhispers] = useState<WhisperMessage[]>([]);
  const [transcripts, setTranscripts] = useState<TranscriptSnippet[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineParticipant[]>([]);
  const [wsConnected, setWsConnected] = useState<boolean>(false);

  // Screen share state
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(true);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [remoteScreenFrame, setRemoteScreenFrame] = useState<string | null>(null);
  const [remoteScreenSender, setRemoteScreenSender] = useState<string | null>(null);

  // Voice capture state
  const [isVoiceCaptureActive, setIsVoiceCaptureActive] = useState<boolean>(true);
  const [isSimulatingAudio, setIsSimulatingAudio] = useState<boolean>(false);

  // HUD configuration (client-local visual preferences)
  const [hudOpacity, setHudOpacity] = useState<number>(0.92);
  const [hudPosition, setHudPosition] = useState<'top-right' | 'top-left' | 'bottom-right' | 'floating'>('top-right');
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState<boolean>(true);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);

  // Remote Input & Mouse Control
  const [isRemoteInputAllowed, setIsRemoteInputAllowed] = useState<boolean>(true);
  const [isRemoteMouseEnabled, setIsRemoteMouseEnabled] = useState<boolean>(false);
  const [remoteCursorPos, setRemoteCursorPos] = useState<{ x: number; y: number } | null>({ x: 45, y: 38 });
  const [lastRemoteAction, setLastRemoteAction] = useState<string>('Remote Mouse Standby (Click Enable Mouse to Control)');
  const [remoteInputs, setRemoteInputs] = useState<RemoteInputEvent[]>([]);

  // Session Recording & Governance Vault
  const [isRecordingSession, setIsRecordingSession] = useState<boolean>(true);
  const [recordingDurationSec, setRecordingDurationSec] = useState<number>(845);
  const [recordedSessions, setRecordedSessions] = useState<RecordedSession[]>([]);

  // Admin keywords
  const [keywordTriggers, setKeywordTriggers] = useState<string[]>([
    'data residency',
    'pricing',
    'discount',
    'competitor',
    'SOC2',
    'GDPR',
    'HIPAA',
    'key management'
  ]);

  const wsRef = useRef<WebSocket | null>(null);
  const soundEnabledRef = useRef<boolean>(soundAlertsEnabled);
  const lastMouseSentRef = useRef<number>(0);

  useEffect(() => {
    soundEnabledRef.current = soundAlertsEnabled;
  }, [soundAlertsEnabled]);

  const playAlertTone = useCallback(() => {
    if (!soundEnabledRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174.66, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch {
      // AudioContext blocked until user gesture
    }
  }, []);

  const emitWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  // Connect & sync with server WebSocket whenever authenticated
  useEffect(() => {
    if (!authToken) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      setOnlineUsers([]);
      return;
    }

    let isDisposed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (isDisposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token: authToken }));
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = typeof msg.type === 'string' ? msg.type : '';
        switch (type) {
          case 'state:sync': {
            setWsConnected(true);
            const state = msg.state as Record<string, unknown> | undefined;
            if (state) {
              if (state.activeSession) setActiveSession(state.activeSession as ActiveSession);
              if (Array.isArray(state.whispers)) setWhispers(state.whispers as WhisperMessage[]);
              if (Array.isArray(state.transcripts)) setTranscripts(state.transcripts as TranscriptSnippet[]);
              if (Array.isArray(state.auditLogs)) setAuditLogs(state.auditLogs as AuditLog[]);
              if (Array.isArray(state.remoteInputs)) setRemoteInputs(state.remoteInputs as RemoteInputEvent[]);
              if (typeof state.isScreenSharing === 'boolean') setIsScreenSharing(state.isScreenSharing);
              if (typeof state.isVoiceCaptureActive === 'boolean') setIsVoiceCaptureActive(state.isVoiceCaptureActive);
              if (typeof state.isSimulatingAudio === 'boolean') setIsSimulatingAudio(state.isSimulatingAudio);
              if (typeof state.isRemoteInputAllowed === 'boolean') setIsRemoteInputAllowed(state.isRemoteInputAllowed);
              if (typeof state.isRemoteMouseEnabled === 'boolean') setIsRemoteMouseEnabled(state.isRemoteMouseEnabled);
              if (state.remoteCursorPos !== undefined) {
                setRemoteCursorPos(state.remoteCursorPos as { x: number; y: number } | null);
              }
              if (typeof state.lastRemoteAction === 'string') setLastRemoteAction(state.lastRemoteAction);
              if (Array.isArray(state.keywordTriggers)) setKeywordTriggers(state.keywordTriggers as string[]);
              if (typeof state.isRecordingSession === 'boolean') setIsRecordingSession(state.isRecordingSession);
              if (typeof state.recordingDurationSec === 'number') setRecordingDurationSec(state.recordingDurationSec);
              if (Array.isArray(state.recordedSessions)) setRecordedSessions(state.recordedSessions as RecordedSession[]);
              setRemoteScreenFrame((state.remoteScreenFrame as string | null) ?? null);
              setRemoteScreenSender((state.remoteScreenSender as string | null) ?? null);
            }
            if (Array.isArray(msg.onlineUsers)) {
              setOnlineUsers(msg.onlineUsers as OnlineParticipant[]);
            }
            break;
          }

          case 'presence:update': {
            if (Array.isArray(msg.onlineUsers)) {
              setOnlineUsers(msg.onlineUsers as OnlineParticipant[]);
            }
            if (msg.activeSession) {
              setActiveSession(msg.activeSession as ActiveSession);
            }
            if (msg.remoteScreenFrame !== undefined) {
              setRemoteScreenFrame(msg.remoteScreenFrame as string | null);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'whisper:created': {
            const whisper = msg.whisper as WhisperMessage | undefined;
            if (whisper) {
              setWhispers((prev) =>
                prev.some((w) => w.id === whisper.id) ? prev : [...prev, whisper]
              );
              playAlertTone();
            }
            if (typeof msg.whispersCount === 'number') {
              setActiveSession((prev) => ({ ...prev, whispersCount: msg.whispersCount as number }));
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'whispers:cleared': {
            setWhispers([]);
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'transcript:created': {
            const snippet = msg.transcript as TranscriptSnippet | undefined;
            if (snippet) {
              setTranscripts((prev) =>
                prev.some((t) => t.id === snippet.id) ? prev : [...prev, snippet]
              );
            }
            if (typeof msg.transcriptsCount === 'number') {
              setActiveSession((prev) => ({
                ...prev,
                transcriptsCount: msg.transcriptsCount as number
              }));
            }
            break;
          }

          case 'remote:input':
          case 'remote:hotkey': {
            const eventItem = msg.event as RemoteInputEvent | undefined;
            if (eventItem) {
              setRemoteInputs((prev) =>
                prev.some((r) => r.id === eventItem.id) ? prev : [eventItem, ...prev.slice(0, 49)]
              );
            }
            if (typeof msg.lastRemoteAction === 'string') {
              setLastRemoteAction(msg.lastRemoteAction);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'remote:mouse_state': {
            if (typeof msg.isRemoteMouseEnabled === 'boolean') {
              setIsRemoteMouseEnabled(msg.isRemoteMouseEnabled);
            }
            if (typeof msg.lastRemoteAction === 'string') {
              setLastRemoteAction(msg.lastRemoteAction);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'remote:mouse_move': {
            if (msg.pos) {
              setRemoteCursorPos(msg.pos as { x: number; y: number });
            }
            if (typeof msg.lastRemoteAction === 'string') {
              setLastRemoteAction(msg.lastRemoteAction);
            }
            break;
          }

          case 'remote:mouse_click': {
            const clickEvent = msg.event as RemoteInputEvent | undefined;
            if (clickEvent) {
              setRemoteInputs((prev) =>
                prev.some((r) => r.id === clickEvent.id) ? prev : [clickEvent, ...prev.slice(0, 49)]
              );
            }
            if (msg.pos) {
              setRemoteCursorPos(msg.pos as { x: number; y: number });
            }
            if (typeof msg.lastRemoteAction === 'string') {
              setLastRemoteAction(msg.lastRemoteAction);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'remote:mouse_scroll': {
            if (typeof msg.lastRemoteAction === 'string') {
              setLastRemoteAction(msg.lastRemoteAction);
            }
            break;
          }

          case 'screen:frame': {
            setRemoteScreenFrame((msg.frame as string | null) ?? null);
            setRemoteScreenSender((msg.sender as string | null) ?? null);
            if (msg.frame) {
              setIsScreenSharing(true);
              setActiveSession((prev) => ({ ...prev, screenShareActive: true }));
            }
            break;
          }

          case 'screen:status': {
            const active = Boolean(msg.active);
            setIsScreenSharing(active);
            setActiveSession((prev) => ({ ...prev, screenShareActive: active }));
            if (msg.remoteScreenFrame !== undefined) {
              setRemoteScreenFrame(msg.remoteScreenFrame as string | null);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'voice:status': {
            const active = Boolean(msg.active);
            setIsVoiceCaptureActive(active);
            setActiveSession((prev) => ({ ...prev, voiceCaptureActive: active }));
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'audio_sim:state': {
            setIsSimulatingAudio(Boolean(msg.isSimulatingAudio));
            break;
          }

          case 'admin:remote_input_policy': {
            if (typeof msg.isRemoteInputAllowed === 'boolean') {
              setIsRemoteInputAllowed(msg.isRemoteInputAllowed);
            }
            if (typeof msg.isRemoteMouseEnabled === 'boolean') {
              setIsRemoteMouseEnabled(msg.isRemoteMouseEnabled);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'session:terminated': {
            if (msg.activeSession) setActiveSession(msg.activeSession as ActiveSession);
            setIsScreenSharing(false);
            setIsVoiceCaptureActive(false);
            setIsSimulatingAudio(false);
            setRemoteScreenFrame(null);
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'keywords:updated': {
            if (Array.isArray(msg.keywordTriggers)) {
              setKeywordTriggers(msg.keywordTriggers as string[]);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'recording:state': {
            if (typeof msg.isRecordingSession === 'boolean') {
              setIsRecordingSession(msg.isRecordingSession);
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'recording:tick': {
            if (typeof msg.recordingDurationSec === 'number') {
              setRecordingDurationSec(msg.recordingDurationSec);
            }
            break;
          }

          case 'recording:saved': {
            const rec = msg.record as RecordedSession | undefined;
            if (rec) {
              setRecordedSessions((prev) =>
                prev.some((r) => r.id === rec.id) ? prev : [rec, ...prev]
              );
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'recording:deleted': {
            const id = typeof msg.id === 'string' ? msg.id : '';
            if (id) {
              setRecordedSessions((prev) => prev.filter((r) => r.id !== id));
            }
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }

          case 'audit:added': {
            if (msg.log) {
              const log = msg.log as AuditLog;
              setAuditLogs((prev) =>
                prev.some((l) => l.id === log.id) ? prev : [log, ...prev.slice(0, 49)]
              );
            }
            break;
          }
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!isDisposed) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      isDisposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [authToken, playAlertTone]);

  // Stream real browser screen frames across PCs via JPEG canvas sampling (~4 fps)
  useEffect(() => {
    if (!screenStream || !wsConnected) return;

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = screenStream;
    void video.play().catch(() => {});

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const interval = window.setInterval(() => {
      if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) return;
      const targetWidth = Math.min(800, video.videoWidth);
      const targetHeight = Math.round((video.videoHeight / video.videoWidth) * targetWidth);
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      const jpegData = canvas.toDataURL('image/jpeg', 0.58);
      emitWs({ type: 'screen:frame', frame: jpegData });
    }, 250);

    return () => {
      clearInterval(interval);
      video.srcObject = null;
    };
  }, [screenStream, wsConnected, emitWs]);

  const startRealScreenShare = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        setScreenStream(stream);
        setIsScreenSharing(true);
        setActiveSession((prev) => ({ ...prev, screenShareActive: true }));
        emitWs({ type: 'screen:status', active: true });

        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
          setActiveSession((prev) => ({ ...prev, screenShareActive: false }));
          emitWs({ type: 'screen:frame', frame: null });
          emitWs({ type: 'screen:status', active: false });
        };
      }
    } catch (err) {
      console.warn('Real screen share request dismissed or failed:', err);
    }
  };

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
      setScreenStream(null);
    }
    setIsScreenSharing(false);
    setActiveSession((prev) => ({ ...prev, screenShareActive: false }));
    emitWs({ type: 'screen:frame', frame: null });
    emitWs({ type: 'screen:status', active: false });
  };

  const toggleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      setIsScreenSharing(true);
      setActiveSession((prev) => ({ ...prev, screenShareActive: true }));
      emitWs({ type: 'screen:status', active: true });
    }
  };

  const toggleVoiceCapture = () => {
    const nextState = !isVoiceCaptureActive;
    setIsVoiceCaptureActive(nextState);
    setActiveSession((prev) => ({ ...prev, voiceCaptureActive: nextState }));
    emitWs({ type: 'voice:status', active: nextState });
  };

  const toggleAudioSimulation = () => {
    emitWs({ type: 'audio_sim:toggle' });
  };

  const triggerManualTranscript = (text: string, speaker: 'client' | 'agent' = 'client') => {
    if (!text.trim()) return;
    emitWs({ type: 'transcript:add', text: text.trim(), speaker });
  };

  const sendWhisper = (content: string, _priority: 'normal' | 'urgent' | 'highlight' = 'normal') => {
    if (!content.trim()) return;
    emitWs({ type: 'whisper:send', content: content.trim() });
  };

  const clearWhispers = () => {
    emitWs({ type: 'whisper:clear' });
  };

  const logAdminAction = (action: string, details: string, severity: 'info' | 'warning' | 'security' = 'info') => {
    emitWs({ type: 'audit:log', action, details, severity });
  };

  const terminateSession = () => {
    emitWs({ type: 'admin:terminate_session' });
  };

  const resetWorkspace = () => {
    emitWs({ type: 'admin:reset_workspace' });
  };

  const addKeywordTrigger = (keyword: string) => {
    if (!keyword.trim()) return;
    emitWs({ type: 'admin:add_keyword', keyword: keyword.trim() });
  };

  const removeKeywordTrigger = (keyword: string) => {
    emitWs({ type: 'admin:remove_keyword', keyword });
  };

  const sendRemoteInput = (
    text: string,
    type: 'type_text' | 'key_combo' | 'click' | 'hotkey' = 'type_text',
    targetApp: string = 'Active Window (Browser / CRM)'
  ) => {
    if (!text) return;
    emitWs({ type: 'remote:input', content: text, inputType: type, targetApp });
  };

  const toggleRemoteInputPermission = () => {
    emitWs({ type: 'admin:toggle_remote_input' });
  };

  const toggleRemoteMouse = () => {
    emitWs({ type: 'remote:toggle_mouse' });
  };

  const sendRemoteMouseMove = (normX: number, normY: number) => {
    if (!isRemoteMouseEnabled || !isRemoteInputAllowed) return;
    setRemoteCursorPos({ x: normX, y: normY });
    const now = Date.now();
    if (now - lastMouseSentRef.current >= 45) {
      lastMouseSentRef.current = now;
      emitWs({ type: 'remote:mouse_move', x: normX, y: normY });
    }
  };

  const sendRemoteMouseClick = (button: 'left' | 'right' | 'middle', normX?: number, normY?: number) => {
    if (!isRemoteMouseEnabled || !isRemoteInputAllowed) return;
    emitWs({
      type: 'remote:mouse_click',
      button,
      x: normX ?? remoteCursorPos?.x ?? 50,
      y: normY ?? remoteCursorPos?.y ?? 50
    });
  };

  const sendRemoteMouseScroll = (deltaY: number) => {
    if (!isRemoteMouseEnabled || !isRemoteInputAllowed) return;
    emitWs({ type: 'remote:mouse_scroll', deltaY });
  };

  const sendRemoteHotkey = (hotkey: string) => {
    if (!isRemoteInputAllowed || !hotkey) return;
    emitWs({ type: 'remote:hotkey', hotkey });
  };

  const toggleSessionRecording = () => {
    emitWs({ type: 'admin:toggle_recording' });
  };

  const saveCurrentSessionRecording = () => {
    emitWs({ type: 'admin:save_recording' });
  };

  const deleteRecordedSession = (id: string) => {
    emitWs({ type: 'admin:delete_recording', id });
  };

  return (
    <WorkspaceContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        activeSession,
        whispers,
        transcripts,
        auditLogs,
        onlineUsers,
        wsConnected,
        isScreenSharing,
        screenStream,
        remoteScreenFrame,
        remoteScreenSender,
        startRealScreenShare,
        stopScreenShare,
        toggleScreenShare,
        isVoiceCaptureActive,
        isSimulatingAudio,
        toggleVoiceCapture,
        toggleAudioSimulation,
        triggerManualTranscript,
        sendWhisper,
        clearWhispers,
        hudOpacity,
        setHudOpacity,
        hudPosition,
        setHudPosition,
        soundAlertsEnabled,
        setSoundAlertsEnabled,
        hudCollapsed,
        setHudCollapsed,
        terminateSession,
        resetWorkspace,
        logAdminAction,
        keywordTriggers,
        addKeywordTrigger,
        removeKeywordTrigger,
        isRemoteInputAllowed,
        toggleRemoteInputPermission,
        isRemoteMouseEnabled,
        toggleRemoteMouse,
        remoteCursorPos,
        lastRemoteAction,
        remoteInputs,
        sendRemoteInput,
        sendRemoteMouseMove,
        sendRemoteMouseClick,
        sendRemoteMouseScroll,
        sendRemoteHotkey,
        isRecordingSession,
        toggleSessionRecording,
        recordingDurationSec,
        recordedSessions,
        saveCurrentSessionRecording,
        deleteRecordedSession
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
