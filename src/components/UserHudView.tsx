import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  ShieldAlert,
  Tv,
  Mic,
  Sliders,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Lock,
  Maximize2,
  Minimize2,
  Bell,
  CheckCircle,
  HelpCircle,
  Keyboard,
  MousePointer,
  Share2,
  Wifi
} from 'lucide-react';

export const UserHudView: React.FC = () => {
  const {
    activeSession,
    isScreenSharing,
    screenStream,
    startRealScreenShare,
    stopScreenShare,
    toggleScreenShare,
    isVoiceCaptureActive,
    toggleVoiceCapture,
    whispers,
    transcripts,
    onlineUsers,
    wsConnected,
    hudOpacity,
    setHudOpacity,
    hudPosition,
    setHudPosition,
    soundAlertsEnabled,
    setSoundAlertsEnabled,
    hudCollapsed,
    setHudCollapsed,
    triggerManualTranscript,
    remoteInputs,
    isRecordingSession,
    isRemoteMouseEnabled,
    remoteCursorPos,
    lastRemoteAction
  } = useWorkspace();

  const [desktopMode, setDesktopMode] = useState<'meet_call' | 'presentation' | 'clean'>('meet_call');
  const [showConfig, setShowConfig] = useState(false);

  // Quick speech test helper for the user to simulate their own microphone input
  const handleTestUserVoice = () => {
    triggerManualTranscript("I'm sharing my screen right now. Let's look at the deployment architecture diagram on slide four.", 'agent');
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-61px)] bg-slate-950 text-slate-100 relative overflow-hidden">
      {/* Background Simulated Desktop / Meeting Call */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* Background Canvas: Google Meet Call View */}
        {desktopMode === 'meet_call' && (
          <div className="w-full h-full bg-slate-900 flex flex-col">
            {/* Browser top tab bar */}
            <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <span className="ml-2 font-mono text-[11px] text-slate-300">Google Meet - {activeSession.meetingTitle}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className={`px-2 py-0.5 rounded border flex items-center gap-1 font-mono ${
                  wsConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  <Wifi className="w-3 h-3" />
                  <span>{onlineUsers.length} PC{onlineUsers.length === 1 ? '' : 's'} Connected</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {screenStream ? 'Broadcasting Real PC Screen' : 'You are sharing your screen'}
                </span>
              </div>
            </div>

            {/* Main Stage: Call interface */}
            <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950">
              {/* Client Participant Tile */}
              <div className="h-72 rounded-2xl bg-slate-950 border border-slate-800/80 p-6 flex flex-col justify-between shadow-2xl relative">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-200">Dr. Michael Chen (CTO)</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> SPEAKING
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center text-white font-bold text-3xl shadow-xl ring-4 ring-cyan-500/20">
                    MC
                  </div>
                  <span className="mt-3 text-xs text-cyan-300 font-medium">GlobalTech Enterprises</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Microphone: Audio streaming to relay</span>
                  <span className="text-emerald-400 text-xs">Audio Capture: DSP Active</span>
                </div>
              </div>

              {/* Your Presenter Tile */}
              <div className="h-72 rounded-2xl bg-slate-950 border border-slate-800/80 p-6 flex flex-col justify-between shadow-2xl relative">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-200">Alex Vance (Your Camera)</span>
                  <span className="text-[10px] text-slate-400">Presenter</span>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-700 flex items-center justify-center text-white font-bold text-3xl shadow-xl ring-4 ring-indigo-500/20">
                    AV
                  </div>
                  <span className="mt-3 text-xs text-indigo-300 font-medium">Account Representative</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="text-emerald-400">Screen Broadcaster: Online</span>
                  <button
                    onClick={handleTestUserVoice}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] transition"
                  >
                    Simulate Mic Line
                  </button>
                </div>
              </div>
            </div>

            {/* Meet bottom controls */}
            <div className="bg-slate-950 border-t border-slate-800 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="text-slate-300 font-medium">11:22 AM | qxw-mtpr-yvb</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={screenStream ? stopScreenShare : startRealScreenShare}
                  className={`px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 transition ${
                    screenStream
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-900/30'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{screenStream ? 'Stop Real PC Screen' : 'Share Real PC Screen to Supervisor'}</span>
                </button>
                <button
                  onClick={toggleScreenShare}
                  className={`px-3 py-1.5 rounded-lg font-medium text-xs flex items-center gap-1.5 ${
                    isScreenSharing ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>{isScreenSharing ? 'Stop Simulated Feed' : 'Enable Simulated Feed'}</span>
                </button>
              </div>
              <div className="text-[11px] text-slate-400">
                Notice: Incoming guidance prompts from Company Member appear automatically in your HUD.
              </div>
            </div>
          </div>
        )}

        {/* Clean presentation / workplace mode */}
        {desktopMode === 'presentation' && (
          <div className="w-full h-full bg-slate-900 p-8 flex flex-col justify-center items-center text-center">
            <div className="max-w-2xl p-8 rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-blue-400">Client Slide Deck</span>
              <h2 className="text-2xl font-bold text-white mt-2">Architecture & Deployment Roadmap</h2>
              <p className="text-sm text-slate-400 mt-2">
                This desktop space represents the software or presentation you have open while on your client call.
                The overlay HUD stays accessible while remaining excluded from Google Meet and AnyDesk screen feeds.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => setDesktopMode('meet_call')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs"
                >
                  Switch to Meet Call Screen
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Simulated Remote Hardware Cursor when Supervisor Mouse is Enabled */}
        {isRemoteMouseEnabled && remoteCursorPos && (
          <div
            style={{
              left: `${remoteCursorPos.x}%`,
              top: `${remoteCursorPos.y}%`,
              transition: 'left 0.08s ease-out, top 0.08s ease-out'
            }}
            className="absolute pointer-events-none z-20 flex items-start gap-1 drop-shadow-2xl"
          >
            <div className="relative">
              <MousePointer className="w-6 h-6 text-emerald-400 fill-emerald-500/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping absolute -top-1 -left-1" />
            </div>
            <div className="px-2 py-0.5 rounded bg-emerald-950/95 border border-emerald-500/80 text-[10px] font-mono text-emerald-200 shadow-xl flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Supervisor Mouse: ({Math.round(remoteCursorPos.x)}%, {Math.round(remoteCursorPos.y)}%)</span>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* THE GHOST HUD / MINIMAL TELEPROMPTER OVERLAY            */}
        {/* ======================================================== */}
        <div
          style={{ opacity: hudOpacity }}
          className={`absolute z-30 transition-all duration-200 pointer-events-auto ${
            hudPosition === 'top-right'
              ? 'top-4 right-4 w-96'
              : hudPosition === 'top-left'
              ? 'top-4 left-4 w-96'
              : hudPosition === 'bottom-right'
              ? 'bottom-16 right-4 w-96'
              : 'top-12 right-12 w-[420px]'
          }`}
        >
          <div className="bg-slate-950/95 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden ring-1 ring-white/10">
            {/* HUD Top Bar */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-950 px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="font-bold text-xs text-white tracking-wide">OMNIASSIST HUD</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono border border-indigo-500/30">
                  READ-ONLY
                </span>
                {isRecordingSession && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono border border-rose-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    REC
                  </span>
                )}
              </div>

              {/* HUD Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowConfig(!showConfig)}
                  className={`p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition ${
                    showConfig ? 'text-blue-400 bg-slate-800' : ''
                  }`}
                  title="HUD Settings & Opacity"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setSoundAlertsEnabled(!soundAlertsEnabled)}
                  className={`p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition ${
                    soundAlertsEnabled ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                  title={soundAlertsEnabled ? 'Audio Chime On' : 'Audio Chime Muted'}
                >
                  {soundAlertsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setHudCollapsed(!hudCollapsed)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  title={hudCollapsed ? 'Expand HUD' : 'Collapse HUD'}
                >
                  {hudCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Config Tray */}
            {showConfig && (
              <div className="bg-slate-900 border-b border-slate-800 p-3 text-xs space-y-2.5 text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Opacity / Ghost Mode:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0.25"
                      max="1"
                      step="0.05"
                      value={hudOpacity}
                      onChange={(e) => setHudOpacity(parseFloat(e.target.value))}
                      className="w-24 accent-blue-500"
                    />
                    <span className="font-mono text-[11px] w-8 text-right">{Math.round(hudOpacity * 100)}%</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Docking Position:</span>
                  <select
                    value={hudPosition}
                    onChange={(e) => setHudPosition(e.target.value as unknown as typeof hudPosition)}
                    className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-[11px] text-slate-200"
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                  </select>
                </div>

                <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle className="w-3 h-3" /> WDA_EXCLUDEFROMCAPTURE: Inactive in remote capture
                  </span>
                </div>
              </div>
            )}

            {/* Collapsed view pill */}
            {hudCollapsed ? (
              <div className="p-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Bell className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
                  <span>{whispers.length} coaching prompts ready</span>
                </div>
                <button
                  onClick={() => setHudCollapsed(false)}
                  className="text-[11px] text-blue-400 hover:underline"
                >
                  Expand
                </button>
              </div>
            ) : (
              /* Expanded HUD Body */
              <div className="p-3.5 flex flex-col gap-3 max-h-[460px] overflow-y-auto">
                {/* Voice capture relay indicator */}
                <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Mic className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    <span className="text-[11px] text-slate-300">Google Meet Audio Relay:</span>
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>Transmitting to Member</span>
                  </div>
                </div>

                {/* Status notice: User Cannot Write */}
                <div className="px-2.5 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>
                    <strong>Read-Only HUD:</strong> Prompts from Company Member appear below automatically.
                  </span>
                </div>

                {/* Remote Input Received Notification (Live Write Access) */}
                {remoteInputs.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-purple-950/60 border border-purple-500/50 text-xs text-purple-200 shadow-md">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-purple-300">
                        <Keyboard className="w-3.5 h-3.5 text-purple-400" />
                        <span>Remote Keystroke Injected</span>
                      </div>
                      <span className="text-[10px] text-purple-400 font-mono">{remoteInputs[0].timestamp}</span>
                    </div>
                    <div className="bg-slate-950 px-2 py-1.5 rounded border border-purple-900/60 font-mono text-[11px] text-white break-all">
                      "{remoteInputs[0].content}"
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-purple-300/80">
                      <span>Target: {remoteInputs[0].targetApp}</span>
                      <span className="text-emerald-400 font-medium">Injected to PC Window ✓</span>
                    </div>
                  </div>
                )}

                {/* Remote Mouse Active Alert */}
                {isRemoteMouseEnabled && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-200 shadow-md flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MousePointer className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <div>
                        <div className="font-semibold text-emerald-300 text-[11px]">Remote Mouse Control: ACTIVE</div>
                        <div className="text-[10px] text-emerald-400/80">Supervisor is controlling your mouse &amp; screen</div>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[9px] border border-emerald-500/30">
                      LIVE
                    </span>
                  </div>
                )}

                {/* Stream of incoming coach whispers */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-300">
                      Incoming Coach Whispers ({whispers.length})
                    </span>
                    <span className="text-[10px] text-slate-500">Live Beam</span>
                  </div>

                  {whispers.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 text-center text-xs text-slate-500">
                      Waiting for guidance prompts from Company Member...
                    </div>
                  ) : (
                    whispers.slice(-5).map((w) => {
                      return (
                        <div
                          key={w.id}
                          className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-xs shadow-md transition-all"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-semibold text-xs text-blue-300">{w.senderName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{w.timestamp}</span>
                          </div>

                          <p className="text-xs font-normal leading-relaxed text-slate-200">
                            {w.content}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Real-time transcribed feedback snippet from meeting */}
                {transcripts.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                      Last Meeting Audio Detected
                    </span>
                    <div className="mt-1 p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] text-slate-300">
                      <span className="text-cyan-400 font-medium">
                        {transcripts[transcripts.length - 1].speakerName}:
                      </span>{' '}
                      <span className="italic text-slate-300">
                        "{transcripts[transcripts.length - 1].text}"
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
