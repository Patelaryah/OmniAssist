import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  getAccessToken
} from '../services/googleDriveAuth';
import {
  listDriveFiles,
  saveTranscriptToDrive,
  deleteDriveFile,
  GoogleDriveFile
} from '../services/googleDriveApi';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  Folder,
  FileText,
  Upload,
  Search,
  ExternalLink,
  Trash2,
  RefreshCw,
  X,
  Check,
  AlertTriangle,
  Lock,
  Share2,
  Sparkles,
  LogOut
} from 'lucide-react';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({ isOpen, onClose }) => {
  const { transcripts, activeSession, sendWhisper, logAdminAction } = useWorkspace();
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);
  const [files, setFiles] = useState<GoogleDriveFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Destructive / Mutation confirmation modal state
  const [confirmationState, setConfirmationState] = useState<{
    isOpen: boolean;
    type: 'upload' | 'delete';
    title: string;
    description: string;
    actionPayload?: string;
  }>({
    isOpen: false,
    type: 'upload',
    title: '',
    description: ''
  });

  // Track auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
        fetchFiles(token);
      },
      () => {
        setCurrentUser(null);
        setAccessToken(null);
        setFiles([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setIsLoadingAuth(true);
    setStatusMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setCurrentUser(result.user);
        setAccessToken(result.accessToken);
        fetchFiles(result.accessToken);
      }
    } catch (err: any) {
      setStatusMessage(`Sign-in failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setCurrentUser(null);
    setAccessToken(null);
    setFiles([]);
  };

  const fetchFiles = async (token?: string) => {
    const tokenToUse = token || accessToken;
    if (!tokenToUse) return;

    setIsLoadingFiles(true);
    setStatusMessage(null);
    try {
      const driveFiles = await listDriveFiles(tokenToUse, searchQuery);
      setFiles(driveFiles);
    } catch (err: any) {
      setStatusMessage(`Error loading Drive files: ${err.message}`);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  // 1. Request upload of session transcript (triggers confirmation dialog)
  const promptUploadTranscript = () => {
    const defaultFileName = `OmniAssist-Session-${activeSession.id}-${new Date().toISOString().split('T')[0]}.txt`;
    setConfirmationState({
      isOpen: true,
      type: 'upload',
      title: 'Confirm Save to Google Drive',
      description: `You are about to upload a new file named "${defaultFileName}" to your Google Drive containing ${transcripts.length} meeting transcripts and session metadata.`,
      actionPayload: defaultFileName
    });
  };

  // 2. Request delete file (triggers confirmation dialog)
  const promptDeleteFile = (file: GoogleDriveFile) => {
    setConfirmationState({
      isOpen: true,
      type: 'delete',
      title: 'Confirm Delete File from Google Drive',
      description: `Are you sure you want to permanently delete "${file.name}" from your Google Drive? This action cannot be undone.`,
      actionPayload: file.id
    });
  };

  // Execute confirmed operation
  const handleExecuteConfirmedAction = async () => {
    if (!accessToken) return;

    const { type, actionPayload } = confirmationState;
    setConfirmationState(prev => ({ ...prev, isOpen: false }));

    if (type === 'upload') {
      const fileName = actionPayload || 'OmniAssist-Session-Log.txt';
      const fileContent = `=====================================================
OMNIASSIST MEETING TRANSCRIPT & COACHING RECORD
=====================================================
Session ID: ${activeSession.id}
User / Presenter: ${activeSession.userName}
Meeting Platform: ${activeSession.meetingPlatform}
Meeting Title: ${activeSession.meetingTitle}
Date & Time: ${new Date().toLocaleString()}
Supervisor / Coach: ${activeSession.assignedMember}
Transcripts Captured: ${transcripts.length}

-----------------------------------------------------
TRANSCRIPT DIALOGUE
-----------------------------------------------------
${transcripts.map(t => `[${t.timestamp}] ${t.speakerName} (${t.speaker.toUpperCase()}):
"${t.text}"`).join('\n\n')}

=====================================================
End of Document
`;
      try {
        setIsLoadingFiles(true);
        const uploaded = await saveTranscriptToDrive(accessToken, fileName, fileContent);
        setStatusMessage(`Successfully saved "${uploaded.name}" to Google Drive!`);
        logAdminAction('Saved to Google Drive', `Uploaded session log ${uploaded.name}`, 'info');
        fetchFiles(accessToken);
      } catch (err: any) {
        setStatusMessage(`Upload failed: ${err.message}`);
      } finally {
        setIsLoadingFiles(false);
      }
    } else if (type === 'delete' && actionPayload) {
      try {
        setIsLoadingFiles(true);
        await deleteDriveFile(accessToken, actionPayload);
        setStatusMessage('File deleted from Google Drive.');
        logAdminAction('Deleted Drive File', `Deleted file ${actionPayload}`, 'warning');
        fetchFiles(accessToken);
      } catch (err: any) {
        setStatusMessage(`Deletion failed: ${err.message}`);
      } finally {
        setIsLoadingFiles(false);
      }
    }
  };

  // Beam file link as whisper to user prompter HUD
  const handleBeamFileToHud = (file: GoogleDriveFile) => {
    if (!file.webViewLink) return;
    sendWhisper(`Refer to collateral document: "${file.name}" [Link: ${file.webViewLink}]`, 'highlight');
    setStatusMessage(`Dispatched document link to agent prompter HUD.`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col shadow-2xl relative overflow-hidden text-slate-200">
        {/* Top Header */}
        <div className="bg-slate-950 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Google Drive Workspace Integration</h2>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded font-mono border border-blue-500/30">
                  Drive API v3
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Access meeting decks, collateral, and auto-export session transcripts with user consent
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status / Alert Bar */}
        {statusMessage && (
          <div className="bg-blue-950/60 border-b border-blue-800/80 px-4 py-2 text-xs text-blue-200 flex items-center justify-between">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage(null)} className="text-blue-400 hover:text-white">✕</button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 flex flex-col overflow-hidden p-5">
          {!currentUser || !accessToken ? (
            /* Sign in required screen */
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center shadow-inner">
                <Folder className="w-8 h-8 text-blue-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Connect Google Drive</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Sign in with your Google account to browse sales presentations, battlecards, and automatically save meeting speech transcripts to your Drive.
                </p>
              </div>

              {/* Official Google Sign-In Button */}
              <button
                onClick={handleSignIn}
                disabled={isLoadingAuth}
                className="flex items-center justify-center gap-3 px-6 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs transition shadow-lg active:scale-95 disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                <span>{isLoadingAuth ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 justify-center">
                <Lock className="w-3.5 h-3.5" />
                <span>Tokens are stored in-memory only and never persisted to local storage.</span>
              </div>
            </div>
          ) : (
            /* Signed in: Explorer & Actions */
            <div className="flex-1 flex flex-col overflow-hidden space-y-4">
              {/* Account & Quick Action Bar */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-slate-700" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-white">
                      {currentUser.displayName ? currentUser.displayName[0] : 'U'}
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-slate-200">{currentUser.displayName || 'Google User'}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{currentUser.email}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={promptUploadTranscript}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 shadow transition"
                    title="Export transcript log to Google Drive with confirmation"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Save Session to Drive</span>
                  </button>

                  <button
                    onClick={() => fetchFiles()}
                    disabled={isLoadingFiles}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title="Refresh files"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                  </button>

                  <button
                    onClick={handleSignOut}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300 transition flex items-center gap-1"
                    title="Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') fetchFiles(); }}
                    placeholder="Search Google Drive files (e.g. presentation, security)..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                <button
                  onClick={() => fetchFiles()}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium transition"
                >
                  Search
                </button>
              </div>

              {/* Files Table / List */}
              <div className="flex-1 rounded-xl border border-slate-800 overflow-y-auto bg-slate-950/60">
                {isLoadingFiles ? (
                  <div className="p-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center">
                    <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mb-2" />
                    <span>Loading your Google Drive files...</span>
                  </div>
                ) : files.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    No files found. Click "Save Session to Drive" above to create your first transcript document!
                  </div>
                ) : (
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800 sticky top-0">
                      <tr>
                        <th className="px-4 py-2.5">Name</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Modified</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {files.map((file) => (
                        <tr key={file.id} className="hover:bg-slate-800/40 transition">
                          <td className="px-4 py-2.5 font-medium text-slate-100 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                            <span className="truncate max-w-xs">{file.name}</span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px] truncate max-w-[120px]">
                            {file.mimeType.split('.').pop() || file.mimeType}
                          </td>
                          <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">
                            {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-4 py-2.5 text-right space-x-1">
                            {/* Beam link as whisper to user prompter HUD */}
                            {file.webViewLink && (
                              <button
                                onClick={() => handleBeamFileToHud(file)}
                                className="px-2 py-1 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 text-[11px] border border-blue-500/30 inline-flex items-center gap-1"
                                title="Beam document link directly into Agent prompter HUD"
                              >
                                <Sparkles className="w-3 h-3 text-amber-400" />
                                <span>Whisper Link</span>
                              </button>
                            )}

                            {/* Open in Drive */}
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white inline-block align-middle"
                                title="Open in Google Drive"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}

                            {/* Delete File (with confirmation dialog) */}
                            <button
                              onClick={() => promptDeleteFile(file)}
                              className="p-1.5 rounded hover:bg-rose-900/30 text-slate-500 hover:text-rose-400 inline-block align-middle transition"
                              title="Delete file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MANDATORY USER CONFIRMATION MODAL FOR DESTRUCTIVE / MUTATING ACTIONS */}
      {/* ==================================================================== */}
      {confirmationState.isOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                confirmationState.type === 'delete' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {confirmationState.type === 'delete' ? <AlertTriangle className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{confirmationState.title}</h3>
                <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">User Consent Required</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
              {confirmationState.description}
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmationState(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteConfirmedAction}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold transition shadow-lg ${
                  confirmationState.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'
                    : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                }`}
              >
                {confirmationState.type === 'delete' ? 'Confirm Deletion' : 'Confirm Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
