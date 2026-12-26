import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Mic, MicOff, Plus, Send, Square, Trash2, Volume2 } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { addTutorMessage, loadTutorMessages } from '../../data/firestoreService';
import { safeId } from '../../lib/firebase';
import { MOTION_TOKENS } from '../motion/MotionSystem';
import type { StudyMaterial, TutorConversation, TutorLanguage, TutorMessage } from '../../types';
import { useToast } from '../ToastProvider';

/**
 * Safe React inline parser for **bold** and `code` spans (zero dangerouslySetInnerHTML).
 */
function renderInlineFormatted(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#17172A] dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#EBF3FF] dark:bg-[#1E2544] text-[#4E44C8] dark:text-[#B8B0FF] font-mono text-[0.88em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

const TUTOR_MODES = [
  'Explain Simply',
  'Deep Concept Explanation',
  'Step-by-Step Teaching',
  'Practice With Me',
  'Exam Revision',
  'Doubt Solver',
];

interface Props {
  uid: string | null;
  isPreview: boolean;
  conversations: TutorConversation[];
  materials: StudyMaterial[];
  onSaveConversation: (conv: TutorConversation, isCreate: boolean) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  initialPrompt?: string;
}

export function TutorView({
  uid,
  isPreview,
  conversations,
  materials,
  onSaveConversation,
  onDeleteConversation,
  initialPrompt = '',
}: Props) {
  const { notify } = useToast();
  const [activeConvId, setActiveConvId] = useState<string | null>(conversations[0]?.id ?? null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState(initialPrompt);
  const [mode, setMode] = useState('Explain Simply');
  const [language, setLanguage] = useState<TutorLanguage>('en');
  const [subject, setSubject] = useState('Mathematics');
  const [materialId, setMaterialId] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [searchConv, setSearchConv] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (isPreview) {
      setMessages([
        {
          id: 'pm1',
          ownerUid: 'preview',
          role: 'user',
          content: 'Explain when to choose u in Integration by Parts.',
        },
        {
          id: 'pm2',
          ownerUid: 'preview',
          role: 'assistant',
          content:
            'Use the **LIATE** priority order to pick `u` (the part you differentiate):\n\n1. Logarithmic (`ln x`)\n2. Inverse trigonometric (`arctan x`)\n3. Algebraic (`x²`, `x`)\n4. Trigonometric (`sin x`, `cos x`)\n5. Exponential (`eˣ`)\n\nCheck-for-understanding: In `∫ x · ln(x) dx`, which factor should be `u`?',
          citations: ['Calculus II — Integration Techniques'],
        },
      ]);
      return;
    }
    if (!uid || !activeConvId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMsgs(true);
    loadTutorMessages(uid, activeConvId)
      .then((rows) => {
        if (!cancelled) setMessages(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingMsgs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid, activeConvId, isPreview]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setInput('');
  };

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    if (isPreview || !uid) {
      notify('Sign in with Google to chat live with the Gemini AI Personal Tutor.', 'info');
      return;
    }

    setSending(true);
    setInput('');
    try {
      let convId = activeConvId;
      const attached = materials.find((m) => m.id === materialId);
      if (!convId) {
        convId = safeId('conv');
        await onSaveConversation(
          {
            id: convId,
            ownerUid: uid,
            title: text.slice(0, 64),
            subject,
            mode,
            language,
            materialId: attached?.id || '',
            messageCount: 0,
          },
          true,
        );
        setActiveConvId(convId);
      }

      const localUser: TutorMessage = {
        id: safeId('u'),
        ownerUid: uid,
        role: 'user',
        content: text,
        mode,
      };
      setMessages((prev) => [...prev, localUser]);
      await addTutorMessage(uid, convId, 'user', text, mode);

      const historyPayload = messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
      const aiRes = await callAiEndpoint<{ reply: string; citations: string[] }>('/api/ai/tutor', {
        message: text,
        history: historyPayload,
        mode,
        language,
        subject,
        materialContext: attached
          ? { title: attached.title, text: attached.extractedText || attached.summary || '' }
          : null,
      });

      const msgId = await addTutorMessage(uid, convId, 'assistant', aiRes.reply, mode, aiRes.citations);
      setMessages((prev) => [
        ...prev,
        { id: msgId, ownerUid: uid, role: 'assistant', content: aiRes.reply, mode, citations: aiRes.citations },
      ]);
      await onSaveConversation(
        {
          id: convId,
          ownerUid: uid,
          title: conversations.find((c) => c.id === convId)?.title || text.slice(0, 64),
          subject,
          mode,
          language,
          materialId: attached?.id || '',
          messageCount: messages.length + 2,
        },
        false,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tutor request failed.';
      notify(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Speech recognition is not supported in this browser — use typed input instead.', 'info');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setListening(false);
      notify('Microphone permission denied or unavailable. Typed input remains ready.', 'info');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const toggleSpeak = (msg: TutorMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      notify('Text-to-speech is not supported in this browser.', 'info');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg.content.replace(/[*`#]/g, ''));
    utter.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    utter.onend = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const visibleConvs = conversations.filter((c) =>
    !searchConv.trim() || c.title.toLowerCase().includes(searchConv.trim().toLowerCase()),
  );

  return (
    <div className="grid lg:grid-cols-12 gap-5 h-[calc(100vh-9.5rem)] min-h-[540px]">
      {/* Conversation Sidebar */}
      <div className="lg:col-span-3 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 flex flex-col gap-3 min-h-0">
        <button
          type="button"
          onClick={handleNewConversation}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Conversation
        </button>
        <input
          type="search"
          value={searchConv}
          onChange={(e) => setSearchConv(e.target.value)}
          placeholder="Search threads..."
          className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-1.5 text-xs"
        />
        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
          {visibleConvs.length === 0 ? (
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] py-4 text-center">No saved conversations.</p>
          ) : (
            visibleConvs.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  activeConvId === c.id
                    ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF] font-semibold'
                    : 'hover:bg-[#F7F8FC] dark:hover:bg-[#1A2134]'
                }`}
                onClick={() => setActiveConvId(c.id)}
              >
                <span className="truncate flex-1">{c.title}</span>
                {!isPreview && (
                  <button
                    type="button"
                    aria-label={`Delete conversation ${c.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDeleteConversation(c.id);
                      if (activeConvId === c.id) setActiveConvId(null);
                    }}
                    className="opacity-60 hover:opacity-100 hover:text-[#E65B68]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Panel */}
      <div className="lg:col-span-9 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl flex flex-col min-h-0">
        {/* Controls Toolbar */}
        <div className="p-3 sm:p-4 border-b border-[#E8E9F1] dark:border-[#262D42] flex flex-wrap items-center gap-2">
          <select
            aria-label="Tutor mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs font-medium"
          >
            {TUTOR_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select
            aria-label="Tutor language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as TutorLanguage)}
            className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="bilingual">Bilingual (EN + HI)</option>
          </select>
          <input
            type="text"
            aria-label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-32 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs"
          />
          <select
            aria-label="Attach study material"
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value)}
            className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs max-w-[200px]"
          >
            <option value="">No material attached</option>
            {materials.filter((m) => m.status === 'analyzed').map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-0">
          {loadingMsgs ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#73758B]">
              <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="font-display font-bold text-base">Ask anything about your studies</p>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] max-w-md mx-auto">
                Switch pedagogy modes, attach an uploaded PDF for grounded citations, use voice input, or request Hindi explanations.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {[
                  'Explain Integration by Parts step by step',
                  'Compare FCFS and Round Robin scheduling',
                  'Explain Newton’s Second Law in Hindi',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] text-xs hover:border-[#6257E8]/50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: MOTION_TOKENS.ease }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#6257E8] text-white shadow-[0_8px_22px_-12px_rgba(98,87,232,0.6)]'
                      : 'bg-[#F7F8FC] dark:bg-[#0D1026] border border-[#E8E9F1] dark:border-[#262D42] text-[#17172A] dark:text-[#F1F3FA]'
                  }`}
                >
                  {msg.role === 'assistant' ? renderInlineFormatted(msg.content) : msg.content}
                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-[#E8E9F1] dark:border-[#262D42] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#73758B] dark:text-[#9BA0B8]">
                      <span>
                        {(msg.citations?.length || 0) > 0
                          ? `Source: ${msg.citations!.join(', ')}`
                          : 'General curriculum explanation'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        className="inline-flex items-center gap-1 hover:text-[#6257E8] dark:hover:text-[#A792FF]"
                      >
                        {speakingId === msg.id ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                        {speakingId === msg.id ? 'Stop' : 'Listen'}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div
                aria-label="AI tutor is thinking"
                className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 bg-[#F7F8FC] dark:bg-[#0D1026] border border-[#E8E9F1] dark:border-[#262D42]"
              >
                <span className="typing-dot w-2 h-2 rounded-full bg-[#6257E8]" />
                <span className="typing-dot w-2 h-2 rounded-full bg-[#9278FF]" />
                <span className="typing-dot w-2 h-2 rounded-full bg-[#22BED1]" />
                <span className="ml-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">Thinking</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-[#E8E9F1] dark:border-[#262D42] flex items-center gap-2">
          <button
            type="button"
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            onClick={toggleVoiceInput}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 transition-colors ${
              listening
                ? 'bg-[#E65B68] border-[#E65B68] text-white'
                : 'border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] text-[#55586E] dark:text-[#9BA0B8] hover:border-[#6257E8]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          {listening && (
            <div aria-label="Listening to voice input" className="hidden sm:flex items-end gap-0.5 h-5 px-1.5 shrink-0">
              <span className="voice-bar w-1 h-4 rounded-full bg-[#E65B68]" />
              <span className="voice-bar w-1 h-4 rounded-full bg-[#6257E8]" />
              <span className="voice-bar w-1 h-4 rounded-full bg-[#22BED1]" />
              <span className="voice-bar w-1 h-4 rounded-full bg-[#9278FF]" />
            </div>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Listening... speak your question' : 'Ask a question, request an example, or speak...'}
            className="flex-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-50 text-white text-xs font-semibold shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
