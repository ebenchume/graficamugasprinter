import { ArrowRight, Calculator, Clock, MapPin, PackageSearch } from 'lucide-react';
import { BUSINESS_INFO } from '../data/defaults.ts';
import { SafeImage } from './SafeImage.tsx';

interface HeroSectionProps {
  onJumpToSection: (sectionId: string) => void;
}

export function HeroSection({ onJumpToSection }: HeroSectionProps) {
  return (
    <section
      id="inicio"
      className="relative bg-[#14134A] text-white overflow-hidden border-b border-[#25236B]"
    >
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#7CC4FA] font-semibold">
            Muxúngue · Estrada Nacional N.º 1 · Chibabava
          </p>

          <h1
            className="font-display font-extrabold tracking-tight text-white leading-[1.08]"
            style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.5rem)' }}
          >
            Reprografia, Papelaria e <span className="text-[#FF6B74]">Serigrafia</span> com entrega
            rápida.
          </h1>

          <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
            Cópias, encadernação, laminação, fotografias, convites, crachás e material escolar num
            só lugar. Calcule o valor do seu trabalho na hora, envie pelo site e acompanhe o estado
            até ao levantamento.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onJumpToSection('orcamento')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calculator className="w-4 h-4" />
              Calcular Orçamento Rápido
            </button>

            <button
              type="button"
              onClick={() => onJumpToSection('rastrear')}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/25 hover:border-white/50 text-white font-medium text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              <PackageSearch className="w-4 h-4 text-[#7CC4FA]" />
              Rastrear Pedido
            </button>

            <a
              href="#servicos"
              onClick={(e) => {
                e.preventDefault();
                onJumpToSection('servicos');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-white underline-offset-4 hover:underline"
            >
              Ver preçário <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/15">
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#7CC4FA] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white tabular-nums">10 a 30 min</p>
                <p className="text-xs text-slate-300">Cópias, fotos e laminação na hora</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calculator className="w-4 h-4 text-[#FF6B74] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white tabular-nums">Desde 5 MT / pág.</p>
                <p className="text-xs text-slate-300">Descontos para escolas e empresas</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#7CC4FA] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white">2.º Bairro, EN1</p>
                <p className="text-xs text-slate-300">Levantamento fácil em Muxúngue</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-white/20 max-w-md mx-auto">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-4">
              <SafeImage
                src={BUSINESS_INFO.heroBadgeUrl}
                alt="Gráfica Muga’s Print — Reprografia, Papelaria e Serigrafia"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4 text-slate-700">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Atendimento Direto
                </p>
                <p className="text-sm font-bold text-[#14134A] tabular-nums">
                  WhatsApp {BUSINESS_INFO.whatsappDisplay}
                </p>
              </div>
              <a
                href={`https://wa.me/${BUSINESS_INFO.whatsappNumber}?text=${encodeURIComponent(
                  'Olá, gostaria de falar com a Gráfica Muga’s Print sobre um trabalho.',
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-xs font-semibold whitespace-nowrap transition-colors"
              >
                Abrir WhatsApp
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
