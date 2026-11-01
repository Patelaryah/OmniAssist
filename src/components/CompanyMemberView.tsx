import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  Send,
  Tv,
  Mic,
  MessageSquare,
  AlertCircle,
  Sparkles,
  Zap,
  Volume2,
  CheckCheck,
  ShieldCheck,
  Share2,
  Maximize2
} from 'lucide-react';

export const CompanyMemberView: React.FC = () => {
  const {
    activeSession,
    isScreenSharing,
    screenStream,
    startRealScreenShare,
    stopScreenShare,
    isVoiceCaptureActive,
    transcripts,
    whispers,
    sendWhisper,
    clearWhispers
  } = useWorkspace();

  const [whisperText, setWhisperText] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent' | 'highlight'>('normal');
  const [searchQuery, setSearchQuery] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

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
    sendWhisper(whisperText, priority);
    setWhisperText('');
  };

  const quickPrompts = [
    { label: 'Drive Security Battlecard', text: 'Refer to the SOC2 & GDPR Security Whitepaper saved in our Google Drive collateral folder.', priority: 'highlight' as const },
    { label: 'Highlight SOC2 & KMS', text: 'Highlight our SOC2 Type II compliance and bring-your-own-key KMS integration.', priority: 'urgent' as const },
    { label: 'Offer 15% Annual Discount', text: 'Mention we can offer 15% off for multi-year enterprise contracts approved this quarter.', priority: 'highlight' as const },
    { label: 'Clarify EU Data Residency', text: 'Confirm data never leaves the Frankfurt/Dublin AWS availability zones.', priority: 'normal' as const },
    { label: 'Ask About Decision Timeline', text: 'Ask who the key stakeholders are for final procurement sign-off by Friday.', priority: 'normal' as const },
    { label: 'Pause & Summarize', text: 'Pause here and summarize their 3 main requirements before demoing next slide.', priority: 'highlight' as const },
  ];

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
        </div>

        <div className="flex items-center gap-2">
          {screenStream ? (
            <button
              onClick={stopScreenShare}
              className="px-2.5 py-1 text-xs rounded bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600/30 transition flex items-center gap-1"
            >
              <Tv className="w-3 h-3" /> Stop Real Display
            </button>
          ) : (
            <button
              onClick={startRealScreenShare}
              className="px-2.5 py-1 text-xs rounded bg-blue-600/20 text-blue-300 border border-blue-500/30 hover:bg-blue-600/30 transition flex items-center gap-1"
              title="Capture real desktop screen via browser API"
            >
              <Share2 className="w-3 h-3" /> Capture Real Screen
            </button>
          )}

          <div className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-300 flex items-center gap-1">
            <span className="text-emerald-400 font-mono">30 FPS</span> • <span>1080p</span> • <span>14ms</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Screen Share on Left/Center, Voice & Whisper Console on Right */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left: User Screen Share Mirror (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950 p-3 sm:p-4 flex flex-col border-r border-slate-800/80 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-blue-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Live User Screen Mirror
              </h2>
              {isScreenSharing ? (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  RECEIVING DISPLAY STREAM
                </span>
              ) : (
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30">
                  STREAM PAUSED
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>Ghost HUD invisible to viewer</span>
            </div>
          </div>

          {/* Screen Container */}
          <div className="relative flex-1 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden min-h-[360px] flex flex-col">
            {screenStream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain bg-black"
              />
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
                      <p className="text-xs text-slate-400 mt-1">Zero-Trust Isolation, KMS Encryption at Rest & Active Failover</p>
                    </div>

                    {/* Architectural diagram mockup */}
                    <div className="my-3 p-3 rounded-lg bg-slate-900/80 border border-slate-800/80 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700">
                        <div className="text-[11px] text-emerald-400 font-semibold">EU-West (Frankfurt)</div>
                        <div className="text-[10px] text-slate-400 mt-1">Primary DB Shard • KMS</div>
                      </div>
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700">
                        <div className="text-[11px] text-cyan-400 font-semibold">EU-North (Dublin)</div>
                        <div className="text-[10px] text-slate-400 mt-1">Standby Replica • RTO &lt;3s</div>
                      </div>
                      <div className="p-2 rounded bg-slate-800/70 border border-slate-700">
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
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="text-cyan-300">Client CTO (Speaking)</span>
                        <Mic className="w-3 h-3 text-emerald-400 animate-bounce" />
                      </div>
                    </div>

                    {/* Agent / User Tile */}
                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
                          AV
                        </div>
                        <div>
                          <div className="text-xs font-medium text-slate-200">Alex Vance (You)</div>
                          <div className="text-[10px] text-slate-400">Presenting screen</div>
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
          </div>

          {/* Quick Screen Share Explanation Banner */}
          <div className="mt-3 p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-blue-400" />
              Company Member receives full screen broadcast in real-time with zero latency.
            </span>
            <span className="text-slate-500 font-mono">Stream ID: #STR-889</span>
          </div>
        </div>

        {/* Right: Audio Transcript & Whisper Coaching Console (5 cols) */}
        <div className="lg:col-span-5 flex flex-col bg-slate-900/50 overflow-hidden">
          {/* Section 1: Real-Time Audio Capture from Meet / Zoom */}
          <div className="flex-1 flex flex-col border-b border-slate-800 overflow-hidden min-h-[220px]">
            {/* Header */}
            <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Meeting Voice Feed (Meet / Zoom)
                </h3>
              </div>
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
            </div>

            {/* Transcript scroll view */}
            <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
              {filteredTranscripts.length === 0 ? (
                <div className="text-center text-slate-500 text-xs py-8">
                  No transcripts match query. Waiting for voice audio...
                </div>
              ) : (
                filteredTranscripts.map((item) => {
                  const isClient = item.speaker === 'client';
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-lg border text-xs transition ${
                        isClient
                          ? 'bg-slate-900/90 border-slate-800 text-slate-200'
                          : 'bg-blue-950/20 border-blue-900/30 text-blue-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`font-semibold text-[11px] ${isClient ? 'text-cyan-400' : 'text-blue-400'}`}>
                          {item.speakerName}
                        </span>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                          {item.sentiment && (
                            <span className="capitalize px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                              {item.sentiment}
                            </span>
                          )}
                          <span>{item.timestamp}</span>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-200">{item.text}</p>
                      {item.highlightedKeywords && item.highlightedKeywords.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {item.highlightedKeywords.map((kw, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium"
                            >
                              ★ Key topic: {kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* Section 2: Whisper Console (Send messages to user HUD) */}
          <div className="shrink-0 bg-slate-900/95 border-t border-slate-800 p-3 sm:p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Send Whisper Guidance To User
                </span>
                <span className="text-[10px] text-slate-400">(User cannot write back)</span>
              </div>
              <div className="flex items-center gap-1">
                {(['normal', 'urgent', 'highlight'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded capitalize transition ${
                      priority === p
                        ? p === 'urgent'
                          ? 'bg-rose-500 text-white'
                          : p === 'highlight'
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick 1-click prompt chips */}
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    sendWhisper(q.text, q.priority);
                  }}
                  className="text-[11px] px-2 py-1 rounded bg-slate-800 hover:bg-blue-600/30 hover:border-blue-500/40 border border-slate-700 text-slate-300 transition flex items-center gap-1 text-left"
                  title={q.text}
                >
                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>{q.label}</span>
                </button>
              ))}
            </div>

            {/* Message input */}
            <form onSubmit={handleSend} className="flex gap-2">
              <input
                type="text"
                value={whisperText}
                onChange={(e) => setWhisperText(e.target.value)}
                placeholder="Type real-time prompt to display on User's teleprompter HUD..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>

            {/* History of sent whispers */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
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
          </div>
        </div>
      </div>
    </div>
  );
};
