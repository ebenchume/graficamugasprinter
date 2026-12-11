import { useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, MessageSquare, Send, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { buildWhatsappUrl, formatMzn } from '../data/defaults.ts';

interface ChatbotWidgetProps {
  products: Product[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const QUICK_PROMPTS = [
  'Quanto custam 100 cópias A4?',
  'Fazem convites de casamento?',
  'Onde ficam em Muxúngue?',
  'Como acompanho o meu pedido?',
];

export function ChatbotWidget({ products }: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Olá! Sou o assistente da Gráfica Muga’s Print em Muxúngue. Em que posso ajudar hoje — preços, prazos, convites ou estado de pedidos?',
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);

  const catalogContext = useMemo(() => {
    return products
      .filter((p) => p.active)
      .map((p) => `- ${p.name} (${p.categoryLabel}): ${formatMzn(p.unitPriceMzn)}/${p.unitLabel} | Prazo: ${p.turnaroundLabel}`)
      .join('\n');
  }, [products]);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    }, 40);
  };

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    scrollToBottom();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          catalogContext,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      const replyText =
        response.ok && data.reply
          ? data.reply
          : data.error ||
            'Não consegui responder agora. Pode contactar diretamente pelo WhatsApp 864 353 166.';

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: 'Sem ligação ao servidor de chat neste momento. Fale connosco no WhatsApp 864 353 166.',
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <div
          className="w-[calc(100vw-2rem)] sm:w-[370px] bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col"
          style={{ maxHeight: 'min(540px, calc(100vh - 5rem))' }}
          role="dialog"
          aria-label="Assistente de atendimento Muga’s Print"
        >
          <div className="bg-[#14134A] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="font-display font-bold text-sm">Atendimento Muga’s Print</p>
              <p className="text-[11px] text-slate-300">Resposta rápida sobre preços e prazos</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar atendimento"
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#14134A] text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-500">
                  A preparar resposta...
                </div>
              </div>
            )}

            {messages.length <= 2 && !loading && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[#14134A] hover:border-[#2F8FD6] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Precisa enviar ficheiro PDF?</span>
            <a
              href={buildWhatsappUrl('Olá, gostaria de enviar um ficheiro para impressão.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#E11D2E] hover:underline"
            >
              WhatsApp 864 353 166
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder="Escreva a sua dúvida..."
              aria-label="Escreva a sua dúvida"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar mensagem"
              className="w-9 h-9 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir assistente de atendimento"
          className="h-11 px-4 rounded-full bg-[#14134A] hover:bg-[#1e1c6b] text-white shadow-lg border border-white/15 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
        >
          <MessageSquare className="w-4 h-4 text-[#FF6B74]" />
          <span>Tirar Dúvidas</span>
        </button>
      )}
    </div>
  );
}
