import { Landmark } from 'lucide-react';
import { useState } from 'react';
import { COUNCIL_MEMBERS, INSTITUTIONAL_MILESTONES } from '../linguistic/corpus';

const EMBLEM_SEAL_IMG = '/src/assets/images/clo_emblem_seal_1797023253496.jpg';

export function OrganizationSection() {
  const [sealFailed, setSealFailed] = useState(false);

  return (
    <section
      id="organization"
      className="scroll-mt-20 border-b border-[#DED8CE] bg-[#F2EFE8]/60 py-14 lg:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Founding Charter & Mission Essay */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
              04 · About the Organization
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1A17] sm:text-4xl">
              Charter &amp; Mandate of the Carnenian Language Organization
            </h2>

            <div className="mt-6 max-w-2xl space-y-5 text-[0.98rem] leading-[1.8] text-[#3F3B36]">
              <p className="first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:leading-none first-letter:font-semibold first-letter:text-[#1B365D]">
                Founded in 1928 under the Acta Fundationis, the Carnenian Language Organization
                (CLO) serves as the permanent normative authority for the Lyric-Carnenian tongue (
                <em>Kárnen Lirîk</em>). Its constitutional mandate is threefold: to preserve
                historical manuscripts in an open public repository, to maintain a single
                unambiguous orthographic standard, and to publish deterministic transfer grammars
                linking Lyric-Carnenian with Brazilian Portuguese.
              </p>

              <p>
                Unlike probabilistic or opaque translation tools, the CLO Normative Portal operates
                strictly through auditable morphological and syntactic rules ratified by the
                Commission on Comparative Lusophone Translation. Every declension suffix, tense
                prefix, gender agreement, and Lusophone preposition contraction can be inspected by
                researchers, educators, and civic archivists.
              </p>

              <p>
                All normative decrees, parallel translations, and lexical amendments are published
                under open archival accession numbers (series <span className="font-mono text-xs text-[#1C1A17]">CLO-ARC</span> and{' '}
                <span className="font-mono text-xs text-[#1C1A17]">CLO-STD</span>), ensuring that
                scholarship and cultural heritage remain verifiable across generations.
              </p>
            </div>
          </div>

          {/* Institutional Seal & Registry Dossier */}
          <aside className="lg:col-span-5">
            <div className="border border-[#DED8CE] bg-white p-6">
              <div className="mx-auto max-w-[260px] overflow-hidden border border-[#DED8CE] bg-[#EFECE5]">
                {!sealFailed ? (
                  <img
                    src={EMBLEM_SEAL_IMG}
                    alt="Embossed official lyre and codex seal of the Carnenian Language Organization"
                    referrerPolicy="no-referrer"
                    onError={() => setSealFailed(true)}
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-square flex-col items-center justify-center p-6 text-center">
                    <Landmark className="h-10 w-10 text-[#1B365D]/60" aria-hidden="true" />
                    <p className="mt-2 font-serif text-base text-[#1C1A17]">Official Seal · CLO</p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-center font-serif text-xs italic text-[#57524B]">
                Fig. 3 — Official Lyre-and-Codex Seal of the Carnenian Language Organization.
              </p>

              <dl className="mt-6 divide-y divide-[#DED8CE] border-t border-[#DED8CE] text-xs">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-[#78716A]">Designation</dt>
                  <dd className="text-right font-medium text-[#1C1A17]">
                    Carnenian Language Organization (CLO)
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-[#78716A]">Founding Year</dt>
                  <dd className="text-right font-mono tabular-nums text-[#1C1A17]">1928</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-[#78716A]">Active Standard</dt>
                  <dd className="text-right font-mono text-[#1C1A17]">CLO-STD-04 (3rd Rev.)</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-[#78716A]">Primary Language Pair</dt>
                  <dd className="text-right text-[#1C1A17]">
                    Lyric-Carnenian (LC) → PT-BR
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-[#78716A]">Methodology</dt>
                  <dd className="text-right text-[#1C1A17]">
                    Deterministic Rule-Based Transfer
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Historical Chronology Strip */}
        <div className="mt-14 border-t border-[#DED8CE] pt-12">
          <h3 className="font-serif text-2xl font-semibold text-[#1C1A17]">
            Institutional Chronology
          </h3>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {INSTITUTIONAL_MILESTONES.map((milestone) => (
              <div
                key={milestone.year}
                className="border-t border-[#1B365D]/35 pt-4"
              >
                <p className="font-mono text-sm font-semibold tabular-nums text-[#8C3B2B]">
                  {milestone.year}
                </p>
                <h4 className="mt-1.5 font-serif text-xl font-semibold text-[#1C1A17]">
                  {milestone.title}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-[#57524B]">
                  {milestone.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Governing Academic Council */}
        <div className="mt-14 border-t border-[#DED8CE] pt-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1A17]">
              Governing Academic Council
            </h3>
            <p className="text-xs text-[#78716A]">
              Four permanent commissions overseeing orthography, grammar, archive, and Lusophone
              translation
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {COUNCIL_MEMBERS.map((member) => (
              <article key={member.name} className="border border-[#DED8CE] bg-white p-5">
                <p className="text-xs font-medium text-[#8C3B2B]">{member.role}</p>
                <h4 className="mt-1.5 font-serif text-xl font-semibold text-[#1C1A17]">
                  {member.name}
                </h4>
                <p className="mt-1 text-xs font-medium text-[#1B365D]">{member.commission}</p>
                <p className="mt-1 text-xs text-[#78716A]">{member.tenure}</p>
                <p className="mt-3 border-t border-[#DED8CE]/70 pt-3 text-xs leading-relaxed text-[#57524B]">
                  {member.bio}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
