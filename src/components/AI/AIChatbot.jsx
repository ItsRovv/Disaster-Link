import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { chatWithAssistant } from '../../lib/ai';

const WELCOME = {
  role: 'assistant',
  content:
    "Hi! I'm DisasterLink AI — your emergency assistant for Sorsogon Province. I can answer questions about active incidents, provide safety tips, or guide you to emergency resources. How can I help?",
};

function TypingIndicator() {
  return (
    <div className="flex justify-start items-end gap-2">
      <div className="w-6 h-6 bg-gov-50 border border-gov-100 rounded flex items-center justify-center flex-shrink-0">
        <Bot className="w-3 h-3 text-gov-700" />
      </div>
      <div className="bg-slate-100 px-3 py-2.5 rounded-md">
        <span className="flex gap-1 items-center h-3">
          {[0, 150, 300].map(d => (
            <span
              key={d}
              className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"
              style={{ animationDelay: `${d}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-6 h-6 bg-gov-50 border border-gov-100 rounded flex items-center justify-center flex-shrink-0 mb-0.5">
          <Bot className="w-3 h-3 text-gov-700" />
        </div>
      )}
      <div
        className={`max-w-[82%] px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-gov-800 text-white rounded-md rounded-br-sm'
            : msg.isError
            ? 'bg-red-50 text-red-700 border border-red-200 rounded-md rounded-bl-sm'
            : 'bg-slate-100 text-slate-700 rounded-md rounded-bl-sm'
        }`}
      >
        {msg.content}
      </div>
    </div>
  );
}

export default function AIChatbot() {
  const { state } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = [...messages, userMsg];
      const reply = await chatWithAssistant(history, {
        reports: state.reports.filter(r => r.status === 'verified'),
        announcements: state.announcements,
      });
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: err.message.includes('not configured')
            ? '⚠️ AI features require an OpenAI API key. Copy .env.example to .env and add your key (VITE_OPENAI_API_KEY), then restart the dev server.'
            : `Sorry, something went wrong: ${err.message}`,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const SUGGESTIONS = [
    'What should I do during a flood?',
    'Where are the evacuation centers?',
    'Is my area affected?',
  ];

  return (
    <>
      {/* Chat Panel */}
      {open && (
        <div
          className="fixed bottom-24 right-4 sm:right-6 z-50 w-[340px] sm:w-[380px] flex flex-col rounded-lg shadow-panel border border-slate-200 bg-white overflow-hidden slide-up"
          style={{ maxHeight: '520px' }}
        >
          {/* Header */}
          <div className="relative flex items-center justify-between px-4 py-3 bg-gov-900 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-white/10 rounded flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-gold-300" />
              </div>
              <div>
                <p className="text-white font-semibold text-[13px] leading-tight">DisasterLink AI</p>
                <p className="text-gov-200 text-[10px] uppercase tracking-wide">Sorsogon Emergency Assistant</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1 rounded text-gov-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-gold-400" />
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
            {messages.map((msg, i) => <Message key={i} msg={msg} />)}
            {loading && <TypingIndicator />}

            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => { setInput(s); inputRef.current?.focus(); }}
                    className="text-[11px] bg-white hover:bg-gov-50 text-gov-800 border border-slate-300 hover:border-gov-300 px-2.5 py-1 rounded-full transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="flex items-end gap-2 px-3 py-2.5 border-t border-slate-200 bg-slate-50 flex-shrink-0">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Ask about safety, active incidents…"
              rows={1}
              disabled={loading}
              className="flex-1 text-[13px] bg-white border border-slate-300 rounded px-2.5 py-2 focus:outline-none focus:border-gov-600 focus:ring-2 focus:ring-gov-600/15 resize-none disabled:opacity-50"
              style={{ maxHeight: '80px' }}
            />
            <button
              onClick={send}
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex-shrink-0 w-9 h-9 bg-gov-800 hover:bg-gov-700 disabled:opacity-40 text-white rounded flex items-center justify-center transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Toggle */}
      <button
        onClick={() => setOpen(v => !v)}
        title="DisasterLink AI Assistant"
        className={`fixed bottom-5 right-4 sm:right-6 z-50 w-12 h-12 rounded-lg shadow-panel flex items-center justify-center transition-colors ${
          open
            ? 'bg-slate-700 hover:bg-slate-800'
            : 'bg-gov-800 hover:bg-gov-700'
        }`}
      >
        {open ? <X className="w-5 h-5 text-white" /> : <Sparkles className="w-5 h-5 text-gold-300" />}
      </button>
    </>
  );
}
