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
}
