import {
  AlertTriangle,
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { TRANSLATOR_SAMPLES } from '../linguistic/corpus';
import { translateText } from '../linguistic/translator';
import type { SavedTranslation, TranslationDirection } from '../linguistic/types';

interface TranslatorWorkbenchProps {
  sourceText: string;
  direction: TranslationDirection;
  onSourceChange: (value: string) => void;
  onDirectionChange: (dir: TranslationDirection) => void;
  savedItems: SavedTranslation[];
  onSaveTranslation: (item: Omit<SavedTranslation, 'id' | 'savedAt'>) => void;
  onDeleteSaved: (id: string) => void;
  onLoadSaved: (item: SavedTranslation) => void;
}

const LC_DIACRITICS = ['â', 'ê', 'î', 'ô', 'û', 'á', 'é', 'í', 'ó', 'ú'];

type InspectorTab = 'gloss' | 'rules' | 'notebook';

export function TranslatorWorkbench({
  sourceText,
  direction,
  onSourceChange,
  onDirectionChange,
  savedItems,
  onSaveTranslation,
  onDeleteSaved,
  onLoadSaved,
}: TranslatorWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('gloss');
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const result = useMemo(
    () => translateText(sourceText, direction),
    [sourceText, direction],
  );

  const handleInsertChar = (char: string) => {
    const el = textareaRef.current;
    if (!el) {
      onSourceChange(sourceText + char);
      return;
    }
    const start = el.selectionStart ?? sourceText.length;
    const end = el.selectionEnd ?? sourceText.length;
    const next = sourceText.slice(0, start) + char + sourceText.slice(end);
    onSourceChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + char.length, start + char.length);
    });
  };

  const handleSwapDirection = () => {
    const nextDir: TranslationDirection = direction === 'lc-to-pt' ? 'pt-to-lc' : 'lc-to-pt';
    const nextInput = result.translatedText.replace(/\[|\]/g, '');
    onDirectionChange(nextDir);
    if (nextInput.trim()) {
      onSourceChange(nextInput);
    }
  };

  const handleCopy = async () => {
    if (!result.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSave = () => {
    if (!sourceText.trim() || !result.translatedText.trim()) return;
    onSaveTranslation({
      direction,
      sourceText: sourceText.trim(),
      translatedText: result.translatedText.trim(),
      ipa: result.ipaTranscription,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const sourceLangLabel =
    direction === 'lc-to-pt' ? 'Lyric-Carnenian (LC)' : 'Brazilian Portuguese (PT-BR)';
  const targetLangLabel =
    direction === 'lc-to-pt' ? 'Brazilian Portuguese (PT-BR)' : 'Lyric-Carnenian (LC)';

  return (
    <section id="translator" className="scroll-mt-20 border-b border-[#DED8CE] py-14 lg:py-20">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#57524B]">
              01 · Deterministic Translation Instrument
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1A17] sm:text-4xl">
              Rule-Based LC ↔ PT-BR Translator
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-[#57524B]">
            Every output is derived deterministically from the codified lexicon and 11 morphological
            and syntactic transfer rules of Standard CLO-STD-04, with full interlinear glossing and
            rule traceability.
          </p>
        </div>

        {/* Main Workbench Sheet (Single Elevation, Hairline Structure) */}
        <div className="mt-8 border border-[#DED8CE] bg-white">
          {/* Top Control Bar */}
          <div className="flex flex-col gap-4 border-b border-[#DED8CE] bg-[#F8F6F1]/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Direction Segmented Control */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Translation direction"
                className="inline-flex border border-[#DED8CE] bg-[#EFECE5] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onDirectionChange('lc-to-pt')}
                  aria-pressed={direction === 'lc-to-pt'}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    direction === 'lc-to-pt'
                      ? 'bg-[#1B365D] text-white'
                      : 'text-[#57524B] hover:text-[#1C1A17]'
                  }`}
                >
                  LC → PT-BR
                </button>
                <button
                  type="button"
                  onClick={() => onDirectionChange('pt-to-lc')}
                  aria-pressed={direction === 'pt-to-lc'}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    direction === 'pt-to-lc'
                      ? 'bg-[#1B365D] text-white'
                      : 'text-[#57524B] hover:text-[#1C1A17]'
                  }`}
                >
                  PT-BR → LC
                </button>
              </div>

              <button
                type="button"
                onClick={handleSwapDirection}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#DED8CE] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1A17] transition-colors hover:border-[#1B365D] hover:text-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Swap</span>
              </button>
            </div>

            {/* Curated Sample Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#78716A]">Canonical specimens:</span>
              {TRANSLATOR_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    onDirectionChange('lc-to-pt');
                    onSourceChange(sample.lcText);
                  }}
                  className="min-h-[36px] border border-[#DED8CE] bg-white px-2.5 py-1 text-xs font-medium text-[#1C1A17] transition-colors hover:border-[#1B365D] hover:text-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dual Pane Editor & Output */}
          <div className="grid grid-cols-1 divide-y divide-[#DED8CE] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Source Input Pane */}
            <div className="flex flex-col p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="clo-source-textarea"
                  className="text-xs font-semibold tracking-wide text-[#1C1A17]"
                >
                  Source · {sourceLangLabel}
                </label>
                <div className="flex items-center gap-3 text-xs text-[#78716A] font-mono tabular-nums">
                  <span>{result.tokenCount} tokens</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.coveragePercent}% codified</span>
                </div>
              </div>

              <textarea
                id="clo-source-textarea"
                ref={textareaRef}
                rows={5}
                value={sourceText}
                onChange={(e) => onSourceChange(e.target.value)}
                placeholder={
                  direction === 'lc-to-pt'
                    ? 'Enter Lyric-Carnenian text (e.g., Ên el âlta sôlva mîri nôvaor.)'
                    : 'Digite uma frase em Português do Brasil (ex.: Eu contemplo a estrela alta na noite.)'
                }
                className="mt-3 w-full flex-1 resize-y border border-[#DED8CE] bg-[#F8F6F1]/50 p-4 font-serif text-xl leading-relaxed text-[#1C1A17] placeholder:text-[#78716A]/70 focus:border-[#1B365D] focus:bg-white focus:outline-none sm:text-[1.35rem]"
              />

              {/* Diacritic Helper & Clear Control */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1" aria-label="Lyric-Carnenian diacritic keys">
                  <span className="mr-1.5 text-xs text-[#78716A]">Diacritics:</span>
                  {LC_DIACRITICS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => handleInsertChar(ch)}
                      aria-label={`Insert character ${ch}`}
                      className="inline-flex h-8 w-8 items-center justify-center border border-[#DED8CE] bg-[#F8F6F1] font-serif text-sm font-medium text-[#1C1A17] transition-colors hover:border-[#1B365D] hover:bg-white hover:text-[#1B365D] cursor-pointer"
                    >
                      {ch}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onSourceChange('')}
                  disabled={!sourceText}
                  className="inline-flex min-h-[36px] items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#57524B] transition-colors hover:text-[#8C3B2B] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Input</span>
                </button>
              </div>
            </div>

            {/* Deterministic Output Pane */}
            <div className="flex flex-col justify-between bg-[#FBF9F5] p-5 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold tracking-wide text-[#1B365D]">
                    Normative Output · {targetLangLabel}
                  </span>
                  <span className="font-mono text-xs text-[#78716A] tabular-nums">
                    {result.rulesApplied.length} rules applied
                  </span>
                </div>

                <div
                  data-testid="translation-output"
                  aria-live="polite"
                  className="mt-3 min-h-[156px] border border-[#DED8CE]/80 bg-white p-4"
                >
                  {result.translatedText ? (
                    <p className="whitespace-pre-line font-serif text-xl leading-relaxed text-[#1C1A17] sm:text-[1.35rem]">
                      {result.translatedText}
                    </p>
                  ) : (
                    <p className="font-serif text-lg italic text-[#78716A]">
                      Enter Lyric-Carnenian text or select a canonical specimen above to generate a
                      deterministic Brazilian Portuguese rendering.
                    </p>
                  )}
                </div>

                {/* Phonetic IPA Line */}
                {result.ipaTranscription && (
                  <div className="mt-3 border-t border-[#DED8CE]/70 pt-3">
                    <span className="text-xs font-medium text-[#78716A]">
                      LC Phonetic Transcription (IPA):{' '}
                    </span>
                    <span
                      data-testid="ipa-output"
                      className="font-mono text-xs text-[#1C1A17] break-words"
                    >
                      {result.ipaTranscription}
                    </span>
                  </div>
                )}

                {/* Uncodified Token Warning (Explicit Icon + Text, not hue-only) */}
                {result.uncodifiedTokens.length > 0 && (
                  <div
                    role="status"
                    className="mt-3 flex items-start gap-2.5 border border-[#8C3B2B]/35 bg-[#8C3B2B]/5 px-3.5 py-2.5 text-xs text-[#8C3B2B]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>
                      <strong>Uncodified tokens preserved verbatim:</strong>{' '}
                      <span className="font-mono">{result.uncodifiedTokens.join(', ')}</span>. Not
                      registered in Normative Standard CLO-STD-04; consult the lexicon below.
                    </p>
                  </div>
                )}
              </div>

              {/* Output Utility Actions */}
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!result.translatedText}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#DED8CE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1A17] transition-colors hover:border-[#1B365D] hover:text-[#1B365D] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1B365D]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Output</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!result.translatedText}
                  className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#1B365D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132847] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {justSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Saved to Notebook</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Translation</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Analytical Inspection Tabs: Interlinear Gloss | Rule Trace | Saved Notebook */}
          <div className="border-t border-[#DED8CE]">
            <div
              role="tablist"
              aria-label="Linguistic analysis views"
              className="flex flex-wrap items-center gap-1 border-b border-[#DED8CE] bg-[#F8F6F1]/70 px-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'gloss'}
                onClick={() => setActiveTab('gloss')}
                className={`relative min-h-[44px] px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'gloss'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                Interlinear Gloss ({result.glosses.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'rules'}
                onClick={() => setActiveTab('rules')}
                className={`relative min-h-[44px] px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'rules'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                Deterministic Rule Trace ({result.rulesApplied.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'notebook'}
                onClick={() => setActiveTab('notebook')}
                className={`relative min-h-[44px] px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'notebook'
                    ? 'text-[#1B365D] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#1B365D]'
                    : 'text-[#57524B] hover:text-[#1C1A17]'
                }`}
              >
                Saved Notebook ({savedItems.length})
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {activeTab === 'gloss' && (
                <div>
                  {result.glosses.length === 0 ? (
                    <p className="text-sm text-[#78716A]">
                      No tokens analyzed yet. Enter text above to view token-by-token morphological
                      alignment.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#DED8CE] text-xs font-semibold text-[#57524B]">
                            <th className="py-2 pr-4">Surface Token</th>
                            <th className="py-2 pr-4">Codified Root</th>
                            <th className="py-2 pr-4">Morphology</th>
                            <th className="py-2 pr-4">IPA</th>
                            <th className="py-2">Target Rendering</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DED8CE]/60">
                          {result.glosses.map((g, idx) => (
                            <tr
                              key={`${g.source}-${idx}`}
                              className={g.isUncodified ? 'bg-[#8C3B2B]/5' : ''}
                            >
                              <td className="py-2.5 pr-4 font-serif text-base font-medium text-[#1C1A17]">
                                {g.source}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-[#57524B]">
                                {g.normalizedRoot}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-[#1B365D]">
                                {g.morphology}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-[#78716A]">
                                /{g.ipa}/
                              </td>
                              <td
                                className={`py-2.5 font-medium ${
                                  g.isUncodified ? 'text-[#8C3B2B]' : 'text-[#1C1A17]'
                                }`}
                              >
                                {g.target}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rules' && (
                <div>
                  {result.rulesApplied.length === 0 ? (
                    <p className="text-sm text-[#78716A]">
                      No grammatical transformations fired for the current input.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#DED8CE] text-xs font-semibold text-[#57524B]">
                            <th className="py-2 pr-4">Rule Code</th>
                            <th className="py-2 pr-4">Rule Name</th>
                            <th className="py-2 pr-4">Transformation</th>
                            <th className="py-2">Normative Explanation</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DED8CE]/60">
                          {result.rulesApplied.map((rule, idx) => (
                            <tr key={`${rule.ruleId}-${idx}`}>
                              <td className="py-2.5 pr-4 font-mono text-xs font-medium text-[#8C3B2B] whitespace-nowrap">
                                {rule.ruleId}
                              </td>
                              <td className="py-2.5 pr-4 font-medium text-[#1C1A17] whitespace-nowrap">
                                {rule.ruleName}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-[#1B365D]">
                                {rule.sourceSegment} → {rule.outputSegment}
                              </td>
                              <td className="py-2.5 text-xs leading-relaxed text-[#57524B]">
                                {rule.explanation}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'notebook' && (
                <div data-testid="saved-notebook-list">
                  {savedItems.length === 0 ? (
                    <p className="text-sm text-[#78716A]">
                      Your local scholar notebook is empty. Click &ldquo;Save Translation&rdquo;
                      above to archive verified passages for later inspection.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#DED8CE]">
                      {savedItems.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs text-[#78716A]">
                              <span>
                                {item.direction === 'lc-to-pt' ? 'LC → PT-BR' : 'PT-BR → LC'}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">{item.savedAt}</span>
                            </div>
                            <p className="mt-1.5 font-serif text-base font-medium text-[#1C1A17] whitespace-pre-line">
                              {item.sourceText}
                            </p>
                            <p className="mt-1 font-serif text-base italic text-[#57524B] whitespace-pre-line">
                              {item.translatedText}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onLoadSaved(item)}
                              className="min-h-[36px] border border-[#DED8CE] bg-[#F8F6F1] px-3 py-1.5 text-xs font-medium text-[#1C1A17] transition-colors hover:border-[#1B365D] hover:text-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove saved translation "${item.sourceText.slice(0, 24)}"`}
                              onClick={() => onDeleteSaved(item.id)}
                              className="inline-flex h-9 w-9 items-center justify-center border border-[#DED8CE] text-[#57524B] transition-colors hover:border-[#8C3B2B] hover:text-[#8C3B2B] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
