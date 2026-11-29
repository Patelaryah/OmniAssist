import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  Zap,
  AlertCircle,
  SlidersHorizontal,
  Copy,
  Check,
  ArrowUpRight
} from 'lucide-react';
import { ActiveSession, TranscriptSnippet } from '../types';
import { useAuth } from '../context/AuthContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  model?: string;
}

interface ChatbotPersona {
  id: string;
  label: string;
  systemInstruction: string;
}

const PERSONAS: ChatbotPersona[] = [
  {
    id: 'sales_coach',
    label: 'Sales Coach',
    systemInstruction:
      'You are an Enterprise Sales Coach assisting a supervisor during a live client call. Provide concise, persuasive talking points, objection-handling replies, and short teleprompter-ready hints (under 2 sentences when drafting HUD prompts).'
  },
  {
    id: 'security_advisor',
    label: 'Security & Compliance',
    systemInstruction:
      'You are a Cloud Security & Compliance Advisor specializing in SOC2 Type II, HIPAA, GDPR, EU data residency, and BYOK KMS encryption. Give accurate, crisp technical answers suitable for a CTO/CISO audience.'
  },
  {
    id: 'solutions_architect',
    label: 'Solutions Architect',
    systemInstruction:
      'You are a Senior Solutions Architect advising on multi-region active-active failover, SAML SSO, API integrations, and SLA guarantees. Keep explanations structured, practical, and concise.'
  }
];

interface GeminiChatbotPanelProps {
  activeSession: ActiveSession;
  transcripts: TranscriptSnippet[];
  onSendToHud: (text: string) => void;
}

export const GeminiChatbotPanel: React.FC<GeminiChatbotPanelProps> = ({
  activeSession,
  transcripts,
  onSendToHud
}) => {
  const { authToken } = useAuth();
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(PERSONAS[0].id);
  const [customSystemInstruction, setCustomSystemInstruction] = useState<string>(
    PERSONAS[0].systemInstruction
  );
  const [showSystemConfig, setShowSystemConfig] = useState(false);
  const [speedMode, setSpeedMode] = useState<'standard' | 'fast'>('standard');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_msg',
      role: 'model',
      text: `Connected to Gemini Co-Pilot for "${activeSession.meetingTitle}". Ask me to draft talking points, answer client questions, or summarize the live transcript.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: 'gemini-4-hydrogen'
    }
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handlePersonaChange = (personaId: string) => {
    setSelectedPersonaId(personaId);
    const found = PERSONAS.find((p) => p.id === personaId);
    if (found) {
      setCustomSystemInstruction(found.systemInstruction);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'model',
        text: 'Conversation history cleared. Ready for your next prompt.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setErrorMsg(null);
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      // Exclude synthetic welcome message from model history
      const apiMessages = nextHistory
        .filter((m) => !m.id.startsWith('welcome'))
        .map((m) => ({ role: m.role, text: m.text }));

      const recentTranscriptText = transcripts
        .slice(-5)
        .map((t) => `[${t.timestamp}] ${t.speakerName}: ${t.text}`)
        .join('\n');

      const sessionContext = `Meeting: ${activeSession.meetingTitle} (${activeSession.meetingPlatform})\nPresenter: ${activeSession.userName}\nRecent Transcript:\n${recentTranscriptText}`;

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: apiMessages,
          systemInstruction: customSystemInstruction,
          speedMode,
          sessionContext
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      const modelMsg: ChatMessage = {
        id: `m_${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: data.model
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini chat service.';
      setErrorMsg(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-900/40">
      {/* Chatbot Controls Bar: Role Persona + Model Speed + Config */}
      <div className="px-3 py-2 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mr-1">
            Role:
          </span>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePersonaChange(p.id)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                selectedPersonaId === p.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeedMode((prev) => (prev === 'standard' ? 'fast' : 'standard'))}
            className={`px-2 py-0.5 rounded-md text-[10px] font-mono border flex items-center gap-1 transition ${
              speedMode === 'fast'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
            }`}
            title="Switch between gemini-4-hydrogen (Standard) and gemini-3.1-flash-lite (Fast)"
          >
            <Zap className="w-3 h-3" />
            <span>{speedMode === 'fast' ? 'Fast Lite' : 'Hydrogen'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSystemConfig((prev) => !prev)}
            className={`p-1 rounded-md border text-xs transition ${
              showSystemConfig
                ? 'bg-slate-800 border-indigo-500/50 text-indigo-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="View or customize system instruction"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClearChat}
            className="p-1 rounded-md bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-300 transition"
            title="Clear chat history"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible System Instruction Editor */}
      {showSystemConfig && (
        <div className="p-2.5 bg-slate-950 border-b border-slate-800 space-y-1.5 shrink-0">
          <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase tracking-wider font-mono">
            <span>System Instruction (Chatbot Role Behavior)</span>
            <span className="text-indigo-400">
              Model: {speedMode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen'}
            </span>
          </div>
          <textarea
            rows={2}
            value={customSystemInstruction}
            onChange={(e) => setCustomSystemInstruction(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>
      )}

      {/* Quick Starter Suggestions */}
      <div className="px-3 py-1.5 bg-slate-950/40 border-b border-slate-800/70 flex flex-wrap gap-1.5 shrink-0">
        {[
          'Draft a quick HUD reply for the latest client question',
          'Summarize key risks from the meeting transcript',
          'Suggest 3 follow-up discovery questions'
        ].map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={isSending}
            onClick={() => sendPrompt(suggestion)}
            className="text-[10px] px-2 py-0.5 rounded bg-slate-800/80 hover:bg-indigo-600/30 border border-slate-700/80 text-slate-300 transition flex items-center gap-1 disabled:opacity-50"
          >
            <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
            <span>{suggestion}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Multi-Turn Message Thread */}
      <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3 py-2 text-xs border shadow-sm ${
                  isUser
                    ? 'bg-indigo-600/25 border-indigo-500/40 text-indigo-100'
                    : 'bg-slate-900 border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span
                    className={`text-[10px] font-semibold flex items-center gap-1 ${
                      isUser ? 'text-indigo-300' : 'text-cyan-400'
                    }`}
                  >
                    {!isUser && <Bot className="w-3 h-3" />}
                    <span>{isUser ? 'You (Supervisor)' : 'Gemini Co-Pilot'}</span>
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">
                    {msg.timestamp}
                  </span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed select-text">
                  {msg.text}
                </p>

                {!isUser && !msg.id.startsWith('welcome') && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendToHud(msg.text)}
                      className="px-2 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-500/40 text-[10px] font-medium flex items-center gap-1 transition"
                      title="Beam this AI suggestion directly to the presenter HUD"
                    >
                      <ArrowUpRight className="w-2.5 h-2.5" />
                      <span>Beam to HUD</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="rounded-xl px-3 py-2 text-xs bg-slate-900 border border-slate-800 text-cyan-300 flex items-center gap-2">
              <Bot className="w-3.5 h-3.5 animate-pulse" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Chat Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 bg-slate-950/90 border-t border-slate-800 flex gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini Co-Pilot for coaching or answers..."
          disabled={isSending}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
};
