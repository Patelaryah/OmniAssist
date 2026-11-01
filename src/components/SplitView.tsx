import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  Send,
  Tv,
  Mic,
  MessageSquare,
  Sparkles,
  Zap,
  Lock,
  Volume2,
  Sliders,
  CheckCircle,
  HelpCircle,
  Columns
} from 'lucide-react';

export const SplitView: React.FC = () => {
  const {
    activeSession,
    isScreenSharing,
    transcripts,
    whispers,
    sendWhisper,
    triggerManualTranscript,
    hudOpacity,
    setHudOpacity
  } = useWorkspace();

  const [memberInput, setMemberInput] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent' | 'highlight'>('normal');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberInput.trim()) return;
    sendWhisper(memberInput.trim(), priority);
    setMemberInput('');
  };

  const handleQuickClientQuestion = (text: string) => {
    triggerManualTranscript(text, 'client');
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-61px)] bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Banner explaining the Dual-Role Interaction */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Columns className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-slate-200">Live Dual-Role Simulation:</span>
          <span className="text-slate-400">
            Witness how Google Meet voice flows to Company Member, and Member whispers beam to the User HUD in real-time.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">Quick Client Prompt:</span>
          <button
            onClick={() => handleQuickClientQuestion("What is your data residency policy for Germany?")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] border border-slate-700"
          >
            "Data residency in Germany?"
          </button>
          <button
            onClick={() => handleQuickClientQuestion("Do you have 24/7 dedicated telephone support?")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] border border-slate-700"
          >
            "24/7 Phone Support?"
          </button>
        </div>
      </div>

      {/* Side-by-Side Grid */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-800">
        {/* ========================================================= */}
        {/* LEFT PANEL: COMPANY MEMBER CONSOLE                        */}
        {/* ========================================================= */}
        <div className="flex flex-col bg-slate-950 overflow-hidden">
          {/* Header */}
          <div className="bg-slate-900/90 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-blue-400">
                1. Company Member (Supervisor) View
              </h3>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              Monitored: {activeSession.userName}
            </span>
          </div>

          {/* Screen Thumbnail & Live Voice Transcript */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* Screen Share Preview Bar */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-300 font-medium">User Screen Share Feed:</span>
                <span className="text-emerald-400 font-mono text-[11px]">Active (1080p 30fps)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Excluded HUD: Invisible</span>
            </div>

            {/* Meeting Audio Feed */}
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Mic className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Google Meet Audio Stream (Transcribed)</span>
                </div>
                <span className="text-[10px] bg-cyan-500/10 text-cyan-300 px-1.5 py-0.2 rounded border border-cyan-500/20 font-mono">
                  LIVE DSP
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                {transcripts.slice(-4).map((t) => (
                  <div
                    key={t.id}
                    className={`p-2 rounded-lg border ${
                      t.speaker === 'client'
                        ? 'bg-slate-900 border-slate-700/80 text-slate-200'
                        : 'bg-blue-950/20 border-blue-900/30 text-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                      <span className={t.speaker === 'client' ? 'text-cyan-400 font-bold' : 'text-blue-400 font-bold'}>
                        {t.speakerName}
                      </span>
                      <span>{t.timestamp}</span>
                    </div>
                    <p className="text-xs leading-relaxed">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Member Whisper Input Form */}
          <div className="p-3 bg-slate-900 border-t border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1 text-[11px]">
                <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                Dispatch Guidance Whisper To Agent
              </span>
              <div className="flex gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setPriority('normal')}
                  className={`px-1.5 py-0.5 rounded capitalize ${priority === 'normal' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setPriority('urgent')}
                  className={`px-1.5 py-0.5 rounded capitalize ${priority === 'urgent' ? 'bg-rose-600 text-white font-bold' : 'bg-slate-800 text-slate-400'}`}
                >
                  Urgent
                </button>
                <button
                  type="button"
                  onClick={() => setPriority('highlight')}
                  className={`px-1.5 py-0.5 rounded capitalize ${priority === 'highlight' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}
                >
                  Highlight
                </button>
              </div>
            </div>

            {/* Quick chips */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => sendWhisper("Offer 15% discount if they confirm POC date today.", "highlight")}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
              >
                + Offer 15% Discount
              </button>
              <button
                type="button"
                onClick={() => sendWhisper("Highlight AWS Frankfurt & Dublin nodes for strict GDPR compliance.", "urgent")}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700"
              >
                + Mention GDPR Nodes
              </button>
            </div>

            <form onSubmit={handleSend} className="flex gap-2">
              <input
                type="text"
                value={memberInput}
                onChange={(e) => setMemberInput(e.target.value)}
                placeholder="Type whisper prompt to appear on user screen..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium flex items-center gap-1 shadow"
              >
                <Send className="w-3 h-3" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL: USER HUD OVERLAY DISPLAY                     */}
        {/* ========================================================= */}
        <div className="flex flex-col bg-slate-950 overflow-hidden relative">
          {/* Header */}
          <div className="bg-slate-900/90 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-400">
                2. User (Agent) Screen & HUD Overlay
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                User Can't Write (Read-Only)
              </span>
            </div>
          </div>

          {/* User Screen Background Mockup with Floating HUD */}
          <div className="flex-1 p-4 bg-slate-900 relative overflow-y-auto flex flex-col justify-between">
            {/* Background Workplace Window Mockup */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs shadow-inner opacity-40">
              <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2 mb-2">
                <span>Google Meet Window (Active Call with Client)</span>
                <span className="text-emerald-400">Audio DSP Streaming</span>
              </div>
              <div className="h-32 flex items-center justify-center text-slate-500 text-center">
                User's Google Meet call running on primary monitor.
                <br />
                The HUD below is rendered with WDA_EXCLUDEFROMCAPTURE
                <br />
                so attendees cannot see it during screen sharing.
              </div>
            </div>

            {/* The Floating Read-Only HUD Card */}
            <div
              style={{ opacity: hudOpacity }}
              className="mt-3 rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl p-4 ring-1 ring-white/10"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="font-bold text-xs text-white">AGENT GUIDANCE HUD</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                    Auto-Stream
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Read-Only</span>
                </div>
              </div>

              {/* Incoming Whispers */}
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {whispers.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-900/50 text-slate-500 text-center text-xs">
                    No whispers received yet. When Company Member types on the left, it shows here instantly!
                  </div>
                ) : (
                  whispers.slice(-4).map((w) => (
                    <div
                      key={w.id}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        w.priority === 'urgent'
                          ? 'bg-rose-950/40 border-rose-500/50 text-rose-100'
                          : w.priority === 'highlight'
                          ? 'bg-amber-950/30 border-amber-500/40 text-amber-100'
                          : 'bg-slate-900 border-slate-800 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span className="font-semibold text-blue-300">From {w.senderName}</span>
                        <span>{w.timestamp}</span>
                      </div>
                      <p className="text-xs font-medium text-slate-100">{w.content}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Status bar */}
              <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Screen Broadcasting
                </span>
                <span>User Input: Locked (Prompter Mode)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
