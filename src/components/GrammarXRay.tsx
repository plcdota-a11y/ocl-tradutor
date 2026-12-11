import { ChevronDown, ChevronUp, FileCode2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { OclTranslationResult, SyntacticSlot } from '../ocl/types';

interface GrammarXRayProps {
  visible: boolean;
  result: OclTranslationResult;
}

function slotBadgeStyle(slot: SyntacticSlot): string {
  switch (slot) {
    case 'Sujeito':
      return 'border-[#0F172A]/25 bg-[#0F172A]/8 text-[#0F172A] dark:border-[#94A3B8]/40 dark:bg-[#1E293B] dark:text-[#F8FAFC]';
    case 'Verbo':
      return 'border-[#B48A3E]/45 bg-[#B48A3E]/15 text-[#7C5A1E] dark:border-[#B48A3E]/60 dark:bg-[#B48A3E]/20 dark:text-[#E2C07D]';
    case 'Objeto':
      return 'border-[#1E40AF]/30 bg-[#1E40AF]/8 text-[#1E3A8A] dark:border-[#60A5FA]/40 dark:bg-[#1E3A8A]/30 dark:text-[#BFDBFE]';
    case 'Partícula':
      return 'border-[#0F766E]/30 bg-[#0F766E]/10 text-[#115E59] dark:border-[#2DD4BF]/40 dark:bg-[#134E4A]/40 dark:text-[#99F6E4]';
    default:
      return 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]';
  }
}

export function GrammarXRay({ visible, result }: GrammarXRayProps) {
  const [expanded, setExpanded] = useState(true);

  if (!visible) return null;

  return (
    <section aria-label="Raio-X Gramatical e Análise Fonética" className="pb-10">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div
          data-testid="grammar-xray-panel"
          className="overflow-hidden rounded-md border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E293B] dark:bg-[#111827]"
        >
          {/* Expandable Card Header */}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="flex min-h-[52px] w-full items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#F8F9FA] px-5 py-3 text-left cursor-pointer dark:border-[#1E293B] dark:bg-[#0F172A]"
          >
            <div className="flex flex-wrap items-center gap-3">
              <FileCode2 className="h-4 w-4 text-[#B48A3E] shrink-0" aria-hidden="true" />
              <span className="font-serif text-lg font-semibold text-[#0F172A] dark:text-white">
                Raio-X Gramatical &amp; Análise Fonética
              </span>
              <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                {result.tokens.length} termos · {result.appliedRuleSummary.length} regras acionadas
              </span>
            </div>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-[#64748B] shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B] shrink-0" aria-hidden="true" />
            )}
          </button>

          {expanded && (
            <div className="space-y-6 p-5 sm:p-6">
              {result.tokens.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                  Insira uma frase acima para inspecionar a estrutura sintática SVO, as regras
                  morfológicas da OCL e a análise de tonicidade fonética.
                </p>
              ) : (
                <>
                  {/* Global Active Rules Summary */}
                  {result.appliedRuleSummary.length > 0 && (
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Regras Normativas Acionadas na Frase
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {result.appliedRuleSummary.map((rule) => (
                          <span
                            key={rule}
                            className="inline-flex items-center rounded-sm border border-[#B48A3E]/35 bg-[#B48A3E]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#7C5A1E] dark:border-[#B48A3E]/50 dark:bg-[#B48A3E]/15 dark:text-[#E2C07D]"
                          >
                            {rule}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Token-by-Token Interlinear SVO Breakdown */}
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                      Decomposição Interlinear (Ordem SVO)
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {result.tokens.map((tok, idx) => (
                        <div
                          key={`${tok.source}-${idx}`}
                          className={`flex flex-col justify-between rounded-sm border p-3.5 ${
                            tok.isUncodified
                              ? 'border-amber-400/60 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-950/20'
                              : 'border-[#E2E8F0] bg-[#F8F9FA]/70 dark:border-[#1E293B] dark:bg-[#0B1120]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold ${slotBadgeStyle(
                                  tok.slot,
                                )}`}
                              >
                                {tok.slot}
                              </span>
                              <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                {tok.classe}
                              </span>
                            </div>

                            <div className="mt-2.5 flex items-baseline justify-between gap-2 border-b border-[#E2E8F0] pb-2 dark:border-[#1E293B]">
                              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                                {tok.source}
                              </span>
                              <span className="text-xs text-[#94A3B8]">→</span>
                              <span className="font-serif text-lg font-semibold text-[#0F172A] dark:text-white">
                                {tok.target}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {tok.rules.map((r, rIdx) => (
                              <span
                                key={`${r}-${rIdx}`}
                                className="rounded-sm bg-white px-2 py-0.5 font-mono text-[10px] text-[#334155] border border-[#E2E8F0] dark:border-[#334155] dark:bg-[#111827] dark:text-[#CBD5E1]"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Phonetic Breakdown Card */}
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] p-4 sm:p-5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4 text-[#B48A3E]" aria-hidden="true" />
                        <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-white">
                          Cartão de Análise Fonética e Tonicidade
                        </h3>
                      </div>
                      <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Iniciais fortes: P, S, R, TR, GE, Q · Vogais fechadas: I, U
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {result.phoneticWords.map((pw, idx) => (
                        <div
                          key={`${pw.word}-ph-${idx}`}
                          className="rounded-sm border border-[#E2E8F0] bg-white p-3 dark:border-[#1E293B] dark:bg-[#111827]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-medium text-[#0F172A] dark:text-white">
                              {pw.syllables.map((s, sIdx) => (
                                <span key={`${s}-${sIdx}`}>
                                  <span
                                    className={
                                      sIdx === pw.stressedIndex
                                        ? 'font-bold text-[#B48A3E] underline decoration-[#B48A3E]/60 underline-offset-4'
                                        : 'text-[#475569] dark:text-[#94A3B8]'
                                    }
                                  >
                                    {sIdx === pw.stressedIndex ? s.toUpperCase() : s}
                                  </span>
                                  {sIdx < pw.syllables.length - 1 ? '·' : ''}
                                </span>
                              ))}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-[#0F172A] bg-[#F1F5F9] px-1.5 py-0.5 rounded-sm dark:bg-[#1E293B] dark:text-[#CBD5E1]">
                              {pw.ruleCategory === 'initial-forte'
                                ? 'Inicial Forte'
                                : pw.ruleCategory === 'vogal-fechada'
                                  ? 'Vogal Fechada'
                                  : pw.ruleCategory === 'diacritico'
                                    ? 'Diacrítico'
                                    : 'Padrão OCL'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                            {pw.stressRule}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Visual Legend for Diacritics Present in the Phrase */}
                    <div className="mt-4 border-t border-[#E2E8F0] pt-4 dark:border-[#1E293B]">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Legenda Visual dos Diacríticos Presentes na Frase
                      </p>
                      {result.diacriticsLegend.length === 0 ? (
                        <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                          Nenhum diacrítico ativo nesta frase (variante simplificada ou vogais sem
                          marcação).
                        </p>
                      ) : (
                        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                          {result.diacriticsLegend.map((item) => (
                            <div
                              key={item.nome}
                              className="rounded-sm border border-[#E2E8F0] bg-white px-3 py-2.5 dark:border-[#1E293B] dark:bg-[#111827]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                                  {item.nome}
                                </span>
                                <span className="font-serif text-base font-semibold tracking-widest text-[#B48A3E]">
                                  {item.caracteresEncontrados.join(' ')}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                                {item.funcao}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
