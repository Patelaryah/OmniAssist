import React from 'react';
import {
  ShieldCheck,
  EyeOff,
  Cpu,
  Layers,
  Code,
  Terminal,
  Copy,
  Check,
  X
} from 'lucide-react';

interface ArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArchitectureModal: React.FC<ArchitectureModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const codeSnippet = `// Windows Native C++ / Rust / Electron Companion
// 1. Undetectable on Google Meet, Zoom, AnyDesk & OBS:
SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE);

// 2. Hide from Taskbar and Alt+Tab switcher:
LONG_PTR exStyle = GetWindowLongPtr(hwnd, GWL_EXSTYLE);
exStyle |= WS_EX_TOOLWINDOW;
exStyle &= ~WS_EX_APPWINDOW;
SetWindowLongPtr(hwnd, GWL_EXSTYLE, exStyle);

// 3. Audio Loopback (WASAPI) to capture Google Meet voice:
IMMDeviceEnumerator* pEnumerator = NULL;
// Capture endpoint buffer with AUDCLNT_STREAMFLAGS_LOOPBACK`;

  const copyCode = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto text-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              Stealth & Screen Share Exclusion Architecture
            </h2>
            <p className="text-xs text-slate-400">
              Technical specifications for undetectable HUD overlay and taskbar bypass
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          {/* Pillar 1 */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-1">
              <EyeOff className="w-4 h-4" />
              <span>1. Screen Share Invisibility (Google Meet / Zoom / AnyDesk)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              When a user shares their screen on Google Meet or AnyDesk, standard window capture APIs (BitBlt / Desktop Duplication) record all visible windows. OmniAssist utilizes the OS-level <code className="text-cyan-300 font-mono">WDA_EXCLUDEFROMCAPTURE</code> flag (Windows 10/11) and <code className="text-cyan-300 font-mono">NSWindowSharingNone</code> (macOS).
            </p>
            <p className="text-slate-400 mt-1">
              <strong>Result:</strong> To Google Meet and AnyDesk, the overlay window is completely transparent. What is underneath is recorded without any artifact.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="flex items-center gap-2 text-amber-400 font-semibold mb-1">
              <Layers className="w-4 h-4" />
              <span>2. Taskbar & Alt+Tab Invisibility</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Configuring the window as an extended ToolWindow (<code className="text-amber-300 font-mono">WS_EX_TOOLWINDOW</code>) prevents the OS shell from registering a taskbar button or listing the process in the Alt+Tab switcher.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
              <Cpu className="w-4 h-4" />
              <span>3. Meeting Voice Capture (WASAPI Loopback Relay)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Google Meet and Zoom audio is intercepted at the operating system's audio playback endpoint via <code className="text-emerald-300 font-mono">AUDCLNT_STREAMFLAGS_LOOPBACK</code>. The audio is transcribed locally/securely and streamed automatically into the Company Member's chat.
            </p>
          </div>

          {/* Code Reference */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 relative">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <Terminal className="w-3 h-3 text-slate-400" />
                <span>Native Companion Engine Implementation</span>
              </span>
              <button
                onClick={copyCode}
                className="flex items-center gap-1 text-slate-400 hover:text-white transition"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="text-slate-400 overflow-x-auto leading-relaxed">{codeSnippet}</pre>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-500/20 transition"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
