import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  Shield,
  UserCheck,
  Eye,
  Radio,
  Tv,
  Mic,
  MicOff,
  Columns,
  Info,
  RotateCcw,
  Sparkles,
  Sliders,
  Folder,
  LogOut,
  User as UserIcon
} from 'lucide-react';

interface HeaderProps {
  onOpenArchitectureModal: () => void;
  onOpenDotNetModal: () => void;
  onOpenGoogleDriveModal: () => void;
  isSplitView: boolean;
  setIsSplitView: (val: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenArchitectureModal,
  onOpenDotNetModal,
  onOpenGoogleDriveModal,
  isSplitView,
  setIsSplitView
}) => {
  const { userProfile, logout } = useAuth();
  const {
    currentRole,
    setCurrentRole,
    isScreenSharing,
    toggleScreenShare,
    isVoiceCaptureActive,
    toggleVoiceCapture,
    resetWorkspace,
    triggerManualTranscript,
    activeSession,
    onlineUsers,
    wsConnected
  } = useWorkspace();

  const [clientQuestionInput, setClientQuestionInput] = useState('');
  const [showSimMenu, setShowSimMenu] = useState(false);

  const roles: { id: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'admin',
      label: 'Admin',
      icon: <Shield className="w-4 h-4 text-amber-400" />,
      desc: 'Audit logs & authority controls'
    },
    {
      id: 'company_member',
      label: 'Company Member',
      icon: <UserCheck className="w-4 h-4 text-blue-400" />,
      desc: 'View screen, hear voice & whisper prompts'
    },
    {
      id: 'user',
      label: 'User (HUD)',
      icon: <Eye className="w-4 h-4 text-emerald-400" />,
      desc: 'Read-only coaching HUD & stream transmitter'
    }
  ];

  const handleSimulateQuestion = (preset?: string) => {
    const text = preset || clientQuestionInput.trim();
    if (!text) return;
    triggerManualTranscript(text, 'client');
    setClientQuestionInput('');
    setShowSimMenu(false);
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Logo and system status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 shadow-md shadow-blue-500/20">
            <Radio className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-100 text-base tracking-tight">OmniAssist</span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                Stealth Relay v3.4
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className={`inline-block w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
              <span>Session: <strong className="text-slate-300">{activeSession.id}</strong></span>
              <span className="text-slate-600">•</span>
              <span className="hidden sm:inline">
                {wsConnected ? `${onlineUsers.length} PC${onlineUsers.length === 1 ? '' : 's'} Synced` : 'Reconnecting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Role Switcher Tabs (Full switcher for Admin; locked workspace indicator for Member / Normal User) */}
        {userProfile?.role === 'admin' ? (
          <div className="flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800 shadow-inner">
            {roles.map(r => {
              const isActive = currentRole === r.id && !isSplitView;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setIsSplitView(false);
                    setCurrentRole(r.id);
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                  title={r.desc}
                >
                  {r.icon}
                  <span>{r.label}</span>
                </button>
              );
            })}

            <div className="w-[1px] h-4 bg-slate-800 mx-1" />

            {/* Dual Split view button */}
            <button
              onClick={() => setIsSplitView(!isSplitView)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isSplitView
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
              title="Side-by-side view: Company Member & User HUD"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Live Split View</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-medium">
            {userProfile?.role === 'company_member' ? (
              <>
                <UserCheck className="w-4 h-4 text-blue-400" />
                <span className="text-blue-200">Company Member Workspace</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-200">Normal User (HUD) Workspace</span>
              </>
            )}
          </div>
        )}

        {/* Global Toolbar & Stream Status */}
        <div className="flex items-center gap-2">
          {/* Screen Share status toggle */}
          <button
            onClick={toggleScreenShare}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isScreenSharing
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
            title={isScreenSharing ? 'Screen share is streaming to member' : 'Screen share muted'}
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{isScreenSharing ? 'Screen Live' : 'Screen Paused'}</span>
          </button>

          {/* Voice Stream status toggle */}
          <button
            onClick={toggleVoiceCapture}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isVoiceCaptureActive
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
            title={isVoiceCaptureActive ? 'Meeting voice DSP audio capture active' : 'Audio capture muted'}
          >
            {isVoiceCaptureActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{isVoiceCaptureActive ? 'Meet Audio On' : 'Audio Muted'}</span>
          </button>

          {/* Quick Simulation trigger dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowSimMenu(!showSimMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              title="Inject customer voice dialogue"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Simulate Speech</span>
            </button>

            {showSimMenu && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 z-50 text-xs text-slate-200">
                <div className="font-semibold text-slate-100 mb-2 flex items-center justify-between">
                  <span>Inject Meet Audio (Client Voice)</span>
                  <button onClick={() => setShowSimMenu(false)} className="text-slate-400 hover:text-white">✕</button>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Simulate voice spoken in Google Meet. It automatically transcribes and sends to Company Member chat.
                </p>
                <div className="space-y-1.5 mb-3">
                  <button
                    onClick={() => handleSimulateQuestion("What is your SLA guarantee for 99.99% uptime?")}
                    className="w-full text-left p-1.5 rounded bg-slate-800/80 hover:bg-blue-900/40 hover:text-blue-300 text-[11px] transition"
                  >
                    "What is your SLA guarantee for 99.99% uptime?"
                  </button>
                  <button
                    onClick={() => handleSimulateQuestion("Can you match Competitor X's annual discount offer?")}
                    className="w-full text-left p-1.5 rounded bg-slate-800/80 hover:bg-blue-900/40 hover:text-blue-300 text-[11px] transition"
                  >
                    "Can you match Competitor X's annual discount offer?"
                  </button>
                  <button
                    onClick={() => handleSimulateQuestion("Does your solution support biometric SAML single sign-on?")}
                    className="w-full text-left p-1.5 rounded bg-slate-800/80 hover:bg-blue-900/40 hover:text-blue-300 text-[11px] transition"
                  >
                    "Does your solution support biometric SAML SSO?"
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={clientQuestionInput}
                    onChange={(e) => setClientQuestionInput(e.target.value)}
                    placeholder="Type custom voice line..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSimulateQuestion();
                    }}
                  />
                  <button
                    onClick={() => handleSimulateQuestion()}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-medium text-xs"
                  >
                    Send
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Google Drive Workspace Integration */}
          <button
            onClick={onOpenGoogleDriveModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 transition shadow-sm"
            title="Browse Google Drive collateral & save session transcripts"
          >
            <Folder className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Google Drive</span>
          </button>

          {/* .NET Solution Code Exporter */}
          <button
            onClick={onOpenDotNetModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 transition shadow-sm"
            title="Inspect and Export Full .NET 8 (C# / WPF) Solution"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">.NET C# Solution</span>
          </button>

          {/* Undetectable Stealth Architecture Info */}
          <button
            onClick={onOpenArchitectureModal}
            className="flex items-center gap-1 p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
            title="Undetectable Screen Share & Taskbar Bypass Architecture Details"
          >
            <Info className="w-4 h-4 text-cyan-400" />
          </button>

          {/* Reset Workspace */}
          <button
            onClick={resetWorkspace}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
            title="Reset simulation state"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* User Profile & Sign Out */}
          {userProfile && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800/90 rounded-xl px-2.5 py-1.5 shadow-inner">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
                  {userProfile.displayName ? userProfile.displayName.charAt(0).toUpperCase() : <UserIcon className="w-3.5 h-3.5" />}
                </div>
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-semibold text-slate-200 leading-tight max-w-[140px] truncate">
                    {userProfile.displayName}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-none mt-0.5 font-mono truncate max-w-[140px]">
                    ID: {userProfile.loginId || userProfile.email}
                  </div>
                </div>
                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border leading-none ${
                  userProfile.role === 'admin'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : userProfile.role === 'company_member'
                    ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}>
                  {userProfile.role === 'admin' ? 'ADMIN' : userProfile.role === 'company_member' ? 'MEMBER' : 'USER'}
                </span>
              </div>

              <button
                onClick={() => {
                  setIsSplitView(false);
                  logout();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition shadow-sm"
                title="Sign out of enterprise session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
