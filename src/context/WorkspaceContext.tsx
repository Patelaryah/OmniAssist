import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { UserRole, WhisperMessage, TranscriptSnippet, AuditLog, ActiveSession } from '../types';

interface WorkspaceContextType {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activeSession: ActiveSession;
  whispers: WhisperMessage[];
  transcripts: TranscriptSnippet[];
  auditLogs: AuditLog[];
  
  // Screen Sharing
  isScreenSharing: boolean;
  screenStream: MediaStream | null;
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
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const INITIAL_SESSION: ActiveSession = {
  id: 'sess_9942',
  userName: 'Alex Vance (Enterprise Account Rep)',
  userEmail: 'alex.vance@company.internal',
  assignedMember: 'Sarah Jenkins (VP Solutions Engineering)',
  meetingPlatform: 'Google Meet',
  meetingTitle: 'Cloud Migration & Security Review with GlobalTech',
  status: 'active',
  startedAt: new Date(Date.now() - 1000 * 60 * 14).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  screenShareActive: true,
  voiceCaptureActive: true,
  whispersCount: 4,
  transcriptsCount: 7,
};

const INITIAL_TRANSCRIPTS: TranscriptSnippet[] = [
  {
    id: 't_1',
    speaker: 'client',
    speakerName: 'Dr. Michael Chen (Client CTO)',
    text: "Thanks for meeting with us today Alex. We are looking into migrating our database clusters, but data residency is our top concern.",
    timestamp: '11:15 AM',
    confidence: 0.98,
    sentiment: 'neutral',
    highlightedKeywords: ['database clusters', 'data residency']
  },
  {
    id: 't_2',
    speaker: 'agent',
    speakerName: 'Alex Vance (User)',
    text: "Absolutely Michael. We have dedicated regions across Europe and North America with strict tenant isolation.",
    timestamp: '11:16 AM',
    confidence: 0.96,
    sentiment: 'positive',
    highlightedKeywords: ['tenant isolation']
  },
  {
    id: 't_3',
    speaker: 'client',
    speakerName: 'Dr. Michael Chen (Client CTO)',
    text: "What about your SOC2 Type II report and HIPAA compliance certificates? Do you support on-premise key management?",
    timestamp: '11:18 AM',
    confidence: 0.97,
    sentiment: 'inquisitive',
    highlightedKeywords: ['SOC2 Type II', 'HIPAA', 'key management']
  }
];

const INITIAL_WHISPERS: WhisperMessage[] = [
  {
    id: 'w_1',
    senderName: 'Sarah Jenkins',
    senderRole: 'company_member',
    content: 'Client CTO is asking about KMS keys. Mention our AWS KMS and HashiCorp Vault bring-your-own-key integration.',
    timestamp: '11:18 AM',
    priority: 'urgent',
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

const INITIAL_LOGS: AuditLog[] = [
  {
    id: 'l_1',
    timestamp: '11:14:02 AM',
    actor: 'System Daemon',
    role: 'admin',
    action: 'Session Initialized',
    details: 'Authorized agent Alex Vance connected to Google Meet relay bridge',
    severity: 'info'
  },
  {
    id: 'l_2',
    timestamp: '11:14:15 AM',
    actor: 'Alex Vance',
    role: 'user',
    action: 'Display Stream Attached',
    details: 'Desktop video stream routed to secure supervisor gateway',
    severity: 'info'
  },
  {
    id: 'l_3',
    timestamp: '11:14:22 AM',
    actor: 'Alex Vance',
    role: 'user',
    action: 'Audio Relay Engaged',
    details: 'Meeting audio DSP pipe active. Real-time transcription pipeline online',
    severity: 'info'
  },
  {
    id: 'l_4',
    timestamp: '11:15:00 AM',
    actor: 'Sarah Jenkins',
    role: 'company_member',
    action: 'Supervisor Monitored',
    details: 'Member joined live coaching telemetry channel',
    severity: 'info'
  },
  {
    id: 'l_5',
    timestamp: '11:18:24 AM',
    actor: 'Sarah Jenkins',
    role: 'company_member',
    action: 'Whisper Dispatched',
    details: 'High-priority guidance card sent to agent HUD (BYOK KMS prompt)',
    severity: 'info'
  }
];

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRole, setCurrentRole] = useState<UserRole>('company_member');
  const [activeSession, setActiveSession] = useState<ActiveSession>(INITIAL_SESSION);
  const [whispers, setWhispers] = useState<WhisperMessage[]>(INITIAL_WHISPERS);
  const [transcripts, setTranscripts] = useState<TranscriptSnippet[]>(INITIAL_TRANSCRIPTS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_LOGS);

  // Screen share state
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(true);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  // Voice capture state
  const [isVoiceCaptureActive, setIsVoiceCaptureActive] = useState<boolean>(true);
  const [isSimulatingAudio, setIsSimulatingAudio] = useState<boolean>(true);

  // HUD configuration
  const [hudOpacity, setHudOpacity] = useState<number>(0.92);
  const [hudPosition, setHudPosition] = useState<'top-right' | 'top-left' | 'bottom-right' | 'floating'>('top-right');
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState<boolean>(true);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);

