import type {
  AnalyzedToken,
  DiacriticLegendItem,
  LexiconEntry,
  LinguisticVariationId,
  OclLexiconData,
  OclTranslationResult,
  SyllablePhonetics,
  SyntacticSlot,
  TranslationDirection,
} from './types';

const VOWELS = 'aeiouáéíóúàèìòùäëïöüāēīōūâêîôûãõ';
const CLOSED_VOWELS_RE = /[iīïìíîuūüùúû]/i;
const ACUTE_RE = /[áéíóú]/i;
const MACRON_SET = new Set(['ā', 'ē', 'ī', 'ō', 'ū', 'Ā', 'Ē', 'Ī', 'Ō', 'Ū']);
const TREMA_SET = new Set(['ä', 'ë', 'ï', 'ö', 'ü', 'Ä', 'Ë', 'Ï', 'Ö', 'Ü']);
const GRAVE_SET = new Set(['à', 'è', 'ì', 'ò', 'ù', 'À', 'È', 'Ì', 'Ò', 'Ù']);
const AGUDO_SET = new Set(['á', 'é', 'í', 'ó', 'ú', 'Á', 'É', 'Í', 'Ó', 'Ú']);

export const HONORIFIC_ORDER = ['-ma', '-rê', '-li', '-jo', '-nu', '-k'] as const;

export function stripDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatClassePt(classe: LexiconEntry['classe']): string {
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

export function buildHonorificWord(
  root: string,
  honorifics: string[],
  plural: boolean,
  compact = false,
): string {
  const cleanRoot = root.trim() || 'kárnen';
  const suffixParts = honorifics.map((h) => h.replace(/^-/, ''));
  if (plural) {
    suffixParts.push('is');
  }
  if (suffixParts.length === 0) return cleanRoot;
  return compact
    ? `${cleanRoot}${suffixParts.join('')}`
    : `${cleanRoot}-${suffixParts.join('-')}`;
}

export function syllabifyLC(rawWord: string): string[] {
  const cleaned = rawWord.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ]+|[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+$/g, '');
  if (!cleaned) return [];

  // Respect explicit morpheme hyphens first, then syllabify each morpheme
  const morphemes = cleaned.split('-').filter(Boolean);
  const allSyllables: string[] = [];

  for (const morph of morphemes) {
    const chars = Array.from(morph);
    const vowelIndices: number[] = [];
    for (let i = 0; i < chars.length; i++) {
      if (VOWELS.includes(chars[i].toLowerCase())) {
        vowelIndices.push(i);
      }
    }
    if (vowelIndices.length <= 1) {
      allSyllables.push(morph);
      continue;
    }

    let start = 0;
    for (let v = 0; v < vowelIndices.length - 1; v++) {
      const currV = vowelIndices[v];
      const nextV = vowelIndices[v + 1];
      const gap = nextV - currV - 1;

      let cut = currV + 1;
      if (gap === 0) {
        // Hiatus if trema present, otherwise keep diphthong together
        const pair = chars[currV] + chars[nextV];
        if (/[äëïöü]/i.test(pair)) {
          cut = currV + 1;
        } else {
          continue;
        }
      } else if (gap === 1) {
        cut = currV + 1;
      } else {
        const cluster = chars.slice(currV + 1, nextV).join('').toLowerCase();
        if (cluster === 'tr' || cluster === 'pr' || cluster === 'kr' || cluster === 'dr' || cluster === 'fl' || cluster === 'kl') {
          cut = currV + 1;
        } else {
          cut = currV + 2;
        }
      }
      allSyllables.push(chars.slice(start, cut).join(''));
      start = cut;
    }
    if (start < chars.length) {
      allSyllables.push(chars.slice(start).join(''));
    }
  }

  return allSyllables.length > 0 ? allSyllables : [cleaned];
}

