import { ArrowRight, BookOpen } from 'lucide-react';
import { useState } from 'react';

interface HeroSectionProps {
  lexiconCount: number;
  corpusCount: number;
  onJumpToTranslator: () => void;
  onJumpToRepository: () => void;
}

const ARCHIVE_HALL_IMG = '/src/assets/images/clo_archive_hall_1797023252279.jpg';

export function HeroSection({
  lexiconCount,
  corpusCount,
  onJumpToTranslator,
  onJumpToRepository,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-[#DED8CE]">
      <div className="mx-auto max-w-[1360px] px-5 pt-10 pb-12 sm:px-8 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Editorial Authority Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
                Official Normative Authority <span aria-hidden="true">·</span>{' '}
                <span className="whitespace-nowrap">Standard CLO-STD-04</span>{' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="whitespace-nowrap">Established 1928</span>
              </p>

              <h1 className="mt-5 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-[#1C1A17] sm:text-5xl lg:text-[3.5rem]">
                The Normative Repository of the Lyric-Carnenian Language
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#57524B] sm:text-[1.0625rem]">
                The Carnenian Language Organization (CLO) maintains the codified grammar,
                orthography, and official parallel corpus of Lyric-Carnenian (<em>Kárnen Lirîk</em>
                ), providing a transparent, deterministic rule-based translation instrument into
                Brazilian Portuguese (PT-BR).
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onJumpToTranslator}
                  className="inline-flex min-h-[44px] items-center gap-2.5 rounded-sm bg-[#1B365D] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#132847] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Use Deterministic Translator</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onJumpToRepository}
                  className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#1C1A17]/30 px-1 py-2 text-sm font-medium text-[#1C1A17] transition-colors duration-150 hover:border-[#1B365D] hover:text-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Explore Official Translations</span>
                </button>
              </div>
            </div>

            <div className="mt-10 border-t border-[#DED8CE] pt-6">
              <p className="font-serif text-lg italic leading-relaxed text-[#1C1A17]">
                “Kâda pâlva hâva un klâra rêgra ê un fîel sônu.”
              </p>
              <p className="mt-1 text-xs text-[#57524B]">
                “Cada palavra tem uma regra clara e um som fiel.” <span aria-hidden="true">·</span>{' '}
                Ordinance CLO-ARC-005, Section 3
              </p>
            </div>
          </div>

          {/* Archival Vault Visual Frame */}
          <figure className="flex flex-col lg:col-span-5">
            <div className="relative flex-1 overflow-hidden border border-[#DED8CE] bg-[#EFECE5] min-h-[260px] sm:min-h-[320px]">
              {!imgFailed ? (
                <img
                  src={ARCHIVE_HALL_IMG}
                  alt="Reading vault and archival shelves of the Carnenian Language Organization"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-[#EFECE5] to-[#E2DDD5] p-8 text-center">
                  <BookOpen className="h-10 w-10 text-[#1B365D]/60" aria-hidden="true" />
                  <p className="mt-3 font-serif text-lg font-medium text-[#1C1A17]">
                    Main Archival Reading Vault
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 font-serif text-xs italic text-[#57524B]">
              Fig. 1 — Main Reading Vault and Normative Folio Registry, Carnenian Language
              Organization.
            </figcaption>
          </figure>
        </div>

        {/* Full-Width Operational Institutional Ribbon */}
        <dl className="mt-12 grid grid-cols-2 border-t border-b border-[#DED8CE] py-5 sm:grid-cols-4 sm:divide-x sm:divide-[#DED8CE]">
          <div className="pr-4 py-1">
            <dt className="text-xs font-medium text-[#78716A]">Normative Specification</dt>
            <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[#1C1A17]">
              CLO-STD-04 · Rev. 2026
            </dd>
          </div>
          <div className="py-1 sm:px-6">
            <dt className="text-xs font-medium text-[#78716A]">Codified Lexicon</dt>
            <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[#1C1A17]">
              {lexiconCount} Normative Roots
            </dd>
          </div>
          <div className="pr-4 pt-4 sm:px-6 sm:py-1">
            <dt className="text-xs font-medium text-[#78716A]">Rule-Based Engine</dt>
            <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[#1C1A17]">
              11 Transfer Rules · {corpusCount} Folios
            </dd>
          </div>
          <div className="pt-4 sm:pl-6 sm:py-1">
            <dt className="text-xs font-medium text-[#78716A]">Official Language Pair</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-[#1C1A17]">
              LC ↔ PT-BR (Deterministic)
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
