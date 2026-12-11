import { useState } from 'react';
import { ArrowUpRight, Mail, MapPin, Phone, ShieldCheck, UserCheck } from 'lucide-react';
import { BUSINESS_INFO, buildWhatsappUrl } from '../data/defaults.ts';
import { SafeImage } from './SafeImage.tsx';

interface AboutAndContactSectionProps {
  onOpenAdmin: () => void;
}

export function AboutAndContactSection({ onOpenAdmin }: AboutAndContactSectionProps) {
  const [contactName, setContactName] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  const whatsappDirectUrl = buildWhatsappUrl(
    contactName.trim() || contactMessage.trim()
      ? `Olá, sou ${contactName.trim() || 'um cliente'}. ${contactMessage.trim()}`
      : 'Olá, gostaria de falar com a Gráfica Muga’s Print.',
  );

  return (
    <>
      <section className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold mb-2">
              05 · Processo Simples
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight mb-8">
              Como pedir em 3 passos
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs font-bold text-[#E11D2E] mb-2">PASSO 01</p>
                <h3 className="font-display text-lg font-bold text-[#14134A] mb-2">
                  Orçamento e Envio
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Envie os detalhes no Orçamento Rápido ou mande o documento pelo WhatsApp{' '}
                  {BUSINESS_INFO.whatsappDisplay}.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs font-bold text-[#2F8FD6] mb-2">PASSO 02</p>
                <h3 className="font-display text-lg font-bold text-[#14134A] mb-2">
                  Produção Transparente
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Confirmamos a arte e o prazo. Pode acompanhar o avanço em tempo real com o seu
                  código MP.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs font-bold text-[#16A34A] mb-2">PASSO 03</p>
                <h3 className="font-display text-lg font-bold text-[#14134A] mb-2">
                  Levantamento em Muxúngue
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Passe pela Estrada Nacional N.º 1, no 2.º Bairro, quando o estado indicar
                  &ldquo;Pronto&rdquo;.
                </p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-start pt-4 border-t border-slate-200">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold">
                Sobre a Gráfica
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
                Atendimento próximo e acabamento cuidado em Chibabava
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                A {BUSINESS_INFO.name} é uma empresa de prestação de serviços em Muxúngue, no
                distrito de Chibabava, liderada por {BUSINESS_INFO.manager}. Servimos estudantes,
                famílias, empresas e instituições com reprografia, papelaria e serigrafia, com
                preços acessíveis e rigor nos prazos.
              </p>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-display font-bold text-[#14134A] text-base mb-1">Rapidez</h3>
                <p className="text-sm text-slate-600">
                  Cópias, fotos e plastificações entregues sem demoras desnecessárias.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-display font-bold text-[#14134A] text-base mb-1">Qualidade</h3>
                <p className="text-sm text-slate-600">
                  Impressão nítida, corte limpo e encadernação resistente.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-display font-bold text-[#14134A] text-base mb-1">Bom Preço</h3>
                <p className="text-sm text-slate-600">
                  Tarifas transparentes e descontos automáticos para grandes tiragens.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-display font-bold text-[#14134A] text-base mb-1">
                  Perto de Si
                </h3>
                <p className="text-sm text-slate-600">
                  Localização central na Estrada Nacional N.º 1, 2.º Bairro.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="contactos" className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold mb-2">
              06 · Contactos e Localização
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
              Fale diretamente com a nossa equipa
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#14134A] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Responsável
                  </p>
                  <p className="text-sm font-bold text-[#14134A]">{BUSINESS_INFO.manager}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#E11D2E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    WhatsApp / Chamadas
                  </p>
                  <a
                    href={`https://wa.me/${BUSINESS_INFO.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-mono font-bold text-[#14134A] hover:text-[#E11D2E]"
                  >
                    {BUSINESS_INFO.whatsappDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#2F8FD6] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    E-mail
                  </p>
                  <a
                    href={`mailto:${BUSINESS_INFO.email}`}
                    className="text-sm font-medium text-[#14134A] hover:text-[#2F8FD6]"
                  >
                    {BUSINESS_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#14134A] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Localização e Horário
                  </p>
                  <p className="text-sm font-medium text-[#14134A]">{BUSINESS_INFO.address}</p>
                  <p className="text-xs text-slate-500 mt-1">{BUSINESS_INFO.hours}</p>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={BUSINESS_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#14134A] text-[#14134A] hover:bg-[#14134A] hover:text-white text-xs font-semibold transition-colors"
                >
                  Ver localização no Google Maps
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#14134A]">
                Mensagem rápida pelo WhatsApp
              </h3>
              <p className="text-xs text-slate-500">
                Escreva o que necessita e abra diretamente a conversa com o texto preenchido.
              </p>

              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  O seu nome
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Ex.: Maria José"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-msg"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  O que precisa?
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Ex.: 50 cópias A4 a cores e encadernação de relatório."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F8FD6]"
                />
              </div>

              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold transition-colors"
              >
                Enviar pelo WhatsApp
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#14134A] text-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white p-1 shrink-0 overflow-hidden">
              <SafeImage
                src={BUSINESS_INFO.footerLogoUrl}
                alt={BUSINESS_INFO.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="font-display font-bold text-sm">
                © {new Date().getFullYear()} {BUSINESS_INFO.name}
              </p>
              <p className="text-xs text-slate-300">Muxúngue, Chibabava · Todos os direitos reservados</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-300">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-semibold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#7CC4FA]" />
              Painel Administrativo
            </button>

            <span className="text-slate-500">·</span>

            <a
              href={`mailto:${BUSINESS_INFO.creditEmail}?subject=${encodeURIComponent(
                'Contacto via site Gráfica Muga’s Print',
              )}`}
              className="hover:text-white transition-colors"
            >
              Desenvolvido por <strong className="text-white">{BUSINESS_INFO.creditName}</strong>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