export function analyzeWordPhonetics(word: string): SyllablePhonetics {
  const syllables = syllabifyLC(word);
  if (syllables.length <= 1) {
    const bare = stripDiacritics(word);
    const hasStrongInitial = /^(tr|ge|[psrq])/.test(bare);
    return {
      word,
      syllables: syllables.length ? syllables : [word],
      stressedIndex: 0,
      stressRule: hasStrongInitial
        ? 'Inicial forte (P, S, R, TR, GE, Q) confirma tonicidade na sílaba inicial'
        : CLOSED_VOWELS_RE.test(word)
          ? 'Vogal fechada (I, U) define núcleo tônico monossilábico'
          : 'Tonicidade canônica monossilábica (Padrão OCL)',
      ruleCategory: hasStrongInitial
        ? 'initial-forte'
        : CLOSED_VOWELS_RE.test(word)
          ? 'vogal-fechada'
          : 'padrao',
    };
  }

  // 1. Explicit acute accent overrides default stress
  const acuteIdx = syllables.findIndex((s) => ACUTE_RE.test(s));
  if (acuteIdx !== -1) {
    return {
      word,
      syllables,
      stressedIndex: acuteIdx,
      stressRule: 'Diacrítico agudo explícito fixa a sílaba tônica primária',
      ruleCategory: 'diacritico',
    };
  }

  // 2. Strong initial onset rule: P, S, R, TR, GE, Q attract tonic stress to the first syllable
  const firstBare = stripDiacritics(syllables[0]);
  const strongInitialMatch = firstBare.match(/^(tr|ge|[psrq])/);
  if (strongInitialMatch) {
    return {
      word,
      syllables,
      stressedIndex: 0,
      stressRule: `Inicial forte (${strongInitialMatch[0].toUpperCase()} ∈ {P, S, R, TR, GE, Q}) atrai a tonicidade para a 1ª sílaba`,
      ruleCategory: 'initial-forte',
    };
  }

  // 3. Closed vowels (I, U) modulation rule
  const closedIdx = syllables.findIndex((s) => CLOSED_VOWELS_RE.test(s));
  if (closedIdx !== -1) {
    return {
      word,
      syllables,
      stressedIndex: closedIdx,
      stressRule: 'Vogal fechada (I, U) eleva a tensão articulatória e atrai a tonicidade',
      ruleCategory: 'vogal-fechada',
    };
  }

  // 4. Default OCL paroxytone cadence
  return {
    word,
    syllables,
    stressedIndex: Math.max(0, syllables.length - 2),
    stressRule: 'Regra paroxítona padrão (Padrão OCL) sobre vogais abertas',
    ruleCategory: 'padrao',
  };
}

export function extractDiacriticsLegend(lcText: string): DiacriticLegendItem[] {
  const foundMacron = new Set<string>();
  const foundTrema = new Set<string>();
  const foundGrave = new Set<string>();
  const foundAgudo = new Set<string>();

  for (const ch of Array.from(lcText)) {
    if (MACRON_SET.has(ch)) foundMacron.add(ch.toLowerCase());
    if (TREMA_SET.has(ch)) foundTrema.add(ch.toLowerCase());
    if (GRAVE_SET.has(ch)) foundGrave.add(ch.toLowerCase());
    if (AGUDO_SET.has(ch)) foundAgudo.add(ch.toLowerCase());
  }

  const legend: DiacriticLegendItem[] = [];
  if (foundMacron.size > 0) {
    legend.push({
      nome: 'Mácron',
      caracteresEncontrados: Array.from(foundMacron),
      funcao: 'Alongamento vocálico sustentado e cadência poética',
    });
  }
  if (foundTrema.size > 0) {
    legend.push({
      nome: 'Trema',
      caracteresEncontrados: Array.from(foundTrema),
      funcao: 'Hiato vocálico explícito e abertura arcaica',
    });
  }
  if (foundGrave.size > 0) {
    legend.push({
      nome: 'Grave',
      caracteresEncontrados: Array.from(foundGrave),
      funcao: 'Inflexão tonal secundária em partículas e conectivos',
    });
  }
  if (foundAgudo.size > 0) {
    legend.push({
      nome: 'Agudo',
      caracteresEncontrados: Array.from(foundAgudo),
      funcao: 'Marcação obrigatória de sílaba tônica primária',
    });
  }

  return legend;
}