  // Admin keywords
  const [keywordTriggers, setKeywordTriggers] = useState<string[]>([
    'data residency', 'pricing', 'discount', 'competitor', 'SOC2', 'GDPR', 'HIPAA', 'key management'
  ]);

  // Audio simulation timer
  const simulationTimerRef = useRef<number | null>(null);
  const simulationStepRef = useRef<number>(0);

  // Audio tone cue for incoming whispers
  const playAlertTone = () => {
    if (!soundAlertsEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1174.66, audioCtx.currentTime + 0.15); // D6
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch {
      // AudioContext could be blocked by browser policy until interaction
    }
  };

  // Start real browser screen share using WebRTC getDisplayMedia
  const startRealScreenShare = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        setScreenStream(stream);
        setIsScreenSharing(true);
        setActiveSession(prev => ({ ...prev, screenShareActive: true }));
        logAdminAction('Real Screen Capture Started', 'User authorized browser getDisplayMedia stream', 'info');

        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
          setActiveSession(prev => ({ ...prev, screenShareActive: false }));
          logAdminAction('Screen Share Ended', 'User stopped browser display stream', 'info');
        };
      }
    } catch (err) {
      console.warn('Real screen share request dismissed or failed:', err);
    }
  };

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
    }
    setIsScreenSharing(false);
    setActiveSession(prev => ({ ...prev, screenShareActive: false }));
    logAdminAction('Screen Share Toggled Off', 'Agent disabled active video broadcast stream', 'info');
  };

  const toggleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      setIsScreenSharing(true);
      setActiveSession(prev => ({ ...prev, screenShareActive: true }));
      logAdminAction('Simulated Screen Share Activated', 'Virtual Google Meet broadcast display active', 'info');
    }
  };

  const toggleVoiceCapture = () => {
    const nextState = !isVoiceCaptureActive;
    setIsVoiceCaptureActive(nextState);
    setActiveSession(prev => ({ ...prev, voiceCaptureActive: nextState }));
    logAdminAction(
      nextState ? 'Voice Capture Resumed' : 'Voice Capture Muted',
      `Meeting voice capture pipe ${nextState ? 'enabled' : 'disabled'}`,
      nextState ? 'info' : 'warning'
    );
  };

  const toggleAudioSimulation = () => {
    setIsSimulatingAudio(prev => !prev);
  };

  // Add manual or simulated speech snippet
  const triggerManualTranscript = (text: string, speaker: 'client' | 'agent' = 'client') => {
    const newSnippet: TranscriptSnippet = {
      id: `t_${Date.now()}`,
      speaker,
      speakerName: speaker === 'client' ? 'Dr. Michael Chen (Client CTO)' : 'Alex Vance (User)',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      confidence: 0.97,
      sentiment: text.includes('?') ? 'inquisitive' : text.toLowerCase().includes('great') || text.toLowerCase().includes('agree') ? 'positive' : 'neutral',
      highlightedKeywords: keywordTriggers.filter(kw => text.toLowerCase().includes(kw.toLowerCase()))
    };

    setTranscripts(prev => [...prev, newSnippet]);
    setActiveSession(prev => ({ ...prev, transcriptsCount: prev.transcriptsCount + 1 }));
  };

  // Company member sends guidance message to user HUD
  const sendWhisper = (content: string, priority: 'normal' | 'urgent' | 'highlight' = 'normal') => {
    if (!content.trim()) return;
    const newWhisper: WhisperMessage = {
      id: `w_${Date.now()}`,
      senderName: currentRole === 'admin' ? 'System Administrator' : 'Sarah Jenkins',
      senderRole: currentRole === 'admin' ? 'admin' : 'company_member',
      content: content.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      priority,
      readByUser: false
    };

    setWhispers(prev => [...prev, newWhisper]);
    setActiveSession(prev => ({ ...prev, whispersCount: prev.whispersCount + 1 }));
    playAlertTone();

    logAdminAction(
      'Whisper Transmitted',
      `Guidance sent to user HUD: "${content.substring(0, 45)}${content.length > 45 ? '...' : ''}"`,
      'info'
    );
  };

  const clearWhispers = () => {
    setWhispers([]);
  };

  const logAdminAction = (action: string, details: string, severity: 'info' | 'warning' | 'security' = 'info') => {
    const newLog: AuditLog = {
      id: `l_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: currentRole === 'admin' ? 'Admin Operator' : currentRole === 'company_member' ? 'Sarah Jenkins (Member)' : 'Alex Vance (User)',
      role: currentRole,
      action,
      details,
      severity
    };
    setAuditLogs(prev => [newLog, ...prev.slice(0, 49)]);
  };

  const terminateSession = () => {
    setActiveSession(prev => ({ ...prev, status: 'ended', screenShareActive: false, voiceCaptureActive: false }));
    setIsScreenSharing(false);
    setIsVoiceCaptureActive(false);
    setIsSimulatingAudio(false);
    logAdminAction('Session Force Terminated', 'Administrative override executed. All audio/screen pipes detached.', 'security');
  };

  const resetWorkspace = () => {
    setActiveSession(INITIAL_SESSION);
    setWhispers(INITIAL_WHISPERS);
    setTranscripts(INITIAL_TRANSCRIPTS);
    setAuditLogs(INITIAL_LOGS);
    setIsScreenSharing(true);
    setIsVoiceCaptureActive(true);
    setIsSimulatingAudio(true);
    logAdminAction('Workspace State Restored', 'Reset session to initial benchmark state', 'info');
  };

  const addKeywordTrigger = (keyword: string) => {
    if (keyword && !keywordTriggers.includes(keyword)) {
      setKeywordTriggers(prev => [...prev, keyword]);
      logAdminAction('Trigger Policy Added', `Added monitoring keyword rule: "${keyword}"`, 'info');
    }
  };

  const removeKeywordTrigger = (keyword: string) => {
    setKeywordTriggers(prev => prev.filter(k => k !== keyword));
    logAdminAction('Trigger Policy Removed', `Removed monitoring keyword rule: "${keyword}"`, 'info');
  };

  // Realistic Google Meet speech script runner for demo simulation
  useEffect(() => {
    if (!isSimulatingAudio || !isVoiceCaptureActive || activeSession.status === 'ended') {
      if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
      return;
    }

    const conversationScript: Array<{ speaker: 'client' | 'agent'; text: string; delay: number }> = [
      {
        speaker: 'client',
        text: "Could you walk through how your failover architecture operates if an AWS region suffers an outage?",
        delay: 9000
      },
      {
        speaker: 'agent',
        text: "Certainly. We configure active-active multi-region clustering with automated DNS health checks and under 5-second RTO.",
        delay: 11000
      },
      {
        speaker: 'client',
        text: "That sounds solid. Do you offer an enterprise volume discount if we onboard 2,500 seats across EMEA and APAC?",
        delay: 10000
      },
      {
        speaker: 'agent',
        text: "Yes, for tiers above 1,000 seats our enterprise pricing schedule unlocks tier-3 discounting and dedicated TAM support.",
        delay: 12000
      },
      {
        speaker: 'client',
        text: "Excellent. Can your engineering team provide a custom security addendum before our CISO review on Friday?",
        delay: 10000
      }
    ];

    const interval = setInterval(() => {
      const step = simulationStepRef.current % conversationScript.length;
      const item = conversationScript[step];
      triggerManualTranscript(item.text, item.speaker);
      simulationStepRef.current += 1;
    }, 14000);

    simulationTimerRef.current = interval as unknown as number;

    return () => {
      if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
    };
  }, [isSimulatingAudio, isVoiceCaptureActive, activeSession.status]);

  return (
    <WorkspaceContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        activeSession,
        whispers,
        transcripts,
        auditLogs,
        isScreenSharing,
        screenStream,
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
