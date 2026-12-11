import { Quote, Star } from 'lucide-react';
import type { Testimonial } from '../types.ts';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const featured = testimonials.filter((t) => t.featured);
  if (featured.length === 0) return null;

  return (
    <section id="depoimentos" className="py-16 sm:py-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold mb-2">
              04 · Clientes Satisfeitos
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
              A confiança de escolas, famílias e negócios de Chibabava
            </h2>
          </div>
          <p className="text-sm font-mono text-slate-500 tabular-nums">
            Avaliação média: 5.0 / 5.0 em entregas locais
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featured.map((item) => (
            <blockquote
              key={item.id}
              className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1 text-[#D97706]" aria-label={`${item.rating} de 5 estrelas`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-slate-300" />
                </div>

                <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
                  “{item.quote}”
                </p>
              </div>

              <footer className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-[#14134A]">
                    {item.authorName}
                  </p>
                  <p className="text-xs text-slate-500">{item.authorRole}</p>
                </div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#2F8FD6] font-semibold">
                  {item.serviceUsed}
                </span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