function applyVariationToLC(
  baseLc: string,
  entry: LexiconEntry | undefined,
  variation: LinguisticVariationId,
): { form: string; ruleTag?: string } {
  if (variation === 'lirico') {
    const form = entry?.lcLirico ?? baseLc.replace(/a$/, 'ā').replace(/e$/, 'ē').replace(/o$/, 'ō');
    return { form, ruleTag: 'Variação: Registro Lírico (alongamento mácron)' };
  }
  if (variation === 'arcaico') {
    const form = entry?.lcArcaico ?? baseLc.replace(/ō/, 'ö').replace(/ē/, 'ë');
    return { form, ruleTag: 'Variação: Variante Arcaica (trema clássico)' };
  }
  if (variation === 'coloquial') {
    const form = baseLc
      .replace(/[āà]/g, 'a')
      .replace(/[ēè]/g, 'e')
      .replace(/[īì]/g, 'i')
      .replace(/[ōò]/g, 'o')
      .replace(/[ūù]/g, 'u');
    return { form, ruleTag: 'Variação: Coloquial (simplificação diacrítica)' };
  }
  return { form: baseLc };
}

function matchCase(source: string, output: string): string {
  if (!output) return output;
  if (source[0] && source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return output[0].toUpperCase() + output.slice(1);
  }
  return output;
}

function expandPtContractions(tokens: string[]): string[] {
  const map: Record<string, [string, string]> = {
    na: ['em', 'a'],
    no: ['em', 'o'],
    nas: ['em', 'as'],
    nos: ['em', 'os'],
    da: ['de', 'a'],
    do: ['de', 'o'],
    das: ['de', 'as'],
    dos: ['de', 'os'],
    pela: ['por', 'a'],
    pelo: ['por', 'o'],
  };
  const out: string[] = [];
  for (const t of tokens) {
    const hit = map[t.toLowerCase()];
    if (hit) {
      out.push(matchCase(t, hit[0]), hit[1]);
    } else {
      out.push(t);
    }
  }
  return out;
}

