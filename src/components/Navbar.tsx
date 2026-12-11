import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';

export type PortalSectionId =
  | 'tradutor'
  | 'dicionario'
  | 'morfologia'
  | 'fonetica'
  | 'variacoes';

interface NavbarProps {
  activeSection: PortalSectionId;
  normaBadge: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigate: (section: PortalSectionId) => void;
}

const NAV_LINKS: Array<{ id: PortalSectionId; label: string }> = [
  { id: 'tradutor', label: 'Tradutor' },
  { id: 'dicionario', label: 'Dicionário' },
  { id: 'morfologia', label: 'Morfologia' },
  { id: 'fonetica', label: 'Fonética' },
  { id: 'variacoes', label: 'Variações' },
];

export function Navbar({
  activeSection,
  normaBadge,
  darkMode,
  onToggleDarkMode,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: PortalSectionId) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#F8F9FA]/95 backdrop-blur-sm dark:border-[#1E293B] dark:bg-[#0B1120]/95">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Minimalist Geometric Crest + Institutional Title & Subtitle */}
        <a
          href="#tradutor"
          onClick={(e) => {
            e.preventDefault();
            handleNav('tradutor');
          }}
          className="flex min-w-0 flex-1 items-center gap-3 xl:flex-initial group"
        >
          <div
            aria-hidden="true"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-sm border border-[#B48A3E]/50 bg-[#0F172A] text-[#B48A3E] shrink-0 dark:border-[#B48A3E]/60 dark:bg-[#111827]"
          >
            <svg
              viewBox="0 0 36 36"
              fill="none"
              className="h-5 w-5 sm:h-6 sm:w-6"
              xmlns="http://www.w3.org/2000/svg"
            >
              <polygon
                points="18,3 32,11 32,25 18,33 4,25 4,11"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="18" cy="18" r="5.5" stroke="currentColor" strokeWidth="1.5" />
              <line x1="18" y1="3" x2="18" y2="12.5" stroke="currentColor" strokeWidth="1.3" />
              <line x1="18" y1="23.5" x2="18" y2="33" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="18" cy="18" r="1.6" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="block truncate font-serif text-sm font-bold leading-tight tracking-tight text-[#0F172A] sm:text-lg dark:text-[#F8FAFC]">
              OCL — Organização Carneniana de Línguas
            </span>
            <span className="hidden text-[11px] font-medium tracking-wide text-[#475569] sm:block dark:text-[#94A3B8]">
              Portal Oficial da Língua Lírica-Carneniana
            </span>
          </div>
        </a>

        {/* Center/Right Navigation Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden xl:flex items-center gap-6 text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'font-semibold text-[#0F172A] after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-[#B48A3E] dark:text-white'
                    : 'hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Norma Version Badge + Theme Toggle + Mobile Menu */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            data-testid="norma-badge"
            className="hidden sm:inline-flex items-center rounded-sm border border-[#B48A3E]/40 bg-[#B48A3E]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#7C5A1E] whitespace-nowrap shrink-0 dark:border-[#B48A3E]/50 dark:bg-[#B48A3E]/15 dark:text-[#E2C07D]"
          >
            {normaBadge}
          </span>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E2E8F0] bg-white text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:text-[#B48A3E] cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#E2E8F0]"
          >
            {darkMode ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E2E8F0] bg-white text-[#0F172A] xl:hidden cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#E2E8F0]"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Tablet/Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navegação móvel"
          className="border-t border-[#E2E8F0] bg-white px-4 py-3 xl:hidden dark:border-[#1E293B] dark:bg-[#0F172A]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#E2E8F0] pb-2 sm:hidden dark:border-[#1E293B]">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Portal Oficial da Língua Lírica-Carneniana
            </span>
            <span className="font-mono text-[11px] font-medium text-[#7C5A1E] dark:text-[#E2C07D]">
              {normaBadge}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-5">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.id);
                  }}
                  className={`flex min-h-[44px] items-center rounded-sm px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0F172A] text-white dark:bg-[#B48A3E] dark:text-[#0F172A]'
                      : 'text-[#334155] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
