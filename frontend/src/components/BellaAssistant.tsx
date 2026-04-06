import { FormEvent, useMemo, useState } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { apiService } from '../services/apiService';

type ActiveTab = 'home' | 'operations' | 'analytics' | 'technical' | 'history';

type BellaMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  meta?: string;
};

const DEFAULT_PROMPTS = [
  'Dame un resumen',
  'Qué alertas hay',
  'Hay planes vencidos',
  'Qué muestra analytics',
];

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function BellaAssistant({ activeTab }: { activeTab: ActiveTab }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<BellaMessage[]>([
    {
      id: uid(),
      role: 'assistant',
      content: 'Soy Bella, la asistente operativa de Reporter. Ya estoy conectada al backend y puedo resumirte incidentes, alertas, planes, foco territorial y monitoreo técnico.',
      meta: 'Conectada al backend'
    }
  ]);

  const suggestions = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
    if (!lastAssistant) return DEFAULT_PROMPTS;
    return DEFAULT_PROMPTS;
  }, [messages]);

  const sendMessage = async (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message || isSending) return;

    const userMessage: BellaMessage = { id: uid(), role: 'user', content: message };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      // ✅ NUEVO: Enviar historial conversacional (últimos 10 mensajes)
      const conversationHistory = messages
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }));
      
      const response = await apiService.chatWithBella({
        message,
        context: { active_tab: activeTab },
        history: conversationHistory  // ✅ Memoria conversacional
      });

      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: 'assistant',
          content: response.answer,
          meta: `Alertas ${response.context.alerts_active} · Críticas ${response.context.incidents_critical} · Vencidos ${response.context.actions_overdue}`
        }
      ]);
    } catch (error) {
      const text = error instanceof Error ? error.message : 'No pude responder.';
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: 'assistant',
          content: `Fallé al consultar el backend de Bella. ${text}`,
          meta: 'Error de conexión'
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <section className="w-[360px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-700 bg-[#111927] shadow-2xl">
          <header className="flex items-start justify-between gap-3 border-b border-slate-700 px-4 py-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#00FF85]">
                <Bot className="h-4 w-4" /> Bella
              </div>
              <p className="mt-1 text-xs text-gray-400">Asistente operativa conectada al backend de Reporter.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-gray-300 transition hover:bg-slate-900/80"
              aria-label="Cerrar Bella"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="max-h-[420px] space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`rounded-2xl border px-3 py-3 text-sm ${message.role === 'assistant' ? 'border-slate-700 bg-slate-900/50 text-gray-200' : 'border-[#00FF85] bg-[#00FF85] text-[#0A0F1C]'}`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
                {message.meta && <div className={`mt-2 text-[11px] ${message.role === 'assistant' ? 'text-gray-400' : 'text-[#00331A]'}`}>{message.meta}</div>}
              </article>
            ))}
            {isSending && (
              <article className="rounded-2xl border border-slate-700 bg-slate-900/50 px-3 py-3 text-sm text-gray-300">
                Bella está consultando el backend…
              </article>
            )}
          </div>

          <div className="border-t border-slate-700 px-4 py-3">
            <div className="mb-3 flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  className="rounded-full border border-slate-700 bg-slate-900/50 px-3 py-1 text-xs text-gray-300 transition hover:bg-slate-900/80"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Pregúntale algo a Bella…"
                className="flex-1 rounded-xl border border-slate-700 bg-[#0A0F1C] px-3 py-3 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="brand-primary-button rounded-xl px-4 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="brand-primary-button flex items-center gap-2 rounded-full px-5 py-4 font-bold shadow-xl"
      >
        <MessageCircle className="h-5 w-5" /> Bella
      </button>
    </div>
  );
}
