export type UserRole = 'admin' | 'company_member' | 'user';

export interface WhisperMessage {
  id: string;
  senderName: string;
  senderRole: 'company_member' | 'admin';
  content: string;
  timestamp: string;
  priority: 'normal' | 'urgent' | 'highlight';
  readByUser: boolean;
}

export interface TranscriptSnippet {
  id: string;
  speaker: 'client' | 'agent' | 'system';
  speakerName: string;
  text: string;
  timestamp: string;
  confidence: number;
  sentiment?: 'positive' | 'neutral' | 'inquisitive' | 'hesitant';
  highlightedKeywords?: string[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  details: string;
  severity: 'info' | 'warning' | 'security';
}

export interface ActiveSession {
  id: string;
  userName: string;
  userEmail: string;
  assignedMember: string;
  meetingPlatform: 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Generic WebRTC';
  meetingTitle: string;
  status: 'active' | 'paused' | 'ended';
  startedAt: string;
  screenShareActive: boolean;
  voiceCaptureActive: boolean;
  whispersCount: number;
  transcriptsCount: number;
  remoteInputGranted?: boolean;
  remoteMouseEnabled?: boolean;
}

export interface RemoteInputEvent {
  id: string;
  timestamp: string;
  senderName: string;
  type: 'type_text' | 'key_combo' | 'click' | 'mouse_move' | 'mouse_click' | 'mouse_scroll' | 'hotkey';
  content: string;
  targetApp: string;
  x?: number;
  y?: number;
  button?: 'left' | 'right' | 'middle';
}

export interface RecordedSession {
  id: string;
  sessionTitle: string;
  userName: string;
  userEmail: string;
  supervisorName: string;
  meetingPlatform: string;
  duration: string;
  recordedAt: string;
  status: 'recording' | 'completed' | 'archived';
  fileSize: string;
  videoPreviewUrl?: string;
  transcripts: TranscriptSnippet[];
  whispers: WhisperMessage[];
  remoteInputs: RemoteInputEvent[];
  audioMinutes: number;
  wdaStealthEnforced: boolean;
}

export interface ManagedAccount {
  id: string;
  loginId: string;
  displayName: string;
  email: string;
  role: UserRole;
  status: 'active' | 'suspended';
  createdAt: string;
  createdBy: string;
  isRootAdmin?: boolean;
}

export interface IssuedCredential {
  id: string;
  loginId: string;
  displayName: string;
  role: UserRole;
  password: string;
}

export interface OnlineParticipant {
  clientId: string;
  uid: string;
  loginId: string;
  displayName: string;
  role: UserRole;
  connectedAt: string;
}
