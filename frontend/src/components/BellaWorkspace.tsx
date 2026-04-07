import { FormEvent, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bot, Send, Sparkles } from 'lucide-react';
import { apiService } from '../services/apiService';

type ActiveTab = 'home' | 'operations' | 'analytics' | 'technical' | 'history';

type BellaMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  meta?: string;
};

const DEFAULT_PROMPTS = [
  'Dame un resumen general',
  'Qué alertas hay ahora',
  'Hay planes vencidos',
  'Qué muestra analytics',
  'Cómo está el monitoreo técnico',
];

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function BellaWorkspace({ activeTab, onBack }: { activeTab: ActiveTab; onBack: () => void }) {
  const { t, i18n } = useTranslation();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<BellaMessage[]>([
    {
      id: uid(),
      role: 'assistant',
      content:
        'Soy bella.v1, la asistente operativa de Reporter. Estoy conectada al backend y puedo ayudarte con resumen operativo, alertas, incidencias, planes, foco territorial, analytics y monitoreo técnico usando datos reales del sistema.',
      meta: 'Reporter · Backend conectado',
    },
  ]);

  const suggestions = useMemo(() => DEFAULT_PROMPTS, []);

  const sendMessage = async (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message || isSending) return;

    const userMessage: BellaMessage = { id: uid(), role: 'user', content: message };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      // ✅ NUEVO: Enviar historial conversacional completo (últimos 10 mensajes)
      const conversationHistory = messages
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }));
      
      const response = await apiService.chatWithBella({ 
        message, 
        context: { active_tab: activeTab },
        history: conversationHistory,  // ✅ Memoria conversacional
        language: i18n.language  // ✅ Idioma del usuario
      });
      
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: 'assistant',
          content: response.answer,
          meta: `Alertas ${response.context.alerts_active} · Críticas ${response.context.incidents_critical} · Vencidos ${response.context.actions_overdue}`,
        },
      ]);
    } catch (error) {
      const text = error instanceof Error ? error.message : 'No pude responder.';
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: 'assistant',
          content: `Fallé al consultar el backend de bella.v1. ${text}`,
          meta: 'Error de conexión',
        },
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
    <div className="app-shell min-h-screen text-white">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[rgba(3,10,7,0.92)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="brand-logo text-3xl font-black uppercase tracking-[0.22em]">BELLA.V1</div>
              <span className="rounded-full border border-[var(--border-strong)] bg-[rgba(0,255,133,0.08)] px-3 py-1 text-xs font-semibold text-[var(--text-soft)]">
                Asistente operativa integrada
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm text-gray-400">
              Consulta el estado real de Reporter en lenguaje natural. Esta versión usa el backend operativo del sistema y mantiene el diseño base intacto.
            </p>
          </div>
          <button onClick={onBack} className="rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-3 text-sm font-semibold text-[var(--text-soft)] transition hover:bg-[var(--panel-3)]">
            <span className="inline-flex items-center gap-2"><ArrowLeft className="h-4 w-4" /> Reporter</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1800px] grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
          <div className="mb-5 flex items-center gap-3 text-[var(--accent)]">
            <Bot className="h-5 w-5" />
            <span className="text-sm font-semibold uppercase tracking-[0.18em]">Bella Control</span>
          </div>
          <div className="space-y-4 text-sm text-[var(--text-soft)]">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4">
              <div className="mb-2 flex items-center gap-2 text-[var(--accent)]"><Sparkles className="h-4 w-4" />Qué puedo hacer</div>
              <ul className="space-y-2 text-[var(--text-muted)]">
                <li>• Resumir incidentes, alertas y planes.</li>
                <li>• Explicar Analytics sin inventar datos.</li>
                <li>• Dar foco territorial y presión operativa.</li>
                <li>• Leer el estado del monitoreo técnico actual.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4">
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">Prompts rápidos</div>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="rounded-full border border-[var(--border)] bg-[var(--panel-3)] px-3 py-1 text-xs text-[var(--text-soft)] transition hover:border-[var(--border-strong)]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <section className="flex min-h-[75vh] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)]">
          <div className="border-b border-[var(--border)] px-5 py-4">
            <div className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">Chat operativo</div>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Vista completa de bella.v1 dentro de Reporter.</p>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`max-w-[82%] rounded-2xl border px-4 py-4 text-sm leading-relaxed ${message.role === 'assistant' ? 'border-[var(--border)] bg-[var(--panel-2)] text-[var(--text-soft)]' : 'ml-auto border-[var(--border-strong)] bg-[var(--accent)] text-[#032413]'}`}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>
                {message.meta ? <div className={`mt-2 text-[11px] ${message.role === 'assistant' ? 'text-[var(--text-muted)]' : 'text-[#0b4d2d]'}`}>{message.meta}</div> : null}
              </article>
            ))}
            {isSending ? (
              <article className="max-w-[82%] rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-4 text-sm text-[var(--text-muted)]">
                bella.v1 está consultando el backend…
              </article>
            ) : null}
          </div>

          <div className="border-t border-[var(--border)] px-5 py-4">
            <form onSubmit={handleSubmit} className="flex items-center gap-3">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Pregúntale algo a bella.v1…"
                className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-4 text-sm outline-none"
              />
              <button type="submit" disabled={isSending || !input.trim()} className="brand-primary-button rounded-2xl px-5 py-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60">
                <span className="inline-flex items-center gap-2"><Send className="h-4 w-4" /> Enviar</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
