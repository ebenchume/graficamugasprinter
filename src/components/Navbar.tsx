import { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { BUSINESS_INFO } from '../data/defaults.ts';

interface NavbarProps {
  onOpenAdmin: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Navbar({ onOpenAdmin, onJumpToSection }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Serviços', id: 'servicos' },
    { label: 'Orçamento', id: 'orcamento' },
    { label: 'Rastrear', id: 'rastrear' },
    { label: 'Depoimentos', id: 'depoimentos' },
    { label: 'Contactos', id: 'contactos' },
  ];

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    onJumpToSection(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('inicio');
          }}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus:outline-none"
        >
          <img
            src={BUSINESS_INFO.logoUrl}
            alt="Logótipo Muga’s Print"
            className="w-9 h-9 object-contain rounded-full border border-slate-200 bg-white p-0.5"
          />
          <span className="font-display font-extrabold text-lg tracking-tight text-[#14134A]">
            Muga’s <span className="text-[#E11D2E]">Print</span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Navegação principal">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(item.id);
              }}
              className="text-sm font-medium text-slate-600 hover:text-[#14134A] transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#14134A] px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#2F8FD6]" />
            Painel
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('orcamento')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#E11D2E] hover:bg-[#c81827] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pedir Orçamento
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#14134A] hover:bg-slate-50 cursor-pointer"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(item.id);
              }}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#14134A]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 mt-2 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNavClick('orcamento')}
              className="w-full py-2.5 px-4 rounded-lg bg-[#E11D2E] text-white text-sm font-semibold text-center cursor-pointer"
            >
              Pedir Orçamento Rápido
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-200 text-[#14134A] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#2F8FD6]" />
              Aceder ao Painel Administrativo
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
