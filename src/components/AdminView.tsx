import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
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
  FileText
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
    transcripts
  } = useWorkspace();

  const [newKeyword, setNewKeyword] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'info' | 'warning' | 'security'>('all');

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
              <h1 className="text-lg font-bold text-white">Administrator Authority & Telemetry Center</h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono">
                ROOT PRIVILEGES
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Supervise all organizational sessions, compliance telemetry, active screen shares, and voice transcription channels.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Voice Audio Capture Stream</span>
            <Mic className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{transcripts.length}</span>
            <span className="text-xs text-cyan-400 font-mono">Transcripts</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Relay Latency: <strong className="text-slate-300">14ms</strong> • Audio: 128kbps Opus
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Guidance Whispers Dispatched</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{whispers.length}</span>
            <span className="text-xs text-indigo-400 font-mono">Beamed to HUD</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Delivery Rate: <strong className="text-slate-300">100%</strong> (0 drops)
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Security & Stealth Status</span>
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

      {/* Grid: Active Session Details & Keyword Policies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Session Management (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                Monitored Session Controls
              </h2>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
              activeSession.status === 'active'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}>
              STATUS: {activeSession.status.toUpperCase()}
            </span>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800/80 p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 text-[11px]">User Representative:</span>
                <p className="font-semibold text-slate-100 text-sm">{activeSession.userName}</p>
                <p className="text-[11px] text-slate-400 font-mono">{activeSession.userEmail}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[11px]">Assigned Company Member:</span>
                <p className="font-semibold text-blue-400 text-sm">{activeSession.assignedMember}</p>
                <p className="text-[11px] text-slate-400">Role: Senior Solutions Engineer</p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500">Platform:</span>
                <p className="text-slate-200 font-medium">{activeSession.meetingPlatform}</p>
              </div>
              <div>
                <span className="text-slate-500">Started At:</span>
                <p className="text-slate-200 font-medium">{activeSession.startedAt}</p>
              </div>
              <div>
                <span className="text-slate-500">Screen Broadcaster:</span>
                <p className={activeSession.screenShareActive ? "text-emerald-400 font-medium" : "text-slate-500"}>
                  {activeSession.screenShareActive ? "Active" : "Disabled"}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Target Meeting Call:</span>
              <span className="text-slate-200 font-medium italic">{activeSession.meetingTitle}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <button
              onClick={terminateSession}
              disabled={activeSession.status === 'ended'}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-medium transition"
            >
              Kill Stream Pipe
            </button>
            <button
              onClick={() => alert("Supervisor reassignment request dispatched.")}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700 transition"
            >
              Reassign Supervisor
            </button>
          </div>
        </div>

        {/* Real-time Keyword Triggers (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                  Voice Keyword Alert Rules
                </h2>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">{keywordTriggers.length} Active</span>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              When Google Meet or Zoom audio includes these keywords, the Company Member receives instant prompt suggestions.
            </p>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto mb-3">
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

      {/* Full Audit Activity Trail Table */}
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
    </div>
  );
};
