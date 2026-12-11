import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ARCHIVAL_CORPUS } from '../linguistic/corpus';
import { translateText } from '../linguistic/translator';
import type { CorpusCategory } from '../linguistic/types';

interface RepositorySectionProps {
  onInspectInTranslator: (lcText: string) => void;
}

const CATEGORIES: Array<'All' | CorpusCategory> = [
  'All',
  'Lyric Poetry',
  'Civic Decrees',
  'Epistolary & Ceremonial',
  'Proverbs & Maxims',
];

export function RepositorySection({ onInspectInTranslator }: RepositorySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | CorpusCategory>('All');
  const [query, setQuery] = useState('');

  const enrichedCorpus = useMemo(() => {
    return ARCHIVAL_CORPUS.map((entry) => {
      const rendered = translateText(entry.lcText, 'lc-to-pt');
      return {
        ...entry,
        ptText: rendered.translatedText,
        ipa: rendered.ipaTranscription,
        ruleCount: rendered.rulesApplied.length,
      };
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedCorpus.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.accessionId.toLowerCase().includes(q) ||
        item.lcText.toLowerCase().includes(q) ||
        item.ptText.toLowerCase().includes(q) ||
        item.editorialNote.toLowerCase().includes(q)
      );
    });
  }, [enrichedCorpus, selectedCategory, query]);

  return (
    <section
      id="repository"
      className="scroll-mt-20 border-b border-[#DED8CE] bg-[#F2EFE8]/60 py-14 lg:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
              02 · Official Parallel Editions
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1A17] sm:text-4xl">
              Normative Corpus &amp; PT-BR Translations
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-[#57524B]">
            Each archival folio below is paired with its verified Brazilian Portuguese rendering
            computed live by the CLO deterministic rule engine. Open any passage in the translator
            to audit its morphological breakdown.
          </p>
        </div>

        {/* Category Filter Tabs & Search */}
        <div className="mt-8 flex flex-col gap-4 border-b border-[#DED8CE] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter archival repository by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={active}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1B365D] text-white'
                      : 'border border-[#DED8CE] bg-white text-[#57524B] hover:border-[#1B365D] hover:text-[#1C1A17]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="corpus-search" className="sr-only">
              Search archival translations
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716A]"
              aria-hidden="true"
            />
            <input
              id="corpus-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, accession, or verse..."
              className="min-h-[40px] w-full border border-[#DED8CE] bg-white py-2 pr-3 pl-9 text-xs text-[#1C1A17] placeholder:text-[#78716A] focus:border-[#1B365D] focus:outline-none"
            />
          </div>
        </div>

        {/* Result Count */}
        <p className="mt-4 font-mono text-xs text-[#78716A] tabular-nums">
          Showing {filtered.length} of {enrichedCorpus.length} codified archival folios
        </p>

        {/* Archival Specimen List */}
        {filtered.length === 0 ? (
          <div className="mt-6 border border-[#DED8CE] bg-white p-10 text-center">
            <p className="font-serif text-xl text-[#1C1A17]">
              No archival folios match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setQuery('');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center border border-[#DED8CE] px-4 py-2 text-xs font-medium text-[#1B365D] hover:border-[#1B365D] cursor-pointer"
            >
              Reset Repository Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {filtered.map((entry) => (
              <article
                key={entry.accessionId}
                className="flex flex-col justify-between border border-[#DED8CE] bg-white p-6"
              >
                <div>
                  {/* Quiet Unboxed Accession Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716A]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-medium text-[#8C3B2B]">
                        {entry.accessionId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.period}</span>
                    </div>
                    <span className="font-mono tabular-nums">{entry.ruleCount} rules</span>
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-semibold text-[#1C1A17]">
                    {entry.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#57524B]">
                    {entry.subtitle} <span aria-hidden="true">—</span>{' '}
                    <span className="italic">{entry.sourceFolio}</span>
                  </p>

                  {/* Parallel Bilingual Text Columns */}
                  <div className="mt-5 grid grid-cols-1 gap-5 border-t border-b border-[#DED8CE] py-5 sm:grid-cols-2 sm:gap-6">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#78716A]">
                        Lyric-Carnenian (LC)
                      </p>
                      <p className="mt-2 whitespace-pre-line font-serif text-lg leading-relaxed text-[#1C1A17]">
                        {entry.lcText}
                      </p>
                    </div>
                    <div className="border-t border-[#DED8CE]/60 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                      <p className="text-[11px] font-semibold tracking-wider text-[#1B365D]">
                        Brazilian Portuguese (PT-BR)
                      </p>
                      <p className="mt-2 whitespace-pre-line font-serif text-lg italic leading-relaxed text-[#1C1A17]">
                        {entry.ptText}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#57524B]">
                    {entry.editorialNote}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-[#78716A]">{entry.translatorCredit}</span>
                  <button
                    type="button"
                    onClick={() => onInspectInTranslator(entry.lcText)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#1B365D]/30 bg-[#F8F6F1] px-3.5 py-1.5 text-xs font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Inspect in Translator</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
