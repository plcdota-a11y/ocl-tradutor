import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Keyboard,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { buildHonorificWord } from '../ocl/engine';
import type {
  LinguisticVariationId,
  OclLexiconData,
  OclTranslationResult,
  TranslationDirection,
} from '../ocl/types';

interface TranslatorWorkspaceProps {
  lexiconData: OclLexiconData;
  sourceText: string;
  direction: TranslationDirection;
  variation: LinguisticVariationId;
  showXRay: boolean;
  result: OclTranslationResult;
  onSourceChange: (text: string) => void;
  onDirectionChange: (dir: TranslationDirection) => void;
  onVariationChange: (variation: LinguisticVariationId) => void;
  onToggleXRay: () => void;
}

const DIACRITIC_GROUPS = [
  { nome: 'Mácron', chars: ['ā', 'ē', 'ī', 'ō', 'ū'] },
  { nome: 'Trema', chars: ['ä', 'ë', 'ï', 'ö', 'ü'] },
  { nome: 'Grave', chars: ['à', 'è', 'ì', 'ò', 'ù'] },
  { nome: 'Agudo', chars: ['á', 'é', 'í', 'ó', 'ú'] },
] as const;

export function TranslatorWorkspace({
  lexiconData,
  sourceText,
  direction,
  variation,
  showXRay,
  result,
  onSourceChange,
  onDirectionChange,
  onVariationChange,
  onToggleXRay,
}: TranslatorWorkspaceProps) {
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [copied, setCopied] = useState(false);
  const [stackedHonorifics, setStackedHonorifics] = useState<string[]>(['-ma']);
  const [stackPlural, setStackPlural] = useState<boolean>(true);
  const [stackBaseRoot, setStackBaseRoot] = useState<string>('kárnen');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertAtCursor = (snippet: string, addSpace = false) => {
    const el = textareaRef.current;
    if (!el) {
      const sep = addSpace && sourceText.length > 0 && !sourceText.endsWith(' ') ? ' ' : '';
      onSourceChange(`${sourceText}${sep}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? sourceText.length;
    const end = el.selectionEnd ?? sourceText.length;
    const before = sourceText.slice(0, start);
    const after = sourceText.slice(end);
    const leadingSpace = addSpace && before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    const trailingSpace = addSpace && !snippet.endsWith('-') && after.length > 0 && !after.startsWith(' ') ? ' ' : '';
    const nextText = `${before}${leadingSpace}${snippet}${trailingSpace}${after}`;
    onSourceChange(nextText);

    const nextCaret = before.length + leadingSpace.length + snippet.length + trailingSpace.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const handleSwapLanguages = () => {
    const nextDir: TranslationDirection = direction === 'pt-to-lc' ? 'lc-to-pt' : 'pt-to-lc';
    const nextInput = result.translatedText.replace(/\[|\]/g, '').trim();
    onDirectionChange(nextDir);
    if (nextInput) {
      onSourceChange(nextInput);
    }
  };

  const handleCopyOutput = async () => {
    if (!result.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const toggleHonorificChip = (suffix: string) => {
    setStackedHonorifics((prev) =>
      prev.includes(suffix) ? prev.filter((item) => item !== suffix) : [...prev, suffix],
    );
  };

  const stackedPreview = buildHonorificWord(
    stackBaseRoot,
    stackedHonorifics,
    stackPlural,
    variation === 'coloquial',
  );

  const handleApplyStackedToInput = () => {
    if (direction === 'pt-to-lc') {
      // Switch to LC -> PT or append cleanly with honorific chain
      const suffixChain = [...stackedHonorifics, ...(stackPlural ? ['-is'] : [])].join('');
      const trimmed = sourceText.trimEnd();
      if (!trimmed) {
        onDirectionChange('lc-to-pt');
        onSourceChange(stackedPreview);
        return;
      }
      // Attach suffix chain to last token if it has no trailing punctuation
      const match = trimmed.match(/^(.*?)([A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+)([.,!?;:]?)$/);
      if (match && suffixChain) {
        const [, prefix, lastWord, punct] = match;
        const base = lastWord.split('-')[0];
        onSourceChange(`${prefix}${base}${suffixChain}${punct}`);
      } else {
        insertAtCursor(stackedPreview, true);
      }
    } else {
      insertAtCursor(stackedPreview, true);
    }
  };

  const charCount = sourceText.length;
  const sourceLabel =
    direction === 'pt-to-lc' ? 'Português (PT-BR)' : 'Lírico-Carneniana (LC)';
  const targetLabel =
    direction === 'pt-to-lc' ? 'Lírico-Carneniana (LC)' : 'Português (PT-BR)';

  return (
    <section id="tradutor" className="scroll-mt-20 pt-8 pb-6 sm:pt-10">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Compact Institutional Banner */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-[#B48A3E]">
              INSTRUMENTO NORMATIVO · LÉXICO LOCAL /data/ocl-lexico.json
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
              Tradutor Oficial da Língua Lírica-Carneniana
            </h1>
          </div>

          {/* Quick Example Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Exemplos:
            </span>
            {lexiconData.exemplos.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  onDirectionChange(ex.direcao);
                  onSourceChange(ex.texto);
                }}
                className="min-h-[34px] rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] transition-colors hover:border-[#B48A3E] hover:text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1] dark:hover:border-[#B48A3E]"
              >
                {ex.titulo}
              </button>
            ))}
          </div>
        </div>

        {/* Main Translator Card */}
        <div className="overflow-hidden rounded-md border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E293B] dark:bg-[#111827]">
          {/* Top Control Bar */}
          <div className="flex flex-col gap-3 border-b border-[#E2E8F0] bg-[#F8F9FA] px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between dark:border-[#1E293B] dark:bg-[#0F172A]">
            {/* Bidirectional Language Switcher */}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div
                role="group"
                aria-label="Direção da tradução"
                className="grid w-full grid-cols-2 items-center rounded-sm border border-[#E2E8F0] bg-white p-0.5 sm:inline-flex sm:w-auto dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <button
                  type="button"
                  onClick={() => onDirectionChange('pt-to-lc')}
                  aria-pressed={direction === 'pt-to-lc'}
                  className={`min-h-[36px] rounded-[2px] px-2.5 py-1.5 text-center text-xs font-semibold transition-colors whitespace-nowrap sm:px-3 cursor-pointer ${
                    direction === 'pt-to-lc'
                      ? 'bg-[#0F172A] text-white dark:bg-[#B48A3E] dark:text-[#0F172A]'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">PT → LC</span>
                  <span className="hidden sm:inline">Português → Lírico-Carneniana</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDirectionChange('lc-to-pt')}
                  aria-pressed={direction === 'lc-to-pt'}
                  className={`min-h-[36px] rounded-[2px] px-2.5 py-1.5 text-center text-xs font-semibold transition-colors whitespace-nowrap sm:px-3 cursor-pointer ${
                    direction === 'lc-to-pt'
                      ? 'bg-[#0F172A] text-white dark:bg-[#B48A3E] dark:text-[#0F172A]'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">LC → PT</span>
                  <span className="hidden sm:inline">Lírico-Carneniana → Português</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSwapLanguages}
                aria-label="Inverter idiomas"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:text-[#B48A3E] whitespace-nowrap shrink-0 cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#E2E8F0]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inverter</span>
              </button>
            </div>

            {/* Variation Dropdown + Grammar X-Ray Switch */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="variation-select"
                  className="text-xs font-medium text-[#475569] whitespace-nowrap dark:text-[#94A3B8]"
                >
                  Variação Linguística:
                </label>
                <select
                  id="variation-select"
                  value={variation}
                  onChange={(e) => onVariationChange(e.target.value as LinguisticVariationId)}
                  className="min-h-[38px] rounded-sm border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#B48A3E] focus:outline-none cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC]"
                >
                  {lexiconData.variacoes.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  id="xray-switch-label"
                  className="text-xs font-semibold text-[#0F172A] whitespace-nowrap dark:text-[#F1F5F9]"
                >
                  Raio-X Gramatical
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showXRay}
                  aria-labelledby="xray-switch-label"
                  onClick={onToggleXRay}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors cursor-pointer ${
                    showXRay
                      ? 'border-[#B48A3E] bg-[#0F172A] dark:bg-[#B48A3E]'
                      : 'border-[#CBD5E1] bg-[#E2E8F0] dark:border-[#334155] dark:bg-[#1E293B]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      showXRay ? 'translate-x-5.5 dark:bg-[#0F172A]' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Dual-Pane Translation Box */}
          <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-[#1E293B]">
            {/* Left Pane: Source Input */}
            <div className="flex flex-col p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ocl-source-input"
                  className="text-xs font-semibold tracking-wide text-[#475569] dark:text-[#94A3B8]"
                >
                  Origem · {sourceLabel}
                </label>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    {charCount} caracteres
                  </span>
                  <button
                    type="button"
                    onClick={() => onSourceChange('')}
                    disabled={!sourceText}
                    className="inline-flex min-h-[32px] items-center gap-1 text-xs font-medium text-[#64748B] transition-colors hover:text-[#0F172A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed dark:text-[#94A3B8] dark:hover:text-white"
                  >
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Limpar</span>
                  </button>
                </div>
              </div>

              <textarea
                id="ocl-source-input"
                ref={textareaRef}
                rows={4}
                value={sourceText}
                onChange={(e) => onSourceChange(e.target.value)}
                placeholder={
                  direction === 'pt-to-lc'
                    ? 'Digite em Português do Brasil (ex.: A estrela brilhou sobre o mar sereno.)'
                    : 'Digite em Lírico-Carneniana (ex.: Ha Ni sōlva-rê! Rēna trēvisem Sen gēra-ma-is.)'
                }
                className="mt-3 w-full flex-1 resize-y rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] p-4 text-lg leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#B48A3E] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:bg-[#0F172A]"
              />

              {/* Collapsible Diacritic Keyboard */}
              <div className="mt-3 rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] dark:border-[#1E293B] dark:bg-[#0B1120]">
                <button
                  type="button"
                  onClick={() => setShowKeyboard((prev) => !prev)}
                  aria-expanded={showKeyboard}
                  className="flex min-h-[40px] w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:text-[#B48A3E] cursor-pointer dark:text-[#E2E8F0]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Keyboard className="h-3.5 w-3.5 text-[#B48A3E]" aria-hidden="true" />
                    <span>Teclado de Diacríticos</span>
                    <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">
                      (Mácron · Trema · Grave · Agudo)
                    </span>
                  </span>
                  {showKeyboard ? (
                    <ChevronUp className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  )}
                </button>

                {showKeyboard && (
                  <div className="grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] p-3 sm:grid-cols-2 dark:border-[#1E293B]">
                    {DIACRITIC_GROUPS.map((group) => (
                      <div key={group.nome} className="flex items-center justify-between gap-2">
                        <span className="w-14 font-mono text-[11px] font-medium text-[#64748B] shrink-0 dark:text-[#94A3B8]">
                          {group.nome}
                        </span>
                        <div className="flex flex-1 items-center gap-1">
                          {group.chars.map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => insertAtCursor(ch, false)}
                              aria-label={`Inserir ${group.nome} ${ch}`}
                              className="inline-flex h-8 flex-1 items-center justify-center rounded-sm border border-[#E2E8F0] bg-white font-serif text-sm font-medium text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:bg-[#B48A3E]/10 cursor-pointer dark:border-[#334155] dark:bg-[#111827] dark:text-[#F8FAFC]"
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Pane: Target Output & Phonetic Stress Preview */}
            <div className="flex flex-col justify-between bg-[#F8F9FA]/50 p-4 sm:p-6 dark:bg-[#0F172A]/60">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[#B48A3E]">
                    Resultado · {targetLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyOutput}
                    disabled={!result.translatedText}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:text-[#B48A3E] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#E2E8F0]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#B48A3E]" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Large Serif Output Box */}
                <div
                  data-testid="ocl-translation-output"
                  aria-live="polite"
                  className="mt-3 min-h-[140px] rounded-sm border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
                >
                  {result.translatedText ? (
                    <p className="whitespace-pre-line font-serif text-2xl leading-relaxed font-medium text-[#0F172A] sm:text-[1.75rem] dark:text-[#F8FAFC]">
                      {result.translatedText}
                    </p>
                  ) : (
                    <p className="font-serif text-lg italic text-[#94A3B8]">
                      A tradução determinística em Língua Lírica-Carneniana aparecerá aqui em tempo
                      real conforme as regras da Norma v1.0.
                    </p>
                  )}
                </div>

                {/* Phonetic Stress Preview (Highlighting Stressed Syllables) */}
                {result.phoneticWords.length > 0 && (
                  <div className="mt-4 rounded-sm border border-[#E2E8F0] bg-white px-4 py-3 dark:border-[#1E293B] dark:bg-[#111827]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Prévia de Tonicidade Fonética (LC)
                      </span>
                      <span className="font-mono text-[11px] text-[#B48A3E]">
                        Sílaba tônica destacada
                      </span>
                    </div>
                    <div
                      data-testid="phonetic-stress-preview"
                      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-sm text-[#334155] dark:text-[#CBD5E1]"
                    >
                      {result.phoneticWords.map((pw, idx) => (
                        <span key={`${pw.word}-${idx}`} className="inline-flex items-baseline">
                          {pw.syllables.map((syl, sIdx) => {
                            const isStressed = sIdx === pw.stressedIndex;
                            return (
                              <span key={`${syl}-${sIdx}`} className="inline-flex items-center">
                                <span
                                  className={
                                    isStressed
                                      ? 'border-b-2 border-[#B48A3E] font-semibold text-[#0F172A] dark:text-[#F8FAFC]'
                                      : 'text-[#64748B] dark:text-[#94A3B8]'
                                  }
                                >
                                  {isStressed ? syl.toUpperCase() : syl}
                                </span>
                                {sIdx < pw.syllables.length - 1 && (
                                  <span className="mx-0.5 text-[#CBD5E1] dark:text-[#475569]">·</span>
                                )}
                              </span>
                            );
                          })}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Variation Summary Note */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B] dark:border-[#1E293B] dark:text-[#94A3B8]">
                <span>
                  Registro ativo:{' '}
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                    {lexiconData.variacoes.find((v) => v.id === variation)?.nome}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">
                  {result.tokens.length} termos analisados
                </span>
              </div>
            </div>
          </div>

          {/* Quick Morphological Toolbar: Honorific Stacker + Quick Particles */}
          <div className="border-t border-[#E2E8F0] bg-[#F8F9FA] px-4 py-4 sm:px-6 dark:border-[#1E293B] dark:bg-[#0F172A]">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-center">
              {/* Interactive Honorific Stacker */}
              <div className="xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#B48A3E]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Empilhador de Honoríficos
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      (empilhamento antes do plural <code className="font-mono">-is</code>)
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {lexiconData.honorificos.map((h) => {
                    const active = stackedHonorifics.includes(h.sufixo);
                    return (
                      <button
                        key={h.sufixo}
                        type="button"
                        onClick={() => toggleHonorificChip(h.sufixo)}
                        aria-pressed={active}
                        title={h.descricao}
                        className={`min-h-[34px] rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#B48A3E] bg-[#0F172A] text-white dark:bg-[#B48A3E] dark:text-[#0F172A]'
                            : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#B48A3E] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1]'
                        }`}
                      >
                        <span className="font-mono font-semibold">{h.sufixo}</span>{' '}
                        <span className={active ? 'text-[#E2C07D] dark:text-[#0F172A]/80' : 'text-[#64748B] dark:text-[#94A3B8]'}>
                          ({h.rotulo})
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setStackPlural((p) => !p)}
                    aria-pressed={stackPlural}
                    className={`min-h-[34px] rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      stackPlural
                        ? 'border-[#B48A3E] bg-[#B48A3E]/15 text-[#7C5A1E] dark:text-[#E2C07D]'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#B48A3E] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]'
                    }`}
                  >
                    <span className="font-mono font-semibold">-is</span> (Plural)
                  </button>
                </div>

                {/* Live Stacked Preview Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-sm border border-[#E2E8F0] bg-white px-3 py-2 dark:border-[#1E293B] dark:bg-[#111827]">
                  <label htmlFor="stack-root-input" className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Raiz:
                  </label>
                  <input
                    id="stack-root-input"
                    type="text"
                    value={stackBaseRoot}
                    onChange={(e) => setStackBaseRoot(e.target.value)}
                    className="w-24 rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] px-2 py-1 font-serif text-sm text-[#0F172A] focus:border-[#B48A3E] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-white"
                  />
                  <span className="text-xs text-[#94A3B8]">→</span>
                  <span
                    data-testid="honorific-stack-preview"
                    className="font-serif text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {stackedPreview}
                  </span>
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleApplyStackedToInput}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-sm bg-[#0F172A] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer dark:bg-[#B48A3E] dark:text-[#0F172A]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Aplicar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStackedHonorifics([]);
                        setStackPlural(false);
                      }}
                      aria-label="Zerar pilha de honoríficos"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#E2E8F0] text-[#64748B] hover:border-[#B48A3E] hover:text-[#0F172A] cursor-pointer dark:border-[#334155] dark:text-[#94A3B8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick-Insert Particles */}
              <div className="border-t border-[#E2E8F0] pt-4 xl:col-span-5 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-5 dark:border-[#1E293B]">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#B48A3E]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Partículas Gramaticais Rápidas
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Clique para inserir diretamente na posição do cursor no texto de origem:
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {lexiconData.particulas.map((p) => (
                    <button
                      key={p.forma}
                      type="button"
                      onClick={() => insertAtCursor(p.forma, true)}
                      title={`${p.rotulo}: ${p.descricao}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#B48A3E] hover:bg-[#B48A3E]/10 whitespace-nowrap shrink-0 cursor-pointer dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F1F5F9]"
                    >
                      <span className="font-mono font-semibold text-[#B48A3E]">{p.forma}</span>
                      <span className="text-[#475569] dark:text-[#94A3B8]">{p.rotulo}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
