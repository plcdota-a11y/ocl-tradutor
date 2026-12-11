import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'translator', label: 'Translator' },
  { id: 'repository', label: 'Repository' },
  { id: 'grammar', label: 'Grammar & Lexicon' },
  { id: 'organization', label: 'Organization' },
];

export function Header({ activeSection, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigate(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DED8CE] bg-[#F8F6F1]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('top');
          }}
          className="font-serif text-xl font-semibold tracking-tight text-[#1C1A17] whitespace-nowrap shrink-0 sm:text-2xl"
        >
          Carnenian Language Organization
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57524B]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-[#1B365D]'
                    : 'hover:text-[#1C1A17]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (desktop) or mobile menu button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('translator')}
            className="hidden md:inline-flex items-center justify-center rounded-sm bg-[#1B365D] px-4 py-2 text-xs font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-[#132847] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Translator
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-[#DED8CE] text-[#1C1A17] md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#DED8CE] bg-[#F8F6F1] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className="flex min-h-[44px] items-center border-b border-[#DED8CE]/60 py-2 text-base font-medium text-[#1C1A17]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => handleLinkClick('translator')}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-sm bg-[#1B365D] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Open Translator
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
