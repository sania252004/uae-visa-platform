import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Send,
  Sparkles,
  Mic,
  UserCheck,
  ShieldAlert,
  MessageCircle,
  Camera,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { generateGroundedReply } from '../utils/aiAssistant';

interface Bubble {
  id: string;
  sender: 'ai' | 'user' | 'system';
  text: string;
  sourceLabel?: string;
  needsHandover?: boolean;
  isVoice?: boolean;
}

const QUICK_PROMPTS = [
  'What documents are required?',
  'How long does processing take?',
  'What are the fees for 30-day & 60-day visas?',
  'Status of SFR-2026-1042',
  'How are my passport files kept safe?',
  'I need a refund / speak to a person',
];

export const AIAssistantDrawer: React.FC = () => {
  const {
    aiOpen,
    setAiOpen,
    kb,
    visaTypes,
    applications,
    currency,
    createConversationFromWeb,
    setPhotoGuideOpen,
  } = useStore();

  const [input, setInput] = useState('');
  const [handoverDone, setHandoverDone] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState<Bubble[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text:
        'Marhaba! I am the SafarUAE AI Assistant. I answer strictly from our approved knowledge base and live fee table — I never invent rules or promise visa approval. Ask me anything about documents, fees, timelines, or check a reference ID like SFR-2026-1042.',
      sourceLabel: 'Grounded AI Mode',
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiOpen]);

  const handleSend = (textOverride?: string, isVoice = false) => {
    const query = (textOverride ?? input).trim();
    if (!query) return;
    setInput('');

    const userMsg: Bubble = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query,
      isVoice,
    };

    const reply = generateGroundedReply(query, kb, visaTypes, applications, currency);
    const aiMsg: Bubble = {
      id: `a-${Date.now() + 1}`,
      sender: 'ai',
      text: reply.text,
      sourceLabel: reply.sourceLabel,
      needsHandover: reply.needsHandover,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
  };

  const handleHandover = () => {
    const lastUser = [...messages].reverse().find((m) => m.sender === 'user');
    const conv = createConversationFromWeb(
      'Website Visitor',
      lastUser?.text || 'Requested human visa specialist from AI Assistant.'
    );
    setHandoverDone(conv.id);
    setMessages((prev) => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: `Handed over to Human Shared Inbox (Ticket ${conv.id}). Our team can reply right inside Staff Portal → Shared Inbox!`,
      },
    ]);
  };

  const simulateVoiceNote = () => {
    setRecording(true);
    setTimeout(() => {
      setRecording(false);
      handleSend('What documents are required for a UAE tourist visa?', true);
    }, 1100);
  };

  return (
    <>
      {/* Floating launcher */}
      {!aiOpen && (
        <button
          onClick={() => setAiOpen(true)}
          className="no-print fixed bottom-5 end-5 z-40 flex items-center gap-2.5 rounded-full bg-navy-900 px-4 py-3 text-sm font-semibold text-white shadow-elevated ring-2 ring-gold-400/50 transition hover:scale-105 hover:bg-navy-800"
        >
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-gold-400" />
          </span>
          <Sparkles className="h-4 w-4 text-gold-400" />
          <span className="hidden sm:inline">AI Visa Assistant</span>
          <span className="sm:hidden">AI Help</span>
        </button>
      )}

      {/* Drawer */}
      {aiOpen && (
        <div className="no-print fixed bottom-4 end-4 z-50 flex h-[600px] max-h-[85vh] w-[calc(100vw-2rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-elevated">
          {/* Header */}
          <div className="flex items-center justify-between bg-navy-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500/20 text-gold-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">SafarUAE AI Assistant</p>
                <p className="flex items-center gap-1 text-[11px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Grounded in Approved KB • Human Escalation Ready
                </p>
              </div>
            </div>
            <button
              onClick={() => setAiOpen(false)}
              className="rounded-lg p-1.5 text-sand-200 hover:bg-navy-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Disclaimer bar */}
          <div className="flex items-center justify-between border-b border-sand-200 bg-gold-50 px-3.5 py-2 text-[11px] text-navy-800">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-gold-600" />
              Cannot approve or guarantee visas
            </span>
            <button
              onClick={() => setPhotoGuideOpen(true)}
              className="inline-flex items-center gap-1 font-semibold text-navy-900 underline decoration-gold-500"
            >
              <Camera className="h-3 w-3" /> Photo Tips
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-sand-50/70 p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'user' ? 'items-end' : m.sender === 'system' ? 'items-center' : 'items-start'
                }`}
              >
                {m.sender === 'system' ? (
                  <div className="flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{m.text}</span>
                  </div>
                ) : (
                  <div
                    className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                      m.sender === 'user'
                        ? 'rounded-ee-sm bg-navy-900 text-white'
                        : 'rounded-es-sm border border-sand-200 bg-white text-navy-900'
                    }`}
                  >
                    {m.isVoice && (
                      <div className="mb-1 inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">
                        <Mic className="h-2.5 w-2.5" /> Voice note transcribed
                      </div>
                    )}
                    <p>{m.text}</p>
                    {m.sourceLabel && (
                      <p className="mt-1.5 border-t border-sand-100 pt-1 text-[10px] font-semibold text-gold-600">
                        Source: {m.sourceLabel}
                      </p>
                    )}
                    {m.needsHandover && !handoverDone && (
                      <button
                        onClick={handleHandover}
                        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-800"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Talk to Human Agent (Shared Inbox)
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-sand-200 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => handleSend(p)}
                className="shrink-0 rounded-full border border-sand-200 bg-sand-50 px-2.5 py-1 text-[11px] font-medium text-navy-800 transition hover:border-gold-400 hover:bg-gold-50"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Composer */}
          <div className="flex items-center gap-2 border-t border-sand-200 bg-white p-3">
            <button
              onClick={simulateVoiceNote}
              disabled={recording}
              title="Simulate WhatsApp/Web Voice Note"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                recording
                  ? 'animate-pulse border-rose-400 bg-rose-50 text-rose-600'
                  : 'border-sand-200 bg-sand-50 text-navy-700 hover:border-gold-400'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={recording ? 'Listening & transcribing...' : 'Ask about visas, fees, or SFR-2026-...'}
              className="flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-xs text-navy-900 outline-none focus:border-gold-500 focus:bg-white"
            />
            <button
              onClick={() => handleSend()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950 transition hover:bg-gold-400"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 border-t border-sand-100 bg-sand-50 py-1.5 text-[10px] text-navy-700/70">
            <MessageCircle className="h-3 w-3 text-emerald-700" />
            <span>Same AI powers the official WhatsApp Business Shared Inbox</span>
          </div>
        </div>
      )}
    </>
  );
};
