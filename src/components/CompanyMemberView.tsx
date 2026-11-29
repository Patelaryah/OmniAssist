import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { GeminiChatbotPanel } from './GeminiChatbotPanel';
import {
  Send,
  Tv,
  Mic,
  MessageSquare,
  Sparkles,
  Volume2,
  ShieldCheck,
  Share2,
  Keyboard,
  Lock,
  Clock,
  Check,
  MousePointer,
  MousePointerClick,
  Command,
  Bot,
  History,
  Wifi
} from 'lucide-react';

export const CompanyMemberView: React.FC = () => {
  const {
    activeSession,
    isScreenSharing,
    screenStream,
    remoteScreenFrame,
    remoteScreenSender,
    onlineUsers,
    wsConnected,
    startRealScreenShare,
    stopScreenShare,
    transcripts,
    whispers,
    sendWhisper,
    clearWhispers,
    isRemoteInputAllowed,
    sendRemoteInput,
    remoteInputs,
    isRecordingSession,
    recordingDurationSec,
    recordedSessions,
    isRemoteMouseEnabled,
    toggleRemoteMouse,
    lastRemoteAction,
    sendRemoteMouseMove,
    sendRemoteMouseClick,
    sendRemoteMouseScroll,
    sendRemoteHotkey
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'whisper' | 'remote_input'>('whisper');
  const [rightPanelTab, setRightPanelTab] = useState<'voice_feed' | 'gemini_chat'>('voice_feed');
  const [remoteText, setRemoteText] = useState('');
  const [remoteTarget, setRemoteTarget] = useState('Active Foreground Window');
  const [remoteSuccessToast, setRemoteSuccessToast] = useState<string | null>(null);

  const [whisperText, setWhisperText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isHoveringScreen, setIsHoveringScreen] = useState(false);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [showDirectTypeBar, setShowDirectTypeBar] = useState(true);
  const [directTypeText, setDirectTypeText] = useState('');

  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcripts when new speech arrives
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  // Handle real video stream if available
  useEffect(() => {
    if (videoRef.current && screenStream) {
      videoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!whisperText.trim()) return;
    sendWhisper(whisperText, 'normal');
    setWhisperText('');
  };

  const quickPrompts = [
    { label: 'Drive Security Battlecard', text: 'Refer to the SOC2 & GDPR Security Whitepaper saved in our Google Drive collateral folder.' },
    { label: 'Highlight SOC2 & KMS', text: 'Highlight our SOC2 Type II compliance and bring-your-own-key KMS integration.' },
    { label: 'Offer 15% Annual Discount', text: 'Mention we can offer 15% off for multi-year enterprise contracts approved this quarter.' },
    { label: 'Clarify EU Data Residency', text: 'Confirm data never leaves the Frankfurt/Dublin AWS availability zones.' },
    { label: 'Ask About Decision Timeline', text: 'Ask who the key stakeholders are for final procurement sign-off by Friday.' },
    { label: 'Pause & Summarize', text: 'Pause here and summarize their 3 main requirements before demoing next slide.' },
  ];

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleRemoteSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!remoteText.trim()) return;
    sendRemoteInput(remoteText.trim(), 'type_text', remoteTarget);
    setRemoteSuccessToast(`Typed: "${remoteText.slice(0, 32)}${remoteText.length > 32 ? '...' : ''}" directly into user PC`);
    setRemoteText('');
    setTimeout(() => setRemoteSuccessToast(null), 3500);
  };

  const handleDirectTypeSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!directTypeText.trim()) return;
    sendRemoteInput(directTypeText.trim(), 'type_text', 'Active Application');
    setRemoteSuccessToast(`Typed: "${directTypeText.slice(0, 32)}${directTypeText.length > 32 ? '...' : ''}" directly into user PC`);
    setDirectTypeText('');
    setTimeout(() => setRemoteSuccessToast(null), 3500);
  };

  const handleScreenKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isRemoteMouseEnabled && !showDirectTypeBar) return;
    if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;

    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toUpperCase();
      if (['C', 'V', 'A', 'Z', 'S', 'X'].includes(key)) {
        e.preventDefault();
        sendRemoteHotkey(`Ctrl+${key}`);
        setRemoteSuccessToast(`Executed remote hotkey: Ctrl+${key}`);
        setTimeout(() => setRemoteSuccessToast(null), 1500);
        return;
      }
    }

    if (e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Tab' || e.key === 'Escape' || e.key === 'Delete' || e.key.startsWith('Arrow')) {
      e.preventDefault();
      let action = e.key;
      if (e.key === 'Backspace') action = '\b';
      else if (e.key === 'Enter') action = '\r\n';
      else if (e.key === 'Tab') action = '\t';
      else if (e.key.startsWith('Arrow')) action = e.key.replace('Arrow', '');

      sendRemoteInput(action, 'type_text', 'Active Application');
      setRemoteSuccessToast(`Executed remote key: ${e.key}`);
      setTimeout(() => setRemoteSuccessToast(null), 1500);
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      sendRemoteInput(e.key, 'type_text', 'Active Application');
      setRemoteSuccessToast(`Typed: "${e.key}" directly into user PC`);
      setTimeout(() => setRemoteSuccessToast(null), 1500);
    }
  };

  // Screen mouse movement handler
  const handleScreenMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!screenContainerRef.current) return;
    const rect = screenContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setHoverCoords({ x, y });

    if (isRemoteMouseEnabled && isRemoteInputAllowed) {
      sendRemoteMouseMove(x, y);
    }
  };

  // Screen click handler
  const handleScreenClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isRemoteMouseEnabled) return;
    sendRemoteMouseClick('left', hoverCoords.x, hoverCoords.y);
  };

  // Screen right click handler
  const handleScreenContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isRemoteMouseEnabled) return;
    sendRemoteMouseClick('right', hoverCoords.x, hoverCoords.y);
  };

  // Screen wheel scroll handler
  const handleScreenWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isRemoteMouseEnabled) return;
    sendRemoteMouseScroll(e.deltaY);
  };

  const filteredTranscripts = transcripts.filter(t =>
    t.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.speakerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-61px)] bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Monitor Status Bar */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-sm text-slate-100">Live Agent Stream:</span>
            <span className="text-sm font-medium text-blue-400">{activeSession.userName}</span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Supervisor Relay: Connected as <strong>{activeSession.assignedMember}</strong></span>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border flex items-center gap-1 ${
            wsConnected
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            <Wifi className="w-3 h-3" />
            <span>{onlineUsers.length} PC{onlineUsers.length === 1 ? '' : 's'} Live</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Full Session Recording Badge */}
          {isRecordingSession && (
            <div className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 font-mono text-xs flex items-center gap-1.5 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>REC {formatDuration(recordingDurationSec)}</span>
              <span className="text-[10px] text-rose-400 hidden sm:inline">(Vault Active)</span>
            </div>
          )}

          {/* Mouse Control Status Pill */}
          <div className={`px-2.5 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 border ${
            isRemoteMouseEnabled
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 ring-1 ring-emerald-500/20'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            <MousePointer className={`w-3 h-3 ${isRemoteMouseEnabled ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <span>Mouse: {isRemoteMouseEnabled ? 'CONTROL ACTIVE' : 'DISABLED'}</span>
          </div>

          {/* Screen Share Mode Toggle */}
          <button
            onClick={screenStream ? stopScreenShare : startRealScreenShare}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
          >
            <Share2 className="w-3.5 h-3.5 text-blue-400" />
            <span>{screenStream ? 'Release Camera / Screen' : 'Capture Real Screen'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Screen Share on Left/Center, Voice & Whisper Console on Right */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left: User Screen Share Mirror & Remote Control Canvas (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950 p-3 sm:p-4 flex flex-col border-r border-slate-800/80 overflow-y-auto">
          {/* Screen Header with ENABLE / DISABLE MOUSE Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-blue-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Interactive Screen Mirror &amp; Remote PC Control
              </h2>
              {isScreenSharing ? (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  RECEIVING STREAM
                </span>
              ) : (
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30">
                  STREAM PAUSED
                </span>
              )}
            </div>

            {/* REMOTE CONTROL TOOLBAR: Mouse AND Type into User PC side-by-side */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleRemoteMouse}
                disabled={!isRemoteInputAllowed}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition shadow-lg active:scale-95 ${
                  !isRemoteInputAllowed
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                    : isRemoteMouseEnabled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white ring-2 ring-emerald-400/50 shadow-emerald-950/50'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600'
                }`}
                title={isRemoteMouseEnabled ? 'Click to disable remote mouse control' : 'Click to enable remote mouse control'}
              >
                <MousePointer className={`w-3.5 h-3.5 ${isRemoteMouseEnabled ? 'text-white animate-bounce' : 'text-slate-400'}`} />
                <span>
                  {isRemoteMouseEnabled ? '🖱️ Remote Mouse: ON' : '🖱️ Enable Remote Mouse'}
                </span>
                <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-mono ${
                  isRemoteMouseEnabled ? 'bg-black/30 text-white' : 'bg-slate-900 text-slate-400'
                }`}>
                  {isRemoteMouseEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => setShowDirectTypeBar(prev => !prev)}
                disabled={!isRemoteInputAllowed}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition shadow-lg active:scale-95 ${
                  !isRemoteInputAllowed
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                    : showDirectTypeBar
                    ? 'bg-purple-600 hover:bg-purple-500 text-white ring-2 ring-purple-400/50 shadow-purple-950/50'
                    : 'bg-purple-950/60 hover:bg-purple-900/80 text-purple-200 border border-purple-700/60'
                }`}
                title="Open direct typing bar to inject keystrokes into whichever program is open on User's PC"
              >
                <Keyboard className="w-3.5 h-3.5 text-purple-300" />
                <span>⌨️ Type into User PC</span>
              </button>
            </div>
          </div>

          {/* Direct Remote Type Bar (Right under screen mirror header) */}
          {showDirectTypeBar && (
            <div className="mb-2 p-2 rounded-xl bg-purple-950/60 border border-purple-500/40 shadow-inner flex flex-wrap items-center gap-2 animate-fade-in">
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold text-xs whitespace-nowrap pl-1">
                <Keyboard className="w-4 h-4 text-purple-400" />
                <span>Direct Write into PC:</span>
              </div>
              <form onSubmit={handleDirectTypeSubmit} className="flex-1 flex items-center gap-2 min-w-[240px]">
                <input
                  type="text"
                  value={directTypeText}
                  onChange={(e) => setDirectTypeText(e.target.value)}
                  placeholder="Type text, code, or URL and press Enter to instantly type into user's PC..."
                  className="flex-1 bg-slate-950 border border-purple-500/50 rounded-lg px-3 py-1.5 text-xs text-white placeholder-purple-400/50 focus:outline-none focus:border-purple-300"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition active:scale-95 shadow-md shadow-purple-900/40"
                >
                  Inject ↵
                </button>
              </form>
            </div>
          )}

          {/* Mouse Status Banner */}
          <div className={`mb-2 px-3 py-1.5 rounded-lg text-xs flex items-center justify-between border transition ${
            isRemoteMouseEnabled
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-slate-900/80 border-slate-800 text-slate-400'
          }`}>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isRemoteMouseEnabled ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
              <span className="text-[11px]">
                {isRemoteMouseEnabled
                  ? <strong>Remote PC Control Active:</strong>
                  : <strong>View Only Mode:</strong>}{' '}
                {isRemoteMouseEnabled
                  ? 'Moving mouse moves user cursor. Clicking clicks. You can also type directly through the screen mirror!'
                  : 'Mouse movement is disabled. Click "Enable Remote Mouse" above to take control of user PC.'}
              </span>
            </div>
            {isRemoteMouseEnabled && (
              <span className="font-mono text-[10px] text-emerald-300">
                Cursor: ({Math.round(hoverCoords.x)}%, {Math.round(hoverCoords.y)}%)
              </span>
            )}
          </div>

          {/* Screen Canvas Container with Interactive Keyboard and Mouse */}
          <div
            ref={screenContainerRef}
            tabIndex={0}
            onKeyDown={handleScreenKeyDown}
            onMouseMove={handleScreenMouseMove}
            onMouseEnter={() => setIsHoveringScreen(true)}
            onMouseLeave={() => setIsHoveringScreen(false)}
            onClick={handleScreenClick}
            onContextMenu={handleScreenContextMenu}
            onWheel={handleScreenWheel}
            className={`relative flex-1 rounded-xl bg-slate-900 border shadow-2xl overflow-hidden min-h-[360px] flex flex-col select-none outline-none transition ${
              isRemoteMouseEnabled
                ? 'cursor-crosshair border-emerald-500/50 ring-1 ring-emerald-500/30'
                : 'border-slate-800 cursor-default'
            }`}
          >
            {screenStream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain bg-black"
              />
            ) : remoteScreenFrame ? (
              <div className="relative w-full h-full bg-black flex items-center justify-center">
                <img
                  src={remoteScreenFrame}
                  alt="Remote Presenter Screen"
                  className="w-full h-full object-contain select-none pointer-events-none"
                />
                {remoteScreenSender && (
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-emerald-500/40 text-[11px] text-emerald-300 font-mono flex items-center gap-1.5 shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>Live PC Screen: {remoteScreenSender}</span>
                  </div>
                )}
              </div>
            ) : isScreenSharing ? (
              /* High-fidelity virtual meeting screen simulation */
              <div className="w-full h-full bg-slate-900 flex flex-col">
                {/* Simulated Google Meet Chrome header */}
                <div className="bg-slate-950 border-b border-slate-800 px-3 py-1.5 flex items-center justify-between text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                    <span className="text-[11px] font-mono text-slate-400 ml-2">meet.google.com/qxw-mtpr-yvb</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Call: <span className="text-slate-200 font-medium">Enterprise Cloud Migration Review</span>
                  </div>
                </div>

                {/* Simulated Google Meet Stage with Client Video & Presentation Deck */}
                <div className="flex-1 p-3 grid grid-cols-1 md:grid-cols-3 gap-2 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
                  {/* Presentation Slide area (2 cols) */}
                  <div className="md:col-span-2 rounded-lg bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between shadow-inner relative overflow-hidden">
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-mono border border-blue-500/30">
                      User Presentation Slide 07 / 24
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Enterprise Architecture</span>
                      <h3 className="text-base font-bold text-white mt-1">Multi-Region Cloud Data Mesh</h3>
                      <p className="text-xs text-slate-400 mt-1">Zero-Trust Isolation, KMS Encryption at Rest &amp; Active Failover</p>
                    </div>

                    {/* Interactive Clickable Hotspots Mockup */}
                    <div className="my-3 p-3 rounded-lg bg-slate-900/80 border border-slate-800/80 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700 hover:border-emerald-500/50 transition">
                        <div className="text-[11px] text-emerald-400 font-semibold">EU-West (Frankfurt)</div>
                        <div className="text-[10px] text-slate-400 mt-1">Primary DB Shard • KMS</div>
                      </div>
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700 hover:border-cyan-500/50 transition">
                        <div className="text-[11px] text-cyan-400 font-semibold">EU-North (Dublin)</div>
                        <div className="text-[10px] text-slate-400 mt-1">Standby Replica • RTO &lt;3s</div>
                      </div>
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700 hover:border-indigo-500/50 transition">
                        <div className="text-[11px] text-indigo-400 font-semibold">US-East (Virginia)</div>
                        <div className="text-[10px] text-slate-400 mt-1">Global Read Replica</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>Shared by Alex Vance (User)</span>
                      <span className="text-emerald-400">● Broadcast Quality 1080p 60Hz</span>
                    </div>
                  </div>

                  {/* Right side participant tiles */}
                  <div className="flex flex-col gap-2">
                    {/* Client CTO Tile */}
                    <div className="flex-1 rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex flex-col justify-between relative overflow-hidden">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">Dr. Michael Chen</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      </div>
                      <div className="flex items-center justify-center my-3">
                        <div className="w-14 h-14 rounded-full bg-slate-800 border-2 border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold text-lg shadow-lg">
                          MC
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center justify-between">
                        <span>Client CTO</span>
                        <span className="text-emerald-400 text-[10px]">Speaking</span>
                      </div>
                    </div>

                    {/* Agent Tile */}
                    <div className="h-24 rounded-lg bg-slate-950 border border-slate-800 p-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-slate-800 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold text-xs">
                          AV
                        </div>
                        <div>
                          <div className="text-xs font-medium text-slate-200">Alex Vance</div>
                          <div className="text-[10px] text-slate-400">Presenter (User)</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500">Muted</span>
                    </div>
                  </div>
                </div>

                {/* Simulated Meet Bottom Bar */}
                <div className="bg-slate-950 border-t border-slate-800/80 px-4 py-2 flex items-center justify-between text-xs text-slate-400">
                  <div className="font-mono text-[11px] text-slate-400">
                    Meeting Audio DSP Stream: <span className="text-emerald-400 font-semibold">Online</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>WDA_EXCLUDEFROMCAPTURE hides overlay from this mirror</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <Tv className="w-12 h-12 text-slate-600 mb-2" />
                <p className="text-sm font-medium text-slate-300">Screen Share Stream is Currently Muted</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  The user has paused their screen broadcast. Click "Screen Live" above or capture real screen to resume.
                </p>
              </div>
            )}

            {/* Virtual Supervisor Mouse Cursor Overlay when hovering & enabled */}
            {isRemoteMouseEnabled && isHoveringScreen && (
              <div
                style={{
                  left: `${hoverCoords.x}%`,
                  top: `${hoverCoords.y}%`,
                  transform: 'translate(-2px, -2px)'
                }}
                className="absolute pointer-events-none z-30 transition-all duration-75 flex items-start gap-1"
              >
                <MousePointer className="w-5 h-5 text-emerald-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] fill-emerald-500/40" />
                <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/60 text-[9px] font-mono text-emerald-200 shadow-md">
                  YOU ({Math.round(hoverCoords.x)}%, {Math.round(hoverCoords.y)}%)
                </span>
              </div>
            )}
          </div>

          {/* Quick Hardware Mouse Clicks & System Hotkeys Bar */}
          <div className="mt-3 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-slate-300 font-semibold text-[11px]">
                <MousePointerClick className="w-3.5 h-3.5 text-emerald-400" />
                <span>Remote Mouse Clicks:</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => sendRemoteMouseClick('left')}
                  disabled={!isRemoteMouseEnabled}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-200 border border-slate-700 disabled:opacity-40 text-[11px] font-medium transition"
                >
                  Left Click
                </button>
                <button
                  onClick={() => sendRemoteMouseClick('right')}
                  disabled={!isRemoteMouseEnabled}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-200 border border-slate-700 disabled:opacity-40 text-[11px] font-medium transition"
                >
                  Right Click
                </button>
                <button
                  onClick={() => {
                    sendRemoteMouseClick('left');
                    setTimeout(() => sendRemoteMouseClick('left'), 150);
                  }}
                  disabled={!isRemoteMouseEnabled}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-200 border border-slate-700 disabled:opacity-40 text-[11px] font-medium transition"
                >
                  Double Click
                </button>
                <button
                  onClick={() => sendRemoteMouseScroll(-120)}
                  disabled={!isRemoteMouseEnabled}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-200 border border-slate-700 disabled:opacity-40 text-[11px] font-medium transition"
                >
                  Scroll Up
                </button>
                <button
                  onClick={() => sendRemoteMouseScroll(120)}
                  disabled={!isRemoteMouseEnabled}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-200 border border-slate-700 disabled:opacity-40 text-[11px] font-medium transition"
                >
                  Scroll Down
                </button>
              </div>
            </div>

            {/* System Hotkeys Row */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-slate-300 font-semibold text-[11px]">
                <Command className="w-3.5 h-3.5 text-purple-400" />
                <span>Inject Remote Hotkey:</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Ctrl+C', key: 'Ctrl+C' },
                  { label: 'Ctrl+V', key: 'Ctrl+V' },
                  { label: 'Ctrl+A', key: 'Ctrl+A' },
                  { label: 'Win+R (Run)', key: 'Win+R' },
                  { label: 'Win+D (Desktop)', key: 'Win+D' },
                  { label: 'Alt+Tab', key: 'Alt+Tab' },
                  { label: 'Enter ↵', key: 'Enter' },
                  { label: 'Esc', key: 'Escape' },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => sendRemoteHotkey(item.key)}
                    disabled={!isRemoteInputAllowed}
                    className="px-2 py-0.5 rounded bg-purple-950/40 hover:bg-purple-900/60 text-purple-200 border border-purple-800/60 disabled:opacity-40 text-[10px] font-mono transition"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Last Action Telemetry */}
            <div className="pt-1 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Status: <strong className="text-slate-200">{lastRemoteAction}</strong></span>
              <span className="text-emerald-400">Hardware Input Relay: 0ms lag</span>
            </div>
          </div>

          {/* Past Session History Simple List View */}
          <div className="mt-3 bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
                <History className="w-3.5 h-3.5 text-blue-400" />
                <span>Past Session History</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {recordedSessions.length} Sessions
              </span>
            </div>

            {recordedSessions.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-500">
                No past session records yet.
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-slate-950/60 max-h-48 overflow-y-auto">
                {recordedSessions.map((session) => (
                  <li key={session.id} className="px-3 py-2.5 hover:bg-slate-800/40 transition text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100 truncate max-w-[360px]">
                        {session.sessionTitle}
                      </span>
                      <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-300">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        <span>{session.recordedAt}</span>
                      </div>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="font-mono text-slate-500">ID: {session.id}</span>
                      <span>•</span>
                      <span>{session.meetingPlatform}</span>
                      <span>•</span>
                      <span className="text-slate-300">Duration: {session.duration}</span>
                      <span>•</span>
                      <span>User: {session.userName}</span>
                      <span>•</span>
                      <span>Supervisor: {session.supervisorName}</span>
                      <span>•</span>
                      <span className="text-slate-500 font-mono">
                        {session.transcripts.length} transcripts / {session.whispers.length} whispers / {session.fileSize}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Audio Transcript, Gemini Co-Pilot & Whisper Coaching Console (5 cols) */}
        <div className="lg:col-span-5 flex flex-col bg-slate-900/50 overflow-hidden">
          {/* Section 1: Real-Time Audio Capture OR Gemini Co-Pilot Chat */}
          <div className="flex-1 flex flex-col border-b border-slate-800 overflow-hidden min-h-[240px]">
            {/* Header Tabs */}
            <div className="bg-slate-900 px-3 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('voice_feed')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    rightPanelTab === 'voice_feed'
                      ? 'bg-cyan-600/25 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Voice Feed</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('gemini_chat')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    rightPanelTab === 'gemini_chat'
                      ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Gemini Co-Pilot</span>
                </button>
              </div>

              {rightPanelTab === 'voice_feed' && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-cyan-500/10 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/20 font-mono">
                    AUTO-TRANSCRIBING
                  </span>
                  <input
                    type="text"
                    placeholder="Filter speech..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[11px] text-slate-200 w-24 sm:w-28 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              )}
            </div>

            {rightPanelTab === 'voice_feed' ? (
              /* Real-time transcripts timeline */
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
                {filteredTranscripts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs">
                    <Mic className="w-8 h-8 text-slate-600 mb-1 animate-pulse" />
                    <span>Listening for conversation on Google Meet...</span>
                  </div>
                ) : (
                  filteredTranscripts.map((t) => {
                    const isClient = t.speaker === 'client';
                    return (
                      <div
                        key={t.id}
                        className={`p-2.5 rounded-xl border text-xs shadow-sm transition ${
                          isClient
                            ? 'bg-slate-900/90 border-slate-800 text-slate-200'
                            : 'bg-blue-950/20 border-blue-900/30 text-blue-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-semibold text-[11px] ${isClient ? 'text-cyan-400' : 'text-blue-400'}`}>
                            {t.speakerName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{t.timestamp}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-200">{t.text}</p>
                      </div>
                    );
                  })
                )}
                <div ref={transcriptEndRef} />
              </div>
            ) : (
              <GeminiChatbotPanel
                activeSession={activeSession}
                transcripts={transcripts}
                onSendToHud={(text) => sendWhisper(text, 'normal')}
              />
            )}
          </div>

          {/* Section 2: Bottom Control Console with Whisper & Remote Input Tabs */}
          <div className="bg-slate-950 p-3 sm:p-4 border-t border-slate-800 shrink-0 space-y-3">
            {/* Tabs Selector */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('whisper')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'whisper'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Whisper Guidance to HUD</span>
                </button>
                <button
                  onClick={() => setActiveTab('remote_input')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'remote_input'
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Remote Write (Type in User PC)</span>
                </button>
              </div>

              {activeTab === 'remote_input' && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Target:</span>
                  <select
                    value={remoteTarget}
                    onChange={(e) => setRemoteTarget(e.target.value)}
                    className="bg-slate-950 text-slate-200 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] focus:outline-none"
                  >
                    <option value="Active Foreground Window">Active Window</option>
                    <option value="Google Meet Chat">Google Meet Chat</option>
                    <option value="Browser / Web Form">Browser / CRM</option>
                    <option value="Document Editor">Document / Notes</option>
                  </select>
                </div>
              )}
            </div>

            {remoteSuccessToast && (
              <div className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2 animate-fade-in">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>{remoteSuccessToast}</span>
              </div>
            )}

            {activeTab === 'whisper' ? (
              <>
                {/* Quick 1-click prompt chips */}
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        sendWhisper(q.text, 'normal');
                      }}
                      className="text-[11px] px-2 py-1 rounded bg-slate-800 hover:bg-blue-600/30 hover:border-blue-500/40 border border-slate-700 text-slate-300 transition flex items-center gap-1 text-left"
                      title={q.text}
                    >
                      <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                      <span>{q.label}</span>
                    </button>
                  ))}
                </div>

                {/* Message input chat form */}
                <form onSubmit={handleSend} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={whisperText}
                      onChange={(e) => setWhisperText(e.target.value)}
                      placeholder="Type coaching prompt to beam directly into User's invisible HUD..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition active:scale-95"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Beam to HUD ➔</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[10px] text-slate-500">Normal coaching text prompt</span>
                    <div className="text-[10px] text-slate-500">
                      Press <strong>Enter</strong> to beam to HUD
                    </div>
                  </div>
                </form>

                {/* History of sent whispers */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span>{whispers.length} whispers transmitted to agent HUD</span>
                  {whispers.length > 0 && (
                    <button
                      onClick={clearWhispers}
                      className="hover:text-rose-400 text-slate-500 transition text-[10px]"
                    >
                      Clear History
                    </button>
                  )}
                </div>
              </>
            ) : (
              /* REMOTE INPUT (WRITE PERMISSION) CONSOLE */
              <div className="space-y-2">
                {!isRemoteInputAllowed ? (
                  <div className="p-3 bg-amber-950/40 border border-amber-500/30 rounded-lg text-xs text-amber-300 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Remote write permission has been revoked by the Administrator in the Governance Center.</span>
                  </div>
                ) : (
                  <>
                    {/* Quick Remote Injections */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => {
                          setRemoteText('https://trust.company.internal/soc2-type-2-report.pdf');
                        }}
                        className="text-[11px] px-2 py-1 rounded bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/40 text-purple-200 transition"
                      >
                        + Paste SOC2 Report URL
                      </button>
                      <button
                        onClick={() => {
                          setRemoteText('DISCOUNT-ENTERPRISE-15-Q4');
                        }}
                        className="text-[11px] px-2 py-1 rounded bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/40 text-purple-200 transition"
                      >
                        + Fill Promo Code "15% OFF"
                      </button>
                      <button
                        onClick={() => {
                          setRemoteText('Frankfurt (eu-central-1) and Dublin (eu-west-1) primary replication');
                        }}
                        className="text-[11px] px-2 py-1 rounded bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/40 text-purple-200 transition"
                      >
                        + Fill EU Region Specs
                      </button>
                    </div>

                    <form onSubmit={handleRemoteSubmit} className="flex gap-2">
                      <input
                        type="text"
                        value={remoteText}
                        onChange={(e) => setRemoteText(e.target.value)}
                        placeholder="Type text or paste URL to inject directly into user's PC..."
                        className="flex-1 bg-slate-950 border border-purple-700/60 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 transition"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-md shadow-purple-500/20 transition active:scale-95"
                      >
                        <Keyboard className="w-3.5 h-3.5" />
                        <span>Type on User PC</span>
                      </button>
                    </form>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                      <span>Keystrokes are injected into <strong>{remoteTarget}</strong> via Windows SendInput.</span>
                      <span className="text-purple-300 font-mono text-[10px]">{remoteInputs.length} remote writes logged</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
