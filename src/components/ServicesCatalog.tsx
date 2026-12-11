import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Search } from 'lucide-react';
import type { CategoryCode, Product } from '../types.ts';
import { buildWhatsappUrl, formatMzn } from '../data/defaults.ts';
import { SafeImage } from './SafeImage.tsx';

interface ServicesCatalogProps {
  products: Product[];
  loading: boolean;
  onSelectForQuote: (product: Product) => void;
}

const FILTER_OPTIONS: { key: 'all' | CategoryCode; label: string }[] = [
  { key: 'all', label: 'Todos os Serviços' },
  { key: 'rep', label: 'Reprografia' },
  { key: 'pap', label: 'Papelaria' },
  { key: 'per', label: 'Personalizados' },
];

export function ServicesCatalog({ products, loading, onSelectForQuote }: ServicesCatalogProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryCode>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const visibleProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => (categoryFilter === 'all' ? true : p.category === categoryFilter))
      .filter(
        (p) =>
          !query ||
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.categoryLabel.toLowerCase().includes(query),
      );
  }, [products, categoryFilter, searchTerm]);

  return (
    <section id="servicos" className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-widest text-[#E11D2E] font-semibold mb-2">
              01 · Catálogo e Preçário
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14134A] tracking-tight">
              Serviços preparados para estudantes, famílias e empresas
            </h2>
            <p className="mt-2.5 text-slate-600 text-sm sm:text-base">
              Escolha o serviço abaixo para calcular um orçamento na hora ou envie o seu ficheiro
              diretamente para a nossa equipa.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Procurar serviço ou produto..."
              aria-label="Procurar serviço ou produto"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2F8FD6]"
            />
          </div>
        </div>

        <div
          className="flex flex-wrap gap-2 pb-6 mb-8 border-b border-slate-200"
          role="tablist"
          aria-label="Filtrar serviços por categoria"
        >
          {FILTER_OPTIONS.map((tab) => {
            const active = categoryFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.key)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#14134A] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-[#14134A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-44 bg-slate-200 rounded" />
                  <div className="h-10 w-full bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-base font-semibold text-[#14134A]">
              Nenhum serviço encontrado para esta pesquisa.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setSearchTerm('');
              }}
              className="mt-3 text-sm font-semibold text-[#E11D2E] hover:underline cursor-pointer"
            >
              Limpar filtros e mostrar todos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#14134A]/40 transition-colors"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                  <SafeImage src={product.imageUrl} alt={product.name} />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                      <span>{product.categoryLabel}</span>
                      <span>{product.turnaroundLabel}</span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-lg font-bold text-[#14134A]">
                        {product.name}
                      </h3>
                      <span className="font-mono text-sm font-bold text-[#E11D2E] tabular-nums shrink-0">
                        {formatMzn(product.unitPriceMzn)}
                        <span className="text-xs font-normal text-slate-500">
                          /{product.unitLabel}
                        </span>
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectForQuote(product)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14134A] hover:bg-[#1e1c6b] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      Orçar Agora
                    </button>

                    <a
                      href={buildWhatsappUrl(
                        `Olá, gostaria de pedir informações/encomenda de: ${product.name}`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#E11D2E] transition-colors"
                    >
                      WhatsApp <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
