import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Filter,
  Languages,
  Layers,
  Scale,
  Search,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  LexicalClass,
  LexiconEntry,
  LinguisticVariationId,
  OclLexiconData,
  TranslationDirection,
} from '../ocl/types';
import type { PortalSectionId } from './Navbar';

interface QuickReferenceProps {
  lexiconData: OclLexiconData;
  activeVariation: LinguisticVariationId;
  onNavigate: (section: PortalSectionId) => void;
  onSelectVariation: (variation: LinguisticVariationId) => void;
  onLoadIntoTranslator: (text: string, direction: TranslationDirection) => void;
}

const CLASS_FILTERS: Array<{ id: 'todos' | LexicalClass; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'substantivo', label: 'Substantivos' },
  { id: 'verbo', label: 'Verbos' },
  { id: 'adjetivo', label: 'Adjetivos' },
  { id: 'pronome', label: 'Pronomes' },
  { id: 'preposicao', label: 'Preposições' },
  { id: 'adverbio', label: 'Advérbios' },
];

const DIACRITIC_RULES = [
  {
    nome: 'Mácron',
    formas: 'ā · ē · ī · ō · ū',
    valor: 'Alongamento vocálico sustentado',
    uso: 'Preserva o ritmo métrico lírico em radicais solenes e na maioria das raízes nominais da Norma v1.0.',
    exemplo: 'sōlva (estrela), gēra (mar)',
  },
  {
    nome: 'Trema',
    formas: 'ä · ë · ï · ö · ü',
    valor: 'Hiato obrigatório e abertura limpa',
    uso: 'Impede a ditongação entre vogais contíguas e distingue partículas aumentativas como Mö.',
    exemplo: 'Mö (aumentativo), hëna (companhia)',
  },
  {
    nome: 'Grave',
    formas: 'à · è · ì · ò · ù',
    valor: 'Cadência descendente em cláusulas solenes',
    uso: 'Indica contorno prosódico grave em preposições, marcadores de pausa e fórmulas arcaicas.',
    exemplo: 'vèla (verso arcaico), sèra (crepúsculo)',
  },
  {
    nome: 'Agudo',
    formas: 'á · é · í · ó · ú',
    valor: 'Acento tônico explícito prioritário',
    uso: 'Sobrepõe a tonicidade padrão quando uma sílaba específica deve receber ênfase absoluta.',
    exemplo: 'kárnen (carneniano), sálva (saudação)',
  },
];

function classLabelPt(classe: LexicalClass): string {
  switch (classe) {
    case 'substantivo':
      return 'Substantivo';
    case 'verbo':
      return 'Verbo';
    case 'adjetivo':
      return 'Adjetivo';
    case 'pronome':
      return 'Pronome';
    case 'preposicao':
      return 'Preposição';
    case 'conjuncao':
      return 'Conjunção';
    case 'adverbio':
      return 'Advérbio';
    case 'particula':
      return 'Partícula';
  }
}