function translatePtToLc(
  sourceText: string,
  variation: LinguisticVariationId,
  data: OclLexiconData,
): OclTranslationResult {
  const analyzedTokens: AnalyzedToken[] = [];
  const appliedRulesSet = new Set<string>();

  if (!sourceText.trim()) {
    return {
      direction: 'pt-to-lc',
      variation,
      sourceText,
      translatedText: '',
      lcText: '',
      tokens: [],
      phoneticWords: [],
      diacriticsLegend: [],
      appliedRuleSummary: [],
    };
  }

  // Build deterministic PT lookup maps from JSON
  const nounMap = new Map<string, { entry: LexiconEntry; plural: boolean }>();
  const verbMap = new Map<string, { entry: LexiconEntry; tense: 'pres' | 'pass' | 'fut' }>();
  const adjMap = new Map<string, LexiconEntry>();
  const otherMap = new Map<string, LexiconEntry>();

  for (const entry of data.lexico) {
    if (entry.classe === 'substantivo') {
      nounMap.set(entry.pt.toLowerCase(), { entry, plural: false });
      if (entry.ptPl) nounMap.set(entry.ptPl.toLowerCase(), { entry, plural: true });
    } else if (entry.classe === 'verbo') {
      verbMap.set(entry.pt.toLowerCase(), { entry, tense: 'pres' });
      if (entry.ptFormas) {
        for (const f of entry.ptFormas.pres) verbMap.set(f.toLowerCase(), { entry, tense: 'pres' });
        for (const f of entry.ptFormas.pass) verbMap.set(f.toLowerCase(), { entry, tense: 'pass' });
        for (const f of entry.ptFormas.fut) verbMap.set(f.toLowerCase(), { entry, tense: 'fut' });
      }
    } else if (entry.classe === 'adjetivo') {
      adjMap.set(entry.pt.toLowerCase(), entry);
      adjMap.set(`${entry.pt.toLowerCase()}s`, entry);
      if (entry.ptFem) {
        adjMap.set(entry.ptFem.toLowerCase(), entry);
        adjMap.set(`${entry.ptFem.toLowerCase()}s`, entry);
      }
    } else {
      otherMap.set(entry.pt.toLowerCase(), entry);
    }
  }

  const lines = sourceText.split('\n');
  const translatedLines = lines.map((line) => {
    if (!line.trim()) return '';
    const segments = line.match(/[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+|[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ\s-]+|\s+/g) ?? [];
    const wordTokens: string[] = [];
    const outputChunks: string[] = [];

    const flushClause = () => {
      if (wordTokens.length === 0) return;
      const expanded = expandPtContractions(wordTokens);
      let seenVerb = false;
      const clauseOut: string[] = [];

      for (let i = 0; i < expanded.length; i++) {
        const raw = expanded[i];
        const lower = raw.toLowerCase();

        // Preserve already-LC particles inserted by user (an, Ink, Mö, Ha, Hena-)
        if (['an', 'ink', 'mö', 'ha', 'hena-'].includes(lower) || raw.startsWith('Hena-')) {
          const rules = [`Partícula OCL preservada: ${raw}`];
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(raw);
          analyzedTokens.push({
            source: raw,
            target: raw,
            lcForm: raw,
            slot: 'Partícula',
            classe: 'Partícula',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        // Artigos definidos e indefinidos do português -> Pe / Te / Ne / Ni / Un / Han
        if (['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas'].includes(lower)) {
          const nextWord = expanded[i + 1];
          const nextNoun = nextWord ? nounMap.get(nextWord.toLowerCase()) : undefined;
          const isIndef = ['um', 'uma', 'uns', 'umas'].includes(lower);
          const isPl = ['os', 'as', 'uns', 'umas'].includes(lower);

          let articleLc: string;
          let classeLabel: string;
          let rules: string[];
          let isNature = false;

          if (isIndef) {
            articleLc = isPl ? 'Han' : 'Un';
            classeLabel = 'Artigo Indefinido';
            rules = [`Artigo indefinido OCL: ${articleLc}`];
          } else if (nextNoun?.entry.natureza) {
            articleLc = 'Ni';
            classeLabel = 'Artigo Neutro';
            rules = ['Regra da Natureza: Neutro Ni'];
            isNature = true;
          } else if (isPl) {
            articleLc = 'Ne';
            classeLabel = 'Artigo Definido';
            rules = ['Artigo definido plural: Ne'];
          } else {
            const isFem = nextNoun?.entry.generoPt
              ? nextNoun.entry.generoPt === 'f'
              : lower === 'a';
            articleLc = isFem ? 'Te' : 'Pe';
            classeLabel = 'Artigo Definido';
            rules = [`Artigo definido ${isFem ? 'feminino' : 'masculino'}: ${articleLc}`];
          }

          const finalArticle = matchCase(raw, articleLc.toLowerCase());
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalArticle);
          analyzedTokens.push({
            source: raw,
            target: finalArticle,
            lcForm: finalArticle,
            slot: 'Partícula',
            classe: classeLabel,
            rules,
            honorificsApplied: [],
            isPlural: isPl,
            isNature,
            phonetics: analyzeWordPhonetics(finalArticle),
          });
          continue;
        }

        // Preposição "com" + pronome -> formas fundidas com Hena- (com substantivo, segue como preposição livre Hena)
        if (lower === 'com' && expanded[i + 1]) {
          const nextW = expanded[i + 1];
          const comPronomeMap: Record<string, string> = {
            mim: 'Henani',
            ti: 'Henanti',
            voce: 'Henanti',
            você: 'Henanti',
            ele: 'Henanofi',
            ela: 'Henanasi',
            si: 'Henasui',
            nos: 'Henanoni',
            nós: 'Henanoni',
            vos: 'Henauri',
            vós: 'Henauri',
            eles: 'Henanaei',
            elas: 'Henanaei',
          };
          const fused = comPronomeMap[nextW.toLowerCase()];
          if (fused) {
            const finalForm = matchCase(raw, fused.toLowerCase());
            const rules = ['Partícula Companhia: Hena- + pronome oblíquo'];
            rules.forEach((r) => appliedRulesSet.add(r));
            clauseOut.push(finalForm);
            analyzedTokens.push({
              source: `${raw} ${nextW}`,
              target: finalForm,
              lcForm: finalForm,
              slot: seenVerb ? 'Objeto' : 'Modificador',
              classe: 'Pronome (Companhia)',
              rules,
              honorificsApplied: [],
              isPlural: ['nos', 'nós', 'vos', 'vós', 'eles', 'elas'].includes(nextW.toLowerCase()),
              isNature: false,
              phonetics: analyzeWordPhonetics(finalForm),
            });
            i++;
            continue;
          }
        }

        // Check Verb
        const verbHit = verbMap.get(lower);
        if (verbHit) {
          seenVerb = true;
          const varied = applyVariationToLC(verbHit.entry.lc, verbHit.entry, variation);
          let lcVerb = varied.form;
          const rules: string[] = ['Ordem SVO: Núcleo Verbal'];
          if (verbHit.tense === 'pass') {
            lcVerb =
              lcVerb.length > 2 && /a$/i.test(lcVerb)
                ? `${lcVerb.slice(0, -1)}em`
                : `${lcVerb}em`;
            rules.push('Tempo: Passado -em');
          } else if (verbHit.tense === 'fut') {
            lcVerb = `${lcVerb}ra`;
            rules.push('Tempo: Futuro -ra');
          } else {
            rules.push('Tempo: Presente absoluto');
          }
          if (varied.ruleTag) rules.push(varied.ruleTag);
          const finalForm = matchCase(raw, lcVerb);
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: raw,
            target: finalForm,
            lcForm: finalForm,
            slot: 'Verbo',
            classe: 'Verbo',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(finalForm),
          });
          continue;
        }

        // Check Noun (also supports user-appended honorifics like "mestre-jo" or "canção-ma-is")
        const [rawRoot, ...manualParts] = raw.split('-');
        const nounHit = nounMap.get(rawRoot.toLowerCase());
        if (nounHit) {
          const slot: SyntacticSlot = seenVerb ? 'Objeto' : 'Sujeito';
          const varied = applyVariationToLC(nounHit.entry.lc, nounHit.entry, variation);
          const honorificsApplied: string[] = [];
          let isPlural = nounHit.plural;

          for (const part of manualParts) {
            const pLower = `-${part.toLowerCase()}`;
            if (pLower === '-is') {
              isPlural = true;
            } else if ((HONORIFIC_ORDER as readonly string[]).includes(pLower)) {
              honorificsApplied.push(pLower);
            }
          }

          // Automatic institutional honorific on "mestre" in Padrão/Lírico if none manually supplied
          if (
            honorificsApplied.length === 0 &&
            nounHit.entry.honorificoSugerido &&
            variation !== 'coloquial'
          ) {
            honorificsApplied.push(nounHit.entry.honorificoSugerido);
          }

          const built = buildHonorificWord(
            varied.form,
            honorificsApplied,
            isPlural,
            variation === 'coloquial',
          );
          const finalForm = matchCase(raw, built);
          const rules: string[] = [`Desambiguação SVO (${slot})`];
          if (nounHit.entry.natureza) {
            rules.push('Regra da Natureza: Neutro Ni/Sen');
          }
          if (honorificsApplied.length > 0) {
            rules.push(`Trava por Honorífico (${honorificsApplied.join('')})`);
          }
          if (isPlural) {
            rules.push('Plural nominal: -is (pós-honorífico)');
          }
          if (varied.ruleTag) rules.push(varied.ruleTag);
          rules.forEach((r) => appliedRulesSet.add(r));

          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: raw,
            target: finalForm,
            lcForm: finalForm,
            slot,
            classe: 'Substantivo',
            rules,
            honorificsApplied,
            isPlural,
            isNature: Boolean(nounHit.entry.natureza),
            phonetics: analyzeWordPhonetics(finalForm),
          });
          continue;
        }

        // Check Adjective
        const adjHit = adjMap.get(lower);
        if (adjHit) {
          const varied = applyVariationToLC(adjHit.lc, adjHit, variation);
          const finalForm = matchCase(raw, varied.form);
          const rules = ['Modificador adjetival invariável'];
          if (varied.ruleTag) rules.push(varied.ruleTag);
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: raw,
            target: finalForm,
            lcForm: finalForm,
            slot: 'Modificador',
            classe: 'Adjetivo',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(finalForm),
          });
          continue;
        }

        // Check Pronoun / Preposition / Conjunction / Particle / Adverb
        const otherHit = otherMap.get(lower);
        if (otherHit) {
          const varied = applyVariationToLC(otherHit.lc, otherHit, variation);
          const finalForm = matchCase(raw, varied.form);
          const slot: SyntacticSlot =
            otherHit.classe === 'pronome'
              ? seenVerb
                ? 'Objeto'
                : 'Sujeito'
              : otherHit.classe === 'particula'
                ? 'Partícula'
                : 'Modificador';
          const rules: string[] = [];
          const classeLabel = formatClassePt(otherHit.classe);
          if (otherHit.lc === 'an') {
            rules.push('Partícula de Negação: an');
          } else if (otherHit.classe === 'pronome') {
            rules.push(`Desambiguação SVO (${slot})`);
          } else {
            rules.push(`Conectivo normativo (${classeLabel})`);
          }
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: raw,
            target: finalForm,
            lcForm: finalForm,
            slot,
            classe: classeLabel,
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(finalForm),
          });
          continue;
        }

        // Uncodified token
        const fallback = `[${raw}]`;
        const rules = ['Termo fora do léxico JSON v1.0'];
        rules.forEach((r) => appliedRulesSet.add(r));
        clauseOut.push(fallback);
        analyzedTokens.push({
          source: raw,
          target: fallback,
          lcForm: raw,
          slot: seenVerb ? 'Objeto' : 'Modificador',
          classe: 'Não codificado',
          rules,
          honorificsApplied: [],
          isPlural: false,
          isNature: false,
          isUncodified: true,
          phonetics: analyzeWordPhonetics(raw),
        });
      }

      // Archaic variation adds ceremonial Ha if not present on opening clause
      if (
        variation === 'arcaico' &&
        clauseOut.length > 0 &&
        clauseOut[0].toLowerCase() !== 'ha' &&
        analyzedTokens.length <= expanded.length + 1
      ) {
        clauseOut.unshift('Ha');
        appliedRulesSet.add('Variação: Variante Arcaica (vocativo inicial Ha)');
      }

      outputChunks.push(clauseOut.join(' '));
      wordTokens.length = 0;
    };

    for (const seg of segments) {
      if (/^[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+$/.test(seg) && seg !== '-') {
        wordTokens.push(seg);
      } else if (/^\s+$/.test(seg)) {
        if (wordTokens.length === 0 && outputChunks.length > 0 && !outputChunks[outputChunks.length - 1].endsWith(' ')) {
          outputChunks.push(' ');
        }
      } else {
        flushClause();
        outputChunks.push(seg);
      }
    }
    flushClause();
    return outputChunks.join('').replace(/\s+([.,!?;:])/g, '$1').trim();
  });

  const lcOutput = translatedLines.join('\n');
  const phoneticWords = analyzedTokens
    .filter((t) => !t.isUncodified)
    .map((t) => t.phonetics);

  return {
    direction: 'pt-to-lc',
    variation,
    sourceText,
    translatedText: lcOutput,
    lcText: lcOutput,
    tokens: analyzedTokens,
    phoneticWords,
    diacriticsLegend: extractDiacriticsLegend(lcOutput),
    appliedRuleSummary: Array.from(appliedRulesSet),
  };
}

