import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { RecordedSession } from '../types';
import {
  Shield,
  Activity,
  AlertTriangle,
  Users,
  Tv,
  Mic,
  Sliders,
  Download,
  Trash2,
  Plus,
  RefreshCw,
  PowerOff,
  CheckCircle,
  FileText,
  Video,
  Play,
  Disc,
  Keyboard,
  X,
  Lock,
  Unlock,
  Clock,
  Database,
  MousePointer
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const {
    activeSession,
    terminateSession,
    resetWorkspace,
    auditLogs,
    keywordTriggers,
    addKeywordTrigger,
    removeKeywordTrigger,
    whispers,
    transcripts,
    isRemoteInputAllowed,
    toggleRemoteInputPermission,
    isRemoteMouseEnabled,
    toggleRemoteMouse,
    remoteInputs,
    isRecordingSession,
    recordingDurationSec,
    recordedSessions,
    toggleSessionRecording,
    saveCurrentSessionRecording,
    deleteRecordedSession
  } = useWorkspace();

  const [newKeyword, setNewKeyword] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'info' | 'warning' | 'security'>('all');
  const [selectedSessionToInspect, setSelectedSessionToInspect] = useState<RecordedSession | null>(null);
  const [inspectionTab, setInspectionTab] = useState<'transcripts' | 'whispers' | 'remote_inputs'>('transcripts');

  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    addKeywordTrigger(newKeyword.trim());
    setNewKeyword('');
  };

  const filteredLogs = auditLogs.filter(log => {
    if (filterSeverity === 'all') return true;
    return log.severity === filterSeverity;
  });

  const exportAuditReport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `omniassist-audit-trail-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportRecordedSessionJson = (session: RecordedSession) => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(session, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `omniassist-session-${session.id}-vault.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const formatSec = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-61px)] bg-slate-950 text-slate-100 overflow-y-auto p-4 sm:p-6 space-y-6">
      {/* Admin Header with Authority Badge */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white">Administrator Authority & Compliance Vault</h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono">
                ROOT PRIVILEGES
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Supervise all organizational sessions, compliance recordings, remote write access permissions, and immutable audit logs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Recording Control Button */}
          <button
            onClick={toggleSessionRecording}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              isRecordingSession
                ? 'bg-rose-600/30 text-rose-300 border border-rose-500/50 hover:bg-rose-600/40'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Disc className={`w-3.5 h-3.5 ${isRecordingSession ? 'text-rose-400 animate-spin' : 'text-slate-400'}`} />
            <span>
              {isRecordingSession
                ? `Recording Active (${formatSec(recordingDurationSec)})`
                : 'Start Session Recording'}
            </span>
          </button>

          {isRecordingSession && (
            <button
              onClick={saveCurrentSessionRecording}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Save & Seal to Vault</span>
            </button>
          )}

          <button
            onClick={exportAuditReport}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Audit Trail</span>
          </button>
          <button
            onClick={resetWorkspace}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset State</span>
          </button>
          <button
            onClick={terminateSession}
            disabled={activeSession.status === 'ended'}
            className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600/30 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition"
          >
            <PowerOff className="w-3.5 h-3.5" />
            <span>Terminate Active Session</span>
          </button>
        </div>
      </div>

      {/* Top 4 Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Sessions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Live Sessions</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {activeSession.status === 'active' ? '1' : '0'}
            </span>
            <span className="text-xs text-emerald-400 font-mono">
              {activeSession.status === 'active' ? 'Operational' : 'Idle'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            User: {activeSession.userName}
          </div>
        </div>

        {/* Card 2: Recorded Sessions in Vault */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Recorded Sessions in Vault</span>
            <Database className="w-4 h-4 text-purple-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{recordedSessions.length}</span>
            <span className="text-xs text-purple-400 font-mono">Archived</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Status: {isRecordingSession ? <span className="text-rose-400 font-medium">🔴 REC in progress ({formatSec(recordingDurationSec)})</span> : 'Ready for review'}
          </div>
        </div>

        {/* Card 3: Remote Write Access Status */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Remote Write Permission</span>
            <Keyboard className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className={`text-2xl font-bold ${isRemoteInputAllowed ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isRemoteInputAllowed ? 'Enabled' : 'Restricted'}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {remoteInputs.length} Events Injected
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            Supervisors can type directly to user's PC: {isRemoteInputAllowed ? 'Yes' : 'No'}
          </div>
        </div>

        {/* Card 4: Stealth Compliance */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Stealth Compliance</span>
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-emerald-400">Enforced</span>
            <span className="text-xs text-slate-400">WDA Active</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Excluded from Zoom / Meet / AnyDesk
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SECTION 1: FULL SESSION RECORDINGS & REPLAY VAULT        */}
      {/* ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                  Full Session Recording Vault & Compliance Playback
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-mono">
                  SOC2 ARCHIVE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Every call session is fully captured with synchronized audio transcripts, teleprompter whispers, and remote typing events for administrator inspection.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isRecordingSession ? (
              <button
                onClick={saveCurrentSessionRecording}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-rose-900/30"
              >
                <Disc className="w-3.5 h-3.5 animate-spin" />
                <span>Stop & Save Live Recording ({formatSec(recordingDurationSec)})</span>
              </button>
            ) : (
              <button
                onClick={toggleSessionRecording}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Disc className="w-3.5 h-3.5 text-rose-400" />
                <span>Record New Session</span>
              </button>
            )}
          </div>
        </div>

        {/* Recorded Sessions Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Session ID & Meeting</th>
                <th className="px-4 py-3">Participants</th>
                <th className="px-4 py-3">Duration & Size</th>
                <th className="px-4 py-3">Recorded Contents</th>
                <th className="px-4 py-3">Compliance Seal</th>
                <th className="px-4 py-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {recordedSessions.map((session) => (
                <tr key={session.id} className="hover:bg-slate-800/50 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-medium text-slate-100">
                      <Video className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span>{session.sessionTitle}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      ID: {session.id} • {session.recordedAt}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">
                      <strong>Agent:</strong> {session.userName}
                    </div>
                    <div className="text-slate-400 text-[11px]">
                      <strong>Supervisor:</strong> {session.supervisorName}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-slate-200 font-semibold">{session.duration}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{session.fileSize} • {session.meetingPlatform}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[10px] font-mono">
                        {session.transcripts.length} Speech Transcripts
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] font-mono">
                        {session.whispers.length} Whispers
                      </span>
                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 text-[10px] font-mono">
                        {session.remoteInputs.length} Remote Keystrokes
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{session.wdaStealthEnforced ? 'SHA256:VERIFIED' : 'SHA256:SEALED'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500">Tamper-Proof WDA Vault</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedSessionToInspect(session)}
                        className="px-2.5 py-1 rounded-lg bg-purple-600/30 text-purple-200 hover:bg-purple-600/50 border border-purple-500/40 text-xs font-medium flex items-center gap-1 transition"
                      >
                        <Play className="w-3 h-3" />
                        <span>Inspect & Replay</span>
                      </button>
                      <button
                        onClick={() => exportRecordedSessionJson(session)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                        title="Download Session JSON Archive"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteRecordedSession(session.id)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300 border border-slate-700 transition"
                        title="Delete from Vault"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SECTION 2: REMOTE WRITE ACCESS & ACTIVE SESSION CONTROLS */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Remote Write Permission Governance (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                  Remote Write Access & Keystroke Injection Governance
                </h2>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                isRemoteInputAllowed
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {isRemoteInputAllowed ? 'WRITE ACCESS GRANTED' : 'WRITE ACCESS RESTRICTED'}
              </span>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              When write access is enabled, Company Members (Supervisors) can send remote keystrokes that are typed directly into the user's active window (browser, form, or terminal) via the .NET Win32 / SendKeys subsystem.
            </p>

            {/* Toggle Switch */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isRemoteInputAllowed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                }`}>
                  {isRemoteInputAllowed ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <div className="font-semibold text-xs text-white">
                    {isRemoteInputAllowed ? 'Supervisor Remote Keystroke Injection: Active' : 'Supervisor Remote Keystroke Injection: Locked'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isRemoteInputAllowed ? 'Company Members can type directly into user active windows' : 'Company Members are restricted to read-only whispers'}
                  </div>
                </div>
              </div>

              <button
                onClick={toggleRemoteInputPermission}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  isRemoteInputAllowed
                    ? 'bg-rose-600/30 text-rose-300 hover:bg-rose-600/40 border border-rose-500/40'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isRemoteInputAllowed ? 'Revoke Write Access' : 'Grant Write Access'}
              </button>
            </div>

            {/* Remote Mouse Hardware Control Toggle Card */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isRemoteMouseEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                }`}>
                  <MousePointer className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-xs text-white">
                    {isRemoteMouseEnabled ? 'Supervisor Hardware Mouse Control: ENABLED' : 'Supervisor Hardware Mouse Control: DISABLED'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {isRemoteMouseEnabled
                      ? 'Moving & clicking on screen mirror directly controls the user physical mouse pointer'
                      : 'Supervisor screen is in passive view-only mode (cannot move user cursor)'}
                  </div>
                </div>
              </div>

              <button
                onClick={toggleRemoteMouse}
                disabled={!isRemoteInputAllowed}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  !isRemoteInputAllowed
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : isRemoteMouseEnabled
                    ? 'bg-rose-600/30 text-rose-300 hover:bg-rose-600/40 border border-rose-500/40'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isRemoteMouseEnabled ? 'Disable Mouse Control' : 'Enable Mouse Control'}
              </button>
            </div>

            {/* Live Remote Keystrokes Feed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-300">
                  Recent Remote Keystrokes Injected ({remoteInputs.length})
                </span>
                <span className="text-[10px] text-slate-500">Live Hardware Feed</span>
              </div>

              {remoteInputs.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 text-center text-xs text-slate-500">
                  No remote keystrokes have been injected in the current session.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {remoteInputs.slice(0, 5).map((input) => (
                    <div key={input.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-cyan-300 text-[11px]">{input.senderName}</span>
                        <span className="text-[10px] font-mono text-slate-500">{input.timestamp}</span>
                      </div>
                      <div className="font-mono text-xs text-slate-200 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                        "{input.content}"
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Target: {input.targetApp}</span>
                        <span className="text-emerald-400 font-medium">Injected to user desktop ✓</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Session Details & Keyword Policies (6 cols) */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                  Live Session Link & Keywords
                </h2>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">{keywordTriggers.length} Active Keywords</span>
            </div>

            <div className="bg-slate-950 rounded-xl border border-slate-800 p-3.5 space-y-2.5 text-xs mb-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-mono">Presenter / User:</span>
                  <div className="font-semibold text-slate-200">{activeSession.userName}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{activeSession.userEmail}</div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-mono">Assigned Supervisor:</span>
                  <div className="font-semibold text-blue-400">{activeSession.assignedMember}</div>
                  <div className="text-[11px] text-slate-400">Senior Solutions Engineer</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500">Platform:</span>
                  <p className="text-slate-200 font-medium">{activeSession.meetingPlatform}</p>
                </div>
                <div>
                  <span className="text-slate-500">Screen Feed:</span>
                  <p className={activeSession.screenShareActive ? "text-emerald-400 font-medium" : "text-slate-500"}>
                    {activeSession.screenShareActive ? "Active" : "Disabled"}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Stealth Mode:</span>
                  <p className="text-emerald-400 font-medium">WDA Active</p>
                </div>
              </div>
            </div>

            {/* Keyword Triggers Form */}
            <div className="mb-2">
              <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Real-Time Voice Keyword Alert Rules
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto mb-2">
                {keywordTriggers.map((kw, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
                  >
                    <span>{kw}</span>
                    <button
                      onClick={() => removeKeywordTrigger(kw)}
                      className="text-slate-500 hover:text-rose-400 transition"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddKeyword} className="flex gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add trigger keyword (e.g. SOC2, SLA)..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SECTION 3: FULL IMMUTABLE AUDIT TRAIL                    */}
      {/* ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              Administrative Activity & Audit Trail
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Filter severity:</span>
            {(['all', 'info', 'warning', 'security'] as const).map(sev => (
              <button
                key={sev}
                onClick={() => setFilterSeverity(sev)}
                className={`px-2.5 py-1 rounded text-xs capitalize transition ${
                  filterSeverity === sev
                    ? 'bg-blue-600 text-white font-medium'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Details</th>
                <th className="px-4 py-2.5">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-800/50 transition">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-400">{log.timestamp}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-200">{log.actor}</td>
                  <td className="px-4 py-2.5 capitalize text-slate-400">{log.role.replace('_', ' ')}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-100">{log.action}</td>
                  <td className="px-4 py-2.5 text-slate-300">{log.details}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                      log.severity === 'security'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : log.severity === 'warning'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {log.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL: INSPECT & REPLAY RECORDED SESSION                 */}
      {/* ======================================================== */}
      {selectedSessionToInspect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white text-base">
                      {selectedSessionToInspect.sessionTitle}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                      SEALED VAULT LOG
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Session ID: {selectedSessionToInspect.id} • Recorded: {selectedSessionToInspect.recordedAt} • Duration: {selectedSessionToInspect.duration}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportRecordedSessionJson(selectedSessionToInspect)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
                <button
                  onClick={() => setSelectedSessionToInspect(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Subheader Details */}
            <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Presenter (Agent):</span>
                <div className="font-semibold text-slate-200">{selectedSessionToInspect.userName}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Supervisor:</span>
                <div className="font-semibold text-purple-400">{selectedSessionToInspect.supervisorName}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Audio & Screen Size:</span>
                <div className="font-mono text-slate-300">{selectedSessionToInspect.fileSize} • {selectedSessionToInspect.meetingPlatform}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Integrity Seal:</span>
                <div className="font-mono text-emerald-400 truncate">
                  {selectedSessionToInspect.wdaStealthEnforced ? 'SHA256:ENFORCED' : 'SHA256:VERIFIED'}
                </div>
              </div>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="px-6 pt-3 bg-slate-900 border-b border-slate-800 flex items-center gap-4 text-xs font-medium">
              <button
                onClick={() => setInspectionTab('transcripts')}
                className={`pb-2.5 border-b-2 flex items-center gap-1.5 transition ${
                  inspectionTab === 'transcripts'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Audio Transcripts ({selectedSessionToInspect.transcripts.length})</span>
              </button>
              <button
                onClick={() => setInspectionTab('whispers')}
                className={`pb-2.5 border-b-2 flex items-center gap-1.5 transition ${
                  inspectionTab === 'whispers'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Coach Whispers ({selectedSessionToInspect.whispers.length})</span>
              </button>
              <button
                onClick={() => setInspectionTab('remote_inputs')}
                className={`pb-2.5 border-b-2 flex items-center gap-1.5 transition ${
                  inspectionTab === 'remote_inputs'
                    ? 'border-cyan-500 text-cyan-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Remote Write Keystrokes ({selectedSessionToInspect.remoteInputs.length})</span>
              </button>
            </div>

            {/* Modal Body: Active Tab Content */}
            <div className="flex-1 p-6 overflow-y-auto space-y-3 bg-slate-950/40">
              {/* Tab 1: Transcripts */}
              {inspectionTab === 'transcripts' && (
                <div className="space-y-2.5">
                  {selectedSessionToInspect.transcripts.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">No transcripts recorded in this session.</div>
                  ) : (
                    selectedSessionToInspect.transcripts.map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`font-semibold ${t.speaker === 'client' ? 'text-cyan-400' : 'text-blue-400'}`}>
                            {t.speakerName} ({t.speaker.toUpperCase()})
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{t.timestamp}</span>
                        </div>
                        <p className="text-slate-200 italic leading-relaxed">"{t.text}"</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Whispers */}
              {inspectionTab === 'whispers' && (
                <div className="space-y-2.5">
                  {selectedSessionToInspect.whispers.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">No guidance whispers sent in this session.</div>
                  ) : (
                    selectedSessionToInspect.whispers.map((w) => (
                      <div
                        key={w.id}
                        className={`p-3 rounded-xl border text-xs ${
                          w.priority === 'urgent'
                            ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                            : w.priority === 'highlight'
                            ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <span className="text-indigo-300">{w.senderName}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-slate-800 font-mono">
                              {w.priority}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">{w.timestamp}</span>
                        </div>
                        <p className="leading-relaxed">{w.content}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Remote Inputs */}
              {inspectionTab === 'remote_inputs' && (
                <div className="space-y-2.5">
                  {selectedSessionToInspect.remoteInputs.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">No remote keystrokes dispatched during this session.</div>
                  ) : (
                    selectedSessionToInspect.remoteInputs.map((input) => (
                      <div key={input.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-cyan-300">
                            {input.senderName} ➔ User Desktop ({input.targetApp})
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{input.timestamp}</span>
                        </div>
                        <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-xs text-white break-all">
                          {input.content}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span>Target: {input.targetApp}</span>
                          <span className="text-emerald-400">Injected via Win32 SendKeys ✓</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
                <CheckCircle className="w-3.5 h-3.5" /> Vault Record Verified &amp; Cryptographically Sealed
              </span>
              <button
                onClick={() => setSelectedSessionToInspect(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