export function QuickReference({
  lexiconData,
  activeVariation,
  onNavigate,
  onSelectVariation,
  onLoadIntoTranslator,
}: QuickReferenceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<'todos' | LexicalClass>('todos');
  const [onlyNature, setOnlyNature] = useState(false);

  const natureCount = useMemo(
    () => lexiconData.lexico.filter((e) => e.natureza).length,
    [lexiconData.lexico],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lexiconData.lexico.filter((entry) => {
      if (selectedClass !== 'todos' && entry.classe !== selectedClass) return false;
      if (onlyNature && !entry.natureza) return false;
      if (!q) return true;
      const haystack = [
        entry.pt,
        entry.ptPl ?? '',
        entry.lc,
        entry.lcLirico ?? '',
        entry.lcArcaico ?? '',
        entry.dominio ?? '',
        entry.notas ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [lexiconData.lexico, searchQuery, selectedClass, onlyNature]);

  const handleInsertEntry = (entry: LexiconEntry) => {
    const phrase =
      entry.classe === 'substantivo' && entry.natureza
        ? `${entry.generoPt === 'f' ? 'A' : 'O'} ${entry.pt}`
        : entry.pt;
    onLoadIntoTranslator(phrase, 'pt-to-lc');
  };

  return (
    <div className="space-y-14 pb-16">
      {/* Compact 3-Column Quick Reference Summary Strip */}
      <section aria-label="Acesso rápido às referências da OCL">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Card 1: Dictionary */}
            <article className="flex flex-col justify-between rounded-md border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#B48A3E]/60 dark:border-[#1E293B] dark:bg-[#111827]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#B48A3E]/30 bg-[#B48A3E]/10 text-[#B48A3E]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    {lexiconData.lexico.length} verbetes · {natureCount} de natureza
                  </span>
                </div>
                <h2 className="mt-4 font-serif text-xl font-bold text-[#0F172A] dark:text-white">
                  Dicionário Normativo
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  Consulte todas as raízes oficiais carregadas de{' '}
                  <code className="font-mono text-xs">/data/ocl-lexico.json</code>, com variantes
                  líricas, formas arcaicas e marcação de natureza.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('dicionario')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:text-[#B48A3E] cursor-pointer dark:text-[#E2C07D]"
              >
                <span>Explorar Dicionário</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            {/* Card 2: Morphology Lab */}
            <article className="flex flex-col justify-between rounded-md border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#B48A3E]/60 dark:border-[#1E293B] dark:bg-[#111827]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#B48A3E]/30 bg-[#B48A3E]/10 text-[#B48A3E]">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                    6 honoríficos · 5 partículas
                  </span>
                </div>
                <h2 className="mt-4 font-serif text-xl font-bold text-[#0F172A] dark:text-white">
                  Laboratório de Morfologia
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  Domine os 3 tempos absolutos (Presente, Passado <code className="font-mono text-xs">-em</code>,
                  Futuro <code className="font-mono text-xs">-ra</code>), o empilhamento de honoríficos
                  antes de <code className="font-mono text-xs">-is</code> e as partículas oficiais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('morfologia')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:text-[#B48A3E] cursor-pointer dark:text-[#E2C07D]"
              >
                <span>Consultar Tabelas Morfológicas</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            {/* Card 3: OCL Grammar & Phonetics */}
            <article className="flex flex-col justify-between rounded-md border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-[#B48A3E]/60 dark:border-[#1E293B] dark:bg-[#111827]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#B48A3E]/30 bg-[#B48A3E]/10 text-[#B48A3E]">
                    <Scale className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                    SVO · Ni/Sen · Tonicidade
                  </span>
                </div>
                <h2 className="mt-4 font-serif text-xl font-bold text-[#0F172A] dark:text-white">
                  Regras Gramaticais &amp; Fonética
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  Revise a ordem sintática SVO, os artigos <code className="font-mono text-xs">Pe/Te/Ne/Ni/Un/Han</code>,
                  a Regra da Natureza (<code className="font-mono text-xs">Ni</code>) e a tonicidade por iniciais fortes (<code className="font-mono text-xs">P, S, R, TR, GE, Q</code>).
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('fonetica')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:text-[#B48A3E] cursor-pointer dark:text-[#E2C07D]"
                >
                  <span>Ver Fonética</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('variacoes')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#B48A3E] cursor-pointer dark:text-[#94A3B8]"
                >
                  <span>Variações ({lexiconData.variacoes.length})</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section: Dicionário Oficial */}
      <section id="dicionario" className="scroll-mt-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 md:flex-row md:items-end dark:border-[#1E293B]">
            <div>
              <p className="font-mono text-xs font-medium tracking-wider text-[#B48A3E]">
                REPOSITÓRIO LEXICAL OFICIAL · {lexiconData.meta.caminhoArquivo}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl dark:text-white">
                Dicionário Normativo PT-BR ↔ LC
              </h2>
            </div>
            <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              Exibindo {filteredEntries.length} de {lexiconData.lexico.length} entradas
            </span>
          </div>

          {/* Search and Filters */}
          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar no dicionário normativo"
                placeholder="Buscar em Português, Lírico-Carneniana ou domínio..."
                className="min-h-[42px] w-full rounded-sm border border-[#E2E8F0] bg-white pr-3 pl-9 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#B48A3E] focus:outline-none dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CLASS_FILTERS.map((f) => {
                const active = selectedClass === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedClass(f.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-[#B48A3E] dark:bg-[#B48A3E] dark:text-[#0F172A]'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#B48A3E] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOnlyNature((v) => !v)}
                aria-pressed={onlyNature}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyNature
                    ? 'border-[#B48A3E] bg-[#B48A3E]/15 text-[#7C5A1E] dark:text-[#E2C07D]'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#B48A3E] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1]'
                }`}
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Natureza (Ni/Sen)</span>
              </button>
            </div>
          </div>

          {/* Lexicon Table */}
          <div className="mt-4 overflow-hidden rounded-md border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="max-h-[440px] overflow-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8F9FA] font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Português (PT-BR)</th>
                    <th className="px-4 py-3 font-semibold">Lírico-Carneniana (Padrão)</th>
                    <th className="px-4 py-3 font-semibold">Variantes (Lírico / Arcaico)</th>
                    <th className="px-4 py-3 font-semibold">Classe &amp; Regra</th>
                    <th className="px-4 py-3 text-right font-semibold">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]"
                      >
                        Nenhum verbete encontrado para os critérios selecionados.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="transition-colors hover:bg-[#F8F9FA] dark:hover:bg-[#0F172A]/70"
                      >
                        <td className="px-4 py-3">
                          <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                            {entry.pt}
                          </span>
                          {entry.ptPl && (
                            <span className="ml-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                              (pl. {entry.ptPl})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-serif text-base font-semibold text-[#0F172A] dark:text-white">
                          {entry.lc}
                        </td>
                        <td className="px-4 py-3 font-serif text-sm text-[#475569] dark:text-[#CBD5E1]">
                          {entry.lcLirico || entry.lcArcaico ? (
                            <span>
                              {entry.lcLirico ?? entry.lc}
                              {entry.lcArcaico ? ` · ${entry.lcArcaico}` : ''}
                            </span>
                          ) : (
                            <span className="font-mono text-xs text-[#94A3B8]">Invariável</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] px-2 py-0.5 font-mono text-[11px] text-[#334155] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
                              {classLabelPt(entry.classe)}
                            </span>
                            {entry.natureza && (
                              <span className="rounded-sm border border-[#B48A3E]/40 bg-[#B48A3E]/12 px-2 py-0.5 font-mono text-[11px] font-medium text-[#7C5A1E] dark:text-[#E2C07D]">
                                Neutro Ni/Sen
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleInsertEntry(entry)}
                            className="inline-flex min-h-[32px] items-center rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:text-[#B48A3E] cursor-pointer dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#E2E8F0]"
                          >
                            Testar
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Morfologia & Regras Gramaticais */}
      <section id="morfologia" className="scroll-mt-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="border-b border-[#E2E8F0] pb-4 dark:border-[#1E293B]">
            <p className="font-mono text-xs font-medium tracking-wider text-[#B48A3E]">
              SISTEMA MORFOSSINTÁTICO · NORMA OCL v1.0
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl dark:text-white">
              Morfologia, Ordem SVO e Regra da Natureza
            </h2>
          </div>

          {/* Core 3 Rules Strip */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-md border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B48A3E]">
                01 · Ordem Sintática SVO
              </p>
              <h3 className="mt-1.5 font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                Sujeito → Verbo → Objeto
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                A ordem estrita SVO garante desambiguação sintática sem flexão de caso. Modificadores
                e adjetivos permanecem ligados ao núcleo nominal sem alterar o eixo verbal.
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B48A3E]">
                02 · Três Tempos Absolutos
              </p>
              <h3 className="mt-1.5 font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                Raiz · Passado -em · Futuro -ra
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                Os verbos não flexionam por pessoa ou número: o <strong>Presente</strong> usa a raiz
                pura, o <strong>Passado</strong> adiciona <code className="font-mono text-xs">-em</code>{' '}
                (com elisão do <code className="font-mono text-xs">-a</code> final) e o{' '}
                <strong>Futuro</strong> adiciona <code className="font-mono text-xs">-ra</code>.
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B48A3E]">
                03 · Artigos e Regra da Natureza
              </p>
              <h3 className="mt-1.5 font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                Pe / Te / Ne / Ni / Un / Han
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                Substantivos comuns usam <code className="font-mono text-xs">Pe/Te/Ne</code> (definidos)
                e <code className="font-mono text-xs">Un/Han</code> (indefinidos). Elementos da natureza
                recebem o neutro <code className="font-mono text-xs">Ni</code>, preservando a{' '}
                <strong>Trava por Honorífico</strong>.
              </p>
            </div>
          </div>

          {/* Honorifics Table & Particles Table */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Honorifics */}
            <div className="overflow-hidden rounded-md border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="border-b border-[#E2E8F0] bg-[#F8F9FA] px-5 py-3 dark:border-[#1E293B] dark:bg-[#0F172A]">
                <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-white">
                  Tabela Oficial de Honoríficos (antes de <code className="font-mono text-sm">-is</code>)
                </h3>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {lexiconData.honorificos.map((h) => (
                  <div
                    key={h.sufixo}
                    className="flex items-start justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex min-w-[44px] justify-center rounded-sm border border-[#B48A3E]/40 bg-[#B48A3E]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#7C5A1E] dark:text-[#E2C07D]">
                        {h.sufixo}
                      </span>
                      <span className="font-semibold text-[#0F172A] dark:text-white">
                        {h.rotulo}
                      </span>
                    </div>
                    <p className="text-right text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {h.descricao}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Particles */}
            <div className="overflow-hidden rounded-md border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="border-b border-[#E2E8F0] bg-[#F8F9FA] px-5 py-3 dark:border-[#1E293B] dark:bg-[#0F172A]">
                <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-white">
                  Partículas Gramaticais Codificadas
                </h3>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {lexiconData.particulas.map((p) => (
                  <div
                    key={p.forma}
                    className="flex items-start justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex min-w-[54px] justify-center rounded-sm border border-[#0F172A]/20 bg-[#0F172A]/8 px-2 py-0.5 font-mono text-xs font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F8FAFC]">
                          {p.forma}
                        </span>
                        <span className="font-semibold text-[#0F172A] dark:text-white">
                          {p.rotulo}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                        {p.descricao}
                      </p>
                    </div>
                    <span className="font-serif text-sm font-medium text-[#B48A3E] whitespace-nowrap">
                      {p.exemplo}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Fonética & Prosódia */}
      <section id="fonetica" className="scroll-mt-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="border-b border-[#E2E8F0] pb-4 dark:border-[#1E293B]">
            <p className="font-mono text-xs font-medium tracking-wider text-[#B48A3E]">
              PROSÓDIA E DIACRÍTICOS · SISTEMA TONAL DETERMINÍSTICO
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl dark:text-white">
              Fonética da Língua Lírica-Carneniana
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-md border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#B48A3E]" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                  Regra das Iniciais Fortes
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                Palavras iniciadas pelas consoantes ou encontros fortes{' '}
                <strong className="font-mono text-[#0F172A] dark:text-white">
                  P, S, R, TR, GE, Q
                </strong>{' '}
                atraem a tonicidade para a <strong>primeira sílaba</strong> (salvo marcação aguda
                explícita em outra posição).
              </p>
              <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs">
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  <strong className="text-[#B48A3E]">SŌL</strong>·va
                </span>
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  <strong className="text-[#B48A3E]">TRĒ</strong>·vi·sem
                </span>
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  <strong className="text-[#B48A3E]">GĒ</strong>·ra
                </span>
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  <strong className="text-[#B48A3E]">PĀ</strong>·ren
                </span>
              </div>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#B48A3E]" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                  Regra das Vogais Fechadas (I, U)
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                Na ausência de inicial forte ou acento agudo explícito, a última sílaba contendo
                vogal fechada{' '}
                <strong className="font-mono text-[#0F172A] dark:text-white">I / U</strong> assume
                a proeminência prosódica; nos demais casos aplica-se a paroxítona padrão OCL.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs">
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  lu·<strong className="text-[#B48A3E]">MĪN</strong>
                </span>
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  ve·<strong className="text-[#B48A3E]">LŪ</strong>·ra
                </span>
                <span className="rounded-sm bg-[#F8F9FA] px-2.5 py-1 border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120]">
                  a·<strong className="text-[#B48A3E]">MĪ</strong>·ren
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DIACRITIC_RULES.map((d) => (
              <div
                key={d.nome}
                className="rounded-md border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-base font-bold text-[#0F172A] dark:text-white">
                    {d.nome}
                  </h3>
                  <span className="font-serif text-sm font-semibold text-[#B48A3E]">
                    {d.formas}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {d.valor}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {d.uso}
                </p>
                <p className="mt-2 border-t border-[#E2E8F0] pt-2 font-serif text-xs italic text-[#0F172A] dark:border-[#1E293B] dark:text-[#CBD5E1]">
                  Ex.: {d.exemplo}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section: Variações Linguísticas */}
      <section id="variacoes" className="scroll-mt-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="border-b border-[#E2E8F0] pb-4 dark:border-[#1E293B]">
            <p className="font-mono text-xs font-medium tracking-wider text-[#B48A3E]">
              REGISTROS RECONHECIDOS PELA OCL
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl dark:text-white">
              Variações Linguísticas da Língua Lírica-Carneniana
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lexiconData.variacoes.map((v) => {
              const isActive = activeVariation === v.id;
              return (
                <article
                  key={v.id}
                  className={`flex flex-col justify-between rounded-md border p-5 transition-colors ${
                    isActive
                      ? 'border-[#B48A3E] bg-[#B48A3E]/6 dark:bg-[#B48A3E]/12'
                      : 'border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#B48A3E]">
                        {v.codigo}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#7C5A1E] dark:text-[#E2C07D]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Ativa
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-lg font-bold text-[#0F172A] dark:text-white">
                      {v.nome}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {v.resumo}
                    </p>
                    <p className="mt-3 rounded-sm bg-[#F8F9FA] px-2.5 py-1.5 font-mono text-[11px] text-[#334155] border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
                      {v.traco}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectVariation(v.id);
                      onNavigate('tradutor');
                    }}
                    className={`mt-4 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-[#B48A3E] dark:bg-[#B48A3E] dark:text-[#0F172A]'
                        : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#B48A3E] hover:text-[#B48A3E] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F8FAFC]'
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isActive ? 'Ir ao Tradutor' : 'Ativar no Tradutor'}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
