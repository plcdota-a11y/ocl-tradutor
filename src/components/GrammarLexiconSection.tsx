import { BookMarked, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  NOMINAL_CASES_TABLE,
  SYNTACTIC_RULES_TABLE,
  VERBAL_MORPHOLOGY_TABLE,
} from '../linguistic/corpus';
import type { LexiconItem, PartOfSpeech } from '../linguistic/types';

interface GrammarLexiconSectionProps {
  lexicon: LexiconItem[];
  onInsertLexeme: (lcWord: string) => void;
}

type PosFilter = 'all' | 'noun' | 'verb' | 'adjective' | 'determiner' | 'particles';
type GrammarTab = 'nominal' | 'verbal' | 'syntactic';

const MANUSCRIPT_FOLIO_IMG = '/src/assets/images/clo_manuscript_folio_1797023254752.jpg';

const POS_FILTERS: Array<{ id: PosFilter; label: string }> = [
  { id: 'all', label: 'All Classes' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'determiner', label: 'Determiners' },
  { id: 'particles', label: 'Pronouns & Particles' },
];

const PARTICLE_CLASSES: PartOfSpeech[] = [
  'pronoun',
  'preposition',
  'conjunction',
  'adverb',
  'numeral',
  'interjection',
];

export function GrammarLexiconSection({
  lexicon,
  onInsertLexeme,
}: GrammarLexiconSectionProps) {
  const [posFilter, setPosFilter] = useState<PosFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);
  const [grammarTab, setGrammarTab] = useState<GrammarTab>('nominal');
  const [folioImgFailed, setFolioImgFailed] = useState(false);

  const filteredLexicon = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return lexicon.filter((item) => {
      const posOk =
        posFilter === 'all'
          ? true
          : posFilter === 'particles'
            ? PARTICLE_CLASSES.includes(item.pos)
            : item.pos === posFilter;
      if (!posOk) return false;
      if (!q) return true;
      return (
        item.lc.toLowerCase().includes(q) ||
        item.pt.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.grammarNote.toLowerCase().includes(q)
      );
    });
  }, [lexicon, posFilter, searchTerm]);

  const visibleLexicon = showAllRows ? filteredLexicon : filteredLexicon.slice(0, 18);

  const activeGrammarRows =
    grammarTab === 'nominal'
      ? NOMINAL_CASES_TABLE
      : grammarTab === 'verbal'
        ? VERBAL_MORPHOLOGY_TABLE
        : SYNTACTIC_RULES_TABLE;

  return (
    <section id="grammar" className="scroll-mt-20 border-b border-[#DED8CE] py-14 lg:py-20">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        {/* Part A: Normative Grammar Standard */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
              03 · Normative Specification CLO-STD-04
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1A17] sm:text-4xl">
              Grammar Compendium &amp; Transfer Rules
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57524B]">
              Lyric-Carnenian is an agglutinative, gender-neutral tongue with five nominal cases
              and pre-verbal tense/negation prefixes. Every transformation below is executed
              deterministically when rendering into Brazilian Portuguese.
            </p>

            {/* Chapter Tabs */}
            <div
              role="tablist"
              aria-label="Grammar specification chapters"
              className="mt-6 flex flex-wrap items-center gap-1 border-b border-[#DED8CE]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={grammarTab === 'nominal'}
                onClick={() => setGrammarTab('nominal')}
                className={`relative min-h-[44px] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  grammarTab === 'nominal'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                01. Nominal Declension
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={grammarTab === 'verbal'}
                onClick={() => setGrammarTab('verbal')}
                className={`relative min-h-[44px] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  grammarTab === 'verbal'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                02. Verbal Agglutination
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={grammarTab === 'syntactic'}
                onClick={() => setGrammarTab('syntactic')}
                className={`relative min-h-[44px] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  grammarTab === 'syntactic'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                03. Syntactic Alignment
              </button>
            </div>

            {/* Grammar Specification Table */}
            <div className="mt-5 overflow-x-auto border border-[#DED8CE] bg-white">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DED8CE] bg-[#F8F6F1] text-xs font-semibold text-[#57524B]">
                    <th className="px-4 py-3">Rule</th>
                    <th className="px-4 py-3">Specification &amp; Pattern</th>
                    <th className="px-4 py-3">LC Specimen</th>
                    <th className="px-4 py-3">PT-BR Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CE]/70">
                  {activeGrammarRows.map((row) => (
                    <tr key={row.code}>
                      <td className="px-4 py-3.5 align-top font-mono text-xs font-medium text-[#8C3B2B] whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#1C1A17]">{row.title}</p>
                        <p className="mt-0.5 font-mono text-xs text-[#1B365D]">{row.pattern}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#57524B]">{row.notes}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top font-serif text-base text-[#1C1A17] whitespace-nowrap">
                        {row.lcExample}
                      </td>
                      <td className="px-4 py-3.5 align-top font-serif text-base italic text-[#57524B] whitespace-nowrap">
                        {row.ptExample}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Archival Folio Illustration Column */}
          <figure className="lg:col-span-4 lg:pt-14">
            <div className="overflow-hidden border border-[#DED8CE] bg-[#EFECE5]">
              {!folioImgFailed ? (
                <img
                  src={MANUSCRIPT_FOLIO_IMG}
                  alt="Open archival normative lexicon and morphological paradigm ledger on warm limestone"
                  referrerPolicy="no-referrer"
                  onError={() => setFolioImgFailed(true)}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center bg-[#EFECE5] p-8 text-center">
                  <BookMarked className="h-9 w-9 text-[#1B365D]/60" aria-hidden="true" />
                  <p className="mt-2 font-serif text-base text-[#1C1A17]">
                    Normative Paradigm Ledger
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 font-serif text-xs italic text-[#57524B]">
              Fig. 2 — Annotated Normative Lexicon and Morphological Paradigm Ledger (Fol. 74–75),
              preserved by the Commission on Orthography.
            </figcaption>

            <div className="mt-6 border-t border-[#DED8CE] pt-4 text-xs leading-relaxed text-[#57524B]">
              <p className="font-semibold text-[#1C1A17]">Orthographic Note on Diacritics</p>
              <p className="mt-1.5">
                Circumflex vowels (<span className="font-mono text-[#1C1A17]">â ê î ô û</span>)
                mark tonic length in standard Lyric-Carnenian. Under rule{' '}
                <span className="font-mono text-[#8C3B2B]">CLO-R01</span>, the translator also
                accepts unaccented ASCII input and logs normalization transparently.
              </p>
            </div>
          </figure>
        </div>

        {/* Part B: Searchable Normative Lexicon */}
        <div className="mt-16 border-t border-[#DED8CE] pt-14">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
                Official Vocabulary Registry
              </p>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1A17] sm:text-3xl">
                Normative Lexicon (LC ↔ PT-BR)
              </h3>
            </div>
            <p className="font-mono text-xs text-[#78716A] tabular-nums">
              {filteredLexicon.length} of {lexicon.length} codified roots displayed
            </p>
          </div>

          {/* Lexicon Controls */}
          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filter lexicon by part of speech"
              className="flex flex-wrap items-center gap-1.5"
            >
              {POS_FILTERS.map((f) => {
                const active = posFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setPosFilter(f.id);
                      setShowAllRows(false);
                    }}
                    aria-pressed={active}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1B365D] text-white'
                        : 'border border-[#DED8CE] bg-white text-[#57524B] hover:border-[#1B365D] hover:text-[#1C1A17]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="lexicon-search" className="sr-only">
                Search normative lexicon
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716A]"
                aria-hidden="true"
              />
              <input
                id="lexicon-search"
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowAllRows(false);
                }}
                placeholder="Search LC root or Portuguese gloss (e.g., sôlva, estrela)..."
                className="min-h-[40px] w-full border border-[#DED8CE] bg-white py-2 pr-3 pl-9 text-xs text-[#1C1A17] placeholder:text-[#78716A] focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>

          {/* Lexicon Table */}
          {filteredLexicon.length === 0 ? (
            <div className="mt-5 border border-[#DED8CE] bg-white p-8 text-center">
              <p className="font-serif text-lg text-[#1C1A17]">
                No codified lexical entries match &ldquo;{searchTerm}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setPosFilter('all');
                }}
                className="mt-3 inline-flex min-h-[38px] items-center border border-[#DED8CE] px-3.5 py-1.5 text-xs font-medium text-[#1B365D] hover:border-[#1B365D] cursor-pointer"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="mt-5 border border-[#DED8CE] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#DED8CE] bg-[#F8F6F1] text-xs font-semibold text-[#57524B]">
                      <th className="px-4 py-3">LC Entry</th>
                      <th className="px-4 py-3">IPA</th>
                      <th className="px-4 py-3">Brazilian Portuguese</th>
                      <th className="px-4 py-3">Class &amp; Domain</th>
                      <th className="px-4 py-3 text-right">Workbench</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED8CE]/60">
                    {visibleLexicon.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#F8F6F1]/50">
                        <td className="px-4 py-2.5 font-serif text-lg font-medium text-[#1C1A17]">
                          {entry.lc}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-[#78716A]">
                          {entry.ipa}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#1C1A17]">{entry.pt}</td>
                        <td className="px-4 py-2.5 text-xs text-[#57524B]">
                          <span>{entry.grammarNote}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#78716A]">{entry.domain}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onInsertLexeme(entry.lc)}
                            aria-label={`Insert ${entry.lc} into translator`}
                            className="inline-flex min-h-[34px] items-center gap-1 border border-[#DED8CE] bg-[#F8F6F1] px-2.5 py-1 text-xs font-medium text-[#1B365D] transition-colors hover:border-[#1B365D] hover:bg-[#1B365D] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            <span>Insert</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredLexicon.length > 18 && (
                <div className="flex items-center justify-between border-t border-[#DED8CE] bg-[#F8F6F1]/60 px-4 py-3">
                  <span className="font-mono text-xs text-[#78716A] tabular-nums">
                    Showing {visibleLexicon.length} of {filteredLexicon.length} entries
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllRows((prev) => !prev)}
                    className="min-h-[36px] border border-[#DED8CE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B365D] transition-colors hover:border-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showAllRows
                      ? 'Show Compact View'
                      : `Show All ${filteredLexicon.length} Entries`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