function translateLcToPt(
  sourceText: string,
  variation: LinguisticVariationId,
  data: OclLexiconData,
): OclTranslationResult {
  const analyzedTokens: AnalyzedToken[] = [];
  const appliedRulesSet = new Set<string>();

  if (!sourceText.trim()) {
    return {
      direction: 'lc-to-pt',
      variation,
      sourceText,
      translatedText: '',
      lcText: '',
      tokens: [],
      phoneticWords: [],
      diacriticsLegend: [],
      appliedRuleSummary: [],
    };
  }

  // Build LC normalized lookup maps (exact + diacritic-free)
  const lcMap = new Map<string, LexiconEntry>();
  const lcAsciiMap = new Map<string, LexiconEntry>();
  for (const entry of data.lexico) {
    lcMap.set(entry.lc.toLowerCase(), entry);
    lcAsciiMap.set(stripDiacritics(entry.lc), entry);
    if (entry.lcLirico) {
      lcMap.set(entry.lcLirico.toLowerCase(), entry);
      lcAsciiMap.set(stripDiacritics(entry.lcLirico), entry);
    }
    if (entry.lcArcaico) {
      lcMap.set(entry.lcArcaico.toLowerCase(), entry);
      lcAsciiMap.set(stripDiacritics(entry.lcArcaico), entry);
    }
  }

  const honorificLabels = new Map<string, string>(
    data.honorificos.map((h) => [h.sufixo.toLowerCase(), h.rotulo]),
  );

  const lookupLC = (candidate: string): LexiconEntry | undefined => {
    return lcMap.get(candidate.toLowerCase()) ?? lcAsciiMap.get(stripDiacritics(candidate));
  };

  const lines = sourceText.split('\n');
  const translatedLines = lines.map((line) => {
    if (!line.trim()) return '';
    const segments = line.match(/[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+|[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ\s-]+|\s+/g) ?? [];
    const wordTokens: string[] = [];
    const outputChunks: string[] = [];

    const flushClause = () => {
      if (wordTokens.length === 0) return;
      let seenVerb = false;
      const ptOut: string[] = [];

      for (let i = 0; i < wordTokens.length; i++) {
        const raw = wordTokens[i];
        const lower = raw.toLowerCase();

        // Nature markers Ni / Sen
        if (lower === 'ni' || lower === 'sen') {
          const nextRaw = wordTokens[i + 1];
          const nextBase = nextRaw ? nextRaw.split('-')[0] : '';
          const nextEntry = nextBase ? lookupLC(nextBase) : undefined;
          const nextPlural = nextRaw ? /-is$/i.test(nextRaw) || /is$/i.test(nextRaw) && !lookupLC(nextRaw) : false;
          const fem = nextEntry?.generoPt === 'f';
          const article = fem ? (nextPlural ? 'as' : 'a') : nextPlural ? 'os' : 'o';
          const rendered = i === 0 ? matchCase(raw, article) : article;
          const rules = ['Regra da Natureza: Neutro Ni/Sen'];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
            lcForm: raw,
            slot: 'Partícula',
            classe: 'Marcador da Natureza',
            rules,
            honorificsApplied: [],
            isPlural: nextPlural,
            isNature: true,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        // Special particles
        if (lower === 'ha') {
          const rendered = matchCase(raw, 'ó');
          const rules = ['Partícula Vocativa: Ha'];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
            lcForm: raw,
            slot: 'Partícula',
            classe: 'Vocativo',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        if (lower === 'an') {
          const rendered = matchCase(raw, 'não');
          const rules = ['Partícula de Negação: an'];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
            lcForm: raw,
            slot: 'Partícula',
            classe: 'Negação',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        if (lower === 'ink' || lower === 'mö') {
          const rendered = lower === 'ink' ? 'pequeno' : 'grande';
          const rules = [lower === 'ink' ? 'Partícula Diminutiva: Ink' : 'Partícula Aumentativa: Mö'];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(matchCase(raw, rendered));
          analyzedTokens.push({
            source: raw,
            target: matchCase(raw, rendered),
            lcForm: raw,
            slot: 'Partícula',
            classe: 'Modificador Analítico',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        // Prefixal company particle Hena-
        let hasHena = false;
        let working = raw;
        if (/^hena-/i.test(working)) {
          hasHena = true;
          working = working.slice(5);
        }

        // Parse hyphenated or fused honorifics + plural -is
        const parts = working.split('-').filter(Boolean);
        let rootCandidate = parts[0] ?? working;
        const honorificsApplied: string[] = [];
        let isPlural = false;

        for (let p = 1; p < parts.length; p++) {
          const tag = `-${parts[p].toLowerCase()}`;
          if (tag === '-is') {
            isPlural = true;
          } else if (honorificLabels.has(tag)) {
            honorificsApplied.push(tag);
          }
        }

       // Check verb tense suffixes (-em Past, -ra Future)
        let detectedTense: 'pres' | 'pass' | 'fut' | null = null;
        let entry = lookupLC(rootCandidate);
        if (!entry && rootCandidate.length > 3 && /em$/i.test(rootCandidate)) {
          const stem = rootCandidate.slice(0, -2);
          const tryVerb = lookupLC(stem) ?? lookupLC(`${stem}a`);
          if (tryVerb?.classe === 'verbo') {
            entry = tryVerb;
            detectedTense = 'pass';
          }
        }
        if (!entry && rootCandidate.length > 3 && /ra$/i.test(rootCandidate)) {
          const tryVerb = lookupLC(rootCandidate.slice(0, -2));
          if (tryVerb?.classe === 'verbo') {
            entry = tryVerb;
            detectedTense = 'fut';
          }
        }
        // Check fused plural -is without hyphen
        if (!entry && rootCandidate.length > 3 && /is$/i.test(rootCandidate)) {
          const tryNoun = lookupLC(rootCandidate.slice(0, -2));
          if (tryNoun?.classe === 'substantivo') {
            entry = tryNoun;
            isPlural = true;
          }
        }

        if (entry) {
          const rules: string[] = [];
          let targetWord = entry.pt;
          let slot: SyntacticSlot = seenVerb ? 'Objeto' : 'Sujeito';

          if (entry.classe === 'verbo') {
            seenVerb = true;
            slot = 'Verbo';
            const tense = detectedTense ?? 'pres';
            // Escolhe a pessoa verbal conforme o pronome OCL anterior (ignora "an" intermediário)
            let prevIdx = i - 1;
            if (prevIdx > 0 && stripDiacritics(wordTokens[prevIdx]).toLowerCase() === 'an') {
              prevIdx--;
            }
            const prevSource =
              prevIdx >= 0 ? stripDiacritics(wordTokens[prevIdx]).toLowerCase() : '';
            const personIdx =
              prevSource === 'ana'
                ? 0
                : prevSource === 'anon'
                  ? 3
                  : prevSource === 'nae'
                    ? 4
                    : 2;
            targetWord = entry.ptFormas?.[tense]?.[personIdx] ?? entry.pt;
            rules.push(
              tense === 'pass'
                ? 'Tempo: Passado -em'
                : tense === 'fut'
                  ? 'Tempo: Futuro -ra'
                  : 'Tempo: Presente absoluto',
            );
            rules.push('Desambiguação SVO (Verbo)');
          } else if (entry.classe === 'substantivo') {
            targetWord = isPlural && entry.ptPl ? entry.ptPl : entry.pt;
            rules.push(`Desambiguação SVO (${slot})`);
            if (entry.natureza) rules.push('Regra da Natureza: Neutro Ni/Sen');
            if (honorificsApplied.length > 0) {
              const nuance = honorificsApplied
                .map((h) => honorificLabels.get(h) ?? h)
                .join(' + ');
              rules.push(`Trava por Honorífico (${honorificsApplied.join('')}: ${nuance})`);
            }
            if (isPlural) rules.push('Plural nominal: -is');
          } else if (entry.classe === 'adjetivo') {
            slot = 'Modificador';
            rules.push('Adjetivo invariável em LC');
          } else if (entry.classe === 'pronome') {
            rules.push(`Desambiguação SVO (${slot})`);
          } else {
            slot = 'Modificador';
            rules.push(`Conectivo normativo (${formatClassePt(entry.classe)})`);
          }

          if (hasHena) {
            targetWord = `com ${targetWord}`;
            rules.push('Partícula Companhia: Hena-');
          }

          const rendered = matchCase(raw, targetWord);
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
            lcForm: raw,
            slot,
            classe: formatClassePt(entry.classe),
            rules,
            honorificsApplied,
            isPlural,
            isNature: Boolean(entry.natureza),
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        // Uncodified LC token
        const fallback = `[${raw}]`;
        const rules = ['Termo não codificado no léxico JSON'];
        rules.forEach((r) => appliedRulesSet.add(r));
        ptOut.push(fallback);
        analyzedTokens.push({
          source: raw,
          target: fallback,
          lcForm: raw,
          slot: seenVerb ? 'Objeto' : 'Modificador',
          classe: 'Não codificado',
          rules,
          honorificsApplied,
          isPlural,
          isNature: false,
          isUncodified: true,
          phonetics: analyzeWordPhonetics(raw),
        });
      }

      outputChunks.push(ptOut.join(' '));
      wordTokens.length = 0;
    };

    for (const seg of segments) {
      if (/^[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+$/.test(seg) && seg !== '-') {
        wordTokens.push(seg);
      } else if (/^\s+$/.test(seg)) {
        if (wordTokens.length === 0 && outputChunks.length > 0 && !outputChunks[outputChunks.length - 1].endsWith(' ')) {
          outputChunks.push(' ');
        }
      } else {
        flushClause();
        outputChunks.push(seg);
      }
    }
    flushClause();
    return outputChunks.join('').replace(/\s+([.,!?;:])/g, '$1').trim();
  });

  const ptOutput = translatedLines.join('\n');
  const phoneticWords = analyzedTokens.map((t) => t.phonetics);

  return {
    direction: 'lc-to-pt',
    variation,
    sourceText,
    translatedText: ptOutput,
    lcText: sourceText,
    tokens: analyzedTokens,
    phoneticWords,
    diacriticsLegend: extractDiacriticsLegend(sourceText),
    appliedRuleSummary: Array.from(appliedRulesSet),
  };
}

export function translateOcl(
  sourceText: string,
  direction: TranslationDirection,
  variation: LinguisticVariationId,
  data: OclLexiconData,
): OclTranslationResult {
  if (direction === 'lc-to-pt') {
    return translateLcToPt(sourceText, variation, data);
  }
  return translatePtToLc(sourceText, variation, data);
}
