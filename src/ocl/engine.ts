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

export type VerbTense = 'pres' | 'pass' | 'fut';

export interface NormalizedClauseToken {
  text: string;
  originalText: string;
  forcedTense?: VerbTense;
  forcedRole?: 'subject' | 'verb' | 'object' | 'negation' | 'particle' | 'modifier' | 'preposition';
  extraRules: string[];
  isCliticObject?: boolean;
  isStandaloneNegation?: boolean;
  isParticleDirect?: 'Ink' | 'Mö' | 'an' | 'Nia' | 'Ha';
}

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
        if (
          cluster === 'tr' ||
          cluster === 'pr' ||
          cluster === 'kr' ||
          cluster === 'dr' ||
          cluster === 'fl' ||
          cluster === 'kl' ||
          cluster === 'sp' ||
          cluster === 'st' ||
          cluster === 'sk'
        ) {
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

function isCapitalized(str: string): boolean {
  return Boolean(str[0] && str[0] === str[0].toUpperCase() && str[0] !== str[0].toLowerCase());
}

function capitalize(str: string): string {
  if (!str) return str;
  return str[0].toUpperCase() + str.slice(1);
}

function lowercaseFirst(str: string): string {
  if (!str) return str;
  return str[0].toLowerCase() + str.slice(1);
}

function matchCase(source: string, output: string): string {
  if (!output) return output;
  if (isCapitalized(source)) {
    return capitalize(output);
  }
  return output;
}

function isPtNegation(word: string): boolean {
  return stripDiacritics(word) === 'nao';
}

function inflectLcVerb(
  lcStem: string,
  tense: VerbTense,
): { form: string; tenseRule: string } {
  if (tense === 'pass') {
    if (/[aāäàá]$/i.test(lcStem) && lcStem.length > 2) {
      return {
        form: `${lcStem.slice(0, -1)}em`,
        tenseRule: 'Tempo: Passado -em (elisão do -a final)',
      };
    }
    return {
      form: `${lcStem}em`,
      tenseRule: 'Tempo: Passado -em',
    };
  }
  if (tense === 'fut') {
    return {
      form: `${lcStem}ra`,
      tenseRule: 'Tempo: Futuro -ra',
    };
  }
  return {
    form: lcStem,
    tenseRule: 'Tempo: Presente absoluto',
  };
}

// ============================================================================
// PT-BR Lookup Index & 4-Stage Fallback Normalization Pipeline
// ============================================================================

const PT_CONTRACTIONS: Record<string, { parts: [string, string]; firstRole?: NormalizedClauseToken['forcedRole']; label: string }> = {
  do: { parts: ['de', 'o'], firstRole: 'preposition', label: 'do → de + o' },
  da: { parts: ['de', 'a'], firstRole: 'preposition', label: 'da → de + a' },
  dos: { parts: ['de', 'os'], firstRole: 'preposition', label: 'dos → de + os' },
  das: { parts: ['de', 'as'], firstRole: 'preposition', label: 'das → de + as' },
  no: { parts: ['em', 'o'], firstRole: 'preposition', label: 'no → em + o' },
  na: { parts: ['em', 'a'], firstRole: 'preposition', label: 'na → em + a' },
  nos: { parts: ['em', 'os'], firstRole: 'preposition', label: 'nos → em + os' },
  nas: { parts: ['em', 'as'], firstRole: 'preposition', label: 'nas → em + as' },
  ao: { parts: ['a', 'o'], firstRole: 'preposition', label: 'ao → a + o' },
  à: { parts: ['a', 'a'], firstRole: 'preposition', label: 'à → a + a' },
  aos: { parts: ['a', 'os'], firstRole: 'preposition', label: 'aos → a + os' },
  às: { parts: ['a', 'as'], firstRole: 'preposition', label: 'às → a + as' },
  pelo: { parts: ['por', 'o'], firstRole: 'preposition', label: 'pelo → por + o' },
  pela: { parts: ['por', 'a'], firstRole: 'preposition', label: 'pela → por + a' },
  pelos: { parts: ['por', 'os'], firstRole: 'preposition', label: 'pelos → por + os' },
  pelas: { parts: ['por', 'as'], firstRole: 'preposition', label: 'pelas → por + as' },
  num: { parts: ['em', 'um'], firstRole: 'preposition', label: 'num → em + um' },
  numa: { parts: ['em', 'uma'], firstRole: 'preposition', label: 'numa → em + uma' },
  nuns: { parts: ['em', 'uns'], firstRole: 'preposition', label: 'nuns → em + uns' },
  numas: { parts: ['em', 'umas'], firstRole: 'preposition', label: 'numas → em + umas' },
  dele: { parts: ['de', 'ele'], firstRole: 'preposition', label: 'dele → de + ele' },
  dela: { parts: ['de', 'ela'], firstRole: 'preposition', label: 'dela → de + ela' },
  deles: { parts: ['de', 'eles'], firstRole: 'preposition', label: 'deles → de + eles' },
  delas: { parts: ['de', 'elas'], firstRole: 'preposition', label: 'delas → de + elas' },
  nele: { parts: ['em', 'ele'], firstRole: 'preposition', label: 'nele → em + ele' },
  nela: { parts: ['em', 'ela'], firstRole: 'preposition', label: 'nela → em + ela' },
  neles: { parts: ['em', 'eles'], firstRole: 'preposition', label: 'neles → em + eles' },
  nelas: { parts: ['em', 'elas'], firstRole: 'preposition', label: 'nelas → em + elas' },
  deste: { parts: ['de', 'este'], firstRole: 'preposition', label: 'deste → de + este' },
  desta: { parts: ['de', 'este'], firstRole: 'preposition', label: 'desta → de + este' },
  neste: { parts: ['em', 'este'], firstRole: 'preposition', label: 'neste → em + este' },
  nesta: { parts: ['em', 'este'], firstRole: 'preposition', label: 'nesta → em + este' },
  daquele: { parts: ['de', 'aquele'], firstRole: 'preposition', label: 'daquele → de + aquele' },
  daquela: { parts: ['de', 'aquele'], firstRole: 'preposition', label: 'daquela → de + aquele' },
};

const PT_IRREGULAR_VERBS: Record<string, { lemma: string; tense: VerbTense }> = {
  // ir
  vou: { lemma: 'ir', tense: 'pres' },
  vais: { lemma: 'ir', tense: 'pres' },
  vai: { lemma: 'ir', tense: 'pres' },
  vamos: { lemma: 'ir', tense: 'pres' },
  vao: { lemma: 'ir', tense: 'pres' },
  ia: { lemma: 'ir', tense: 'pass' },
  ias: { lemma: 'ir', tense: 'pass' },
  iamos: { lemma: 'ir', tense: 'pass' },
  iam: { lemma: 'ir', tense: 'pass' },
  indo: { lemma: 'ir', tense: 'pres' },
  ido: { lemma: 'ir', tense: 'pass' },
  // ser
  sou: { lemma: 'ser', tense: 'pres' },
  es: { lemma: 'ser', tense: 'pres' },
  e: { lemma: 'ser', tense: 'pres' },
  somos: { lemma: 'ser', tense: 'pres' },
  sao: { lemma: 'ser', tense: 'pres' },
  era: { lemma: 'ser', tense: 'pass' },
  eras: { lemma: 'ser', tense: 'pass' },
  eramos: { lemma: 'ser', tense: 'pass' },
  eram: { lemma: 'ser', tense: 'pass' },
  fui: { lemma: 'ser', tense: 'pass' },
  foste: { lemma: 'ser', tense: 'pass' },
  foi: { lemma: 'ser', tense: 'pass' },
  fomos: { lemma: 'ser', tense: 'pass' },
  foram: { lemma: 'ser', tense: 'pass' },
  sido: { lemma: 'ser', tense: 'pass' },
  sendo: { lemma: 'ser', tense: 'pres' },
  // estar
  estou: { lemma: 'estar', tense: 'pres' },
  estas: { lemma: 'estar', tense: 'pres' },
  esta: { lemma: 'estar', tense: 'pres' },
  estamos: { lemma: 'estar', tense: 'pres' },
  estao: { lemma: 'estar', tense: 'pres' },
  estava: { lemma: 'estar', tense: 'pass' },
  estavas: { lemma: 'estar', tense: 'pass' },
  estavamos: { lemma: 'estar', tense: 'pass' },
  estavam: { lemma: 'estar', tense: 'pass' },
  estive: { lemma: 'estar', tense: 'pass' },
  estiveste: { lemma: 'estar', tense: 'pass' },
  esteve: { lemma: 'estar', tense: 'pass' },
  estivemos: { lemma: 'estar', tense: 'pass' },
  estiveram: { lemma: 'estar', tense: 'pass' },
  estando: { lemma: 'estar', tense: 'pres' },
  estado: { lemma: 'estar', tense: 'pass' },
  // ter
  tenho: { lemma: 'ter', tense: 'pres' },
  tens: { lemma: 'ter', tense: 'pres' },
  tem: { lemma: 'ter', tense: 'pres' },
  temos: { lemma: 'ter', tense: 'pres' },
  tinha: { lemma: 'ter', tense: 'pass' },
  tinhas: { lemma: 'ter', tense: 'pass' },
  tinhamos: { lemma: 'ter', tense: 'pass' },
  tinham: { lemma: 'ter', tense: 'pass' },
  tive: { lemma: 'ter', tense: 'pass' },
  tiveste: { lemma: 'ter', tense: 'pass' },
  teve: { lemma: 'ter', tense: 'pass' },
  tivemos: { lemma: 'ter', tense: 'pass' },
  tiveram: { lemma: 'ter', tense: 'pass' },
  tendo: { lemma: 'ter', tense: 'pres' },
  tido: { lemma: 'ter', tense: 'pass' },
  // haver
  ha: { lemma: 'existir', tense: 'pres' },
  havia: { lemma: 'existir', tense: 'pass' },
  houve: { lemma: 'existir', tense: 'pass' },
  havera: { lemma: 'existir', tense: 'fut' },
  // ver
  vejo: { lemma: 'ver', tense: 'pres' },
  ves: { lemma: 'ver', tense: 'pres' },
  ve: { lemma: 'ver', tense: 'pres' },
  vemos: { lemma: 'ver', tense: 'pres' },
  veem: { lemma: 'ver', tense: 'pres' },
  vi: { lemma: 'ver', tense: 'pass' },
  viste: { lemma: 'ver', tense: 'pass' },
  viu: { lemma: 'ver', tense: 'pass' },
  vimos: { lemma: 'ver', tense: 'pass' },
  viram: { lemma: 'ver', tense: 'pass' },
  via: { lemma: 'ver', tense: 'pass' },
  viam: { lemma: 'ver', tense: 'pass' },
  visto: { lemma: 'ver', tense: 'pass' },
  vendo: { lemma: 'ver', tense: 'pres' },
  // dizer
  digo: { lemma: 'dizer', tense: 'pres' },
  dizes: { lemma: 'dizer', tense: 'pres' },
  diz: { lemma: 'dizer', tense: 'pres' },
  dizemos: { lemma: 'dizer', tense: 'pres' },
  dizem: { lemma: 'dizer', tense: 'pres' },
  diga: { lemma: 'dizer', tense: 'pres' },
  digam: { lemma: 'dizer', tense: 'pres' },
  disse: { lemma: 'dizer', tense: 'pass' },
  disseste: { lemma: 'dizer', tense: 'pass' },
  dissemos: { lemma: 'dizer', tense: 'pass' },
  disseram: { lemma: 'dizer', tense: 'pass' },
  dizia: { lemma: 'dizer', tense: 'pass' },
  diziam: { lemma: 'dizer', tense: 'pass' },
  dito: { lemma: 'dizer', tense: 'pass' },
  dizendo: { lemma: 'dizer', tense: 'pres' },
  // fazer
  faco: { lemma: 'fazer', tense: 'pres' },
  fazes: { lemma: 'fazer', tense: 'pres' },
  faz: { lemma: 'fazer', tense: 'pres' },
  fazemos: { lemma: 'fazer', tense: 'pres' },
  fazem: { lemma: 'fazer', tense: 'pres' },
  faca: { lemma: 'fazer', tense: 'pres' },
  fiz: { lemma: 'fazer', tense: 'pass' },
  fizeste: { lemma: 'fazer', tense: 'pass' },
  fez: { lemma: 'fazer', tense: 'pass' },
  fizemos: { lemma: 'fazer', tense: 'pass' },
  fizeram: { lemma: 'fazer', tense: 'pass' },
  fazia: { lemma: 'fazer', tense: 'pass' },
  feito: { lemma: 'fazer', tense: 'pass' },
  fazendo: { lemma: 'fazer', tense: 'pres' },
  // querer
  quero: { lemma: 'querer', tense: 'pres' },
  queres: { lemma: 'querer', tense: 'pres' },
  quer: { lemma: 'querer', tense: 'pres' },
  queremos: { lemma: 'querer', tense: 'pres' },
  querem: { lemma: 'querer', tense: 'pres' },
  quis: { lemma: 'querer', tense: 'pass' },
  quiseste: { lemma: 'querer', tense: 'pass' },
  quisemos: { lemma: 'querer', tense: 'pass' },
  quiseram: { lemma: 'querer', tense: 'pass' },
  queria: { lemma: 'querer', tense: 'pass' },
  queriam: { lemma: 'querer', tense: 'pass' },
  // poder
  posso: { lemma: 'poder', tense: 'pres' },
  podes: { lemma: 'poder', tense: 'pres' },
  pode: { lemma: 'poder', tense: 'pres' },
  podemos: { lemma: 'poder', tense: 'pres' },
  podem: { lemma: 'poder', tense: 'pres' },
  pude: { lemma: 'poder', tense: 'pass' },
  pudeste: { lemma: 'poder', tense: 'pass' },
  pudemos: { lemma: 'poder', tense: 'pass' },
  puderam: { lemma: 'poder', tense: 'pass' },
  podia: { lemma: 'poder', tense: 'pass' },
  podiam: { lemma: 'poder', tense: 'pass' },
  // saber
  sei: { lemma: 'saber', tense: 'pres' },
  sabes: { lemma: 'saber', tense: 'pres' },
  sabe: { lemma: 'saber', tense: 'pres' },
  sabemos: { lemma: 'saber', tense: 'pres' },
  sabem: { lemma: 'saber', tense: 'pres' },
  soube: { lemma: 'saber', tense: 'pass' },
  soubeste: { lemma: 'saber', tense: 'pass' },
  soubemos: { lemma: 'saber', tense: 'pass' },
  souberam: { lemma: 'saber', tense: 'pass' },
  sabia: { lemma: 'saber', tense: 'pass' },
  sabiam: { lemma: 'saber', tense: 'pass' },
  // sentir / cair / escrever / chegar
  sinto: { lemma: 'sentir', tense: 'pres' },
  sente: { lemma: 'sentir', tense: 'pres' },
  sentia: { lemma: 'sentir', tense: 'pass' },
  caio: { lemma: 'cair', tense: 'pres' },
  cai: { lemma: 'cair', tense: 'pres' },
  caiu: { lemma: 'cair', tense: 'pass' },
  cairam: { lemma: 'cair', tense: 'pass' },
  caia: { lemma: 'cair', tense: 'pass' },
  escrito: { lemma: 'escrever', tense: 'pass' },
  escrita: { lemma: 'escrever', tense: 'pass' },
  cheguei: { lemma: 'chegar', tense: 'pass' },
  chegou: { lemma: 'chegar', tense: 'pass' },
  chegaram: { lemma: 'chegar', tense: 'pass' },
  ouco: { lemma: 'escutar', tense: 'pres' },
  ouve: { lemma: 'escutar', tense: 'pres' },
  ouviu: { lemma: 'escutar', tense: 'pass' },
  ouvir: { lemma: 'escutar', tense: 'pres' },
};

const PT_SYNONYMS: Record<string, { target: string; particle?: 'Ink' | 'Mö' }> = {
  // Verbs
  enxergar: { target: 'ver' },
  avistar: { target: 'ver' },
  olhar: { target: 'contemplar' },
  observar: { target: 'contemplar' },
  assistir: { target: 'contemplar' },
  conversar: { target: 'falar' },
  contar: { target: 'dizer' },
  sussurrar: { target: 'falar' },
  gritar: { target: 'falar' },
  pronunciar: { target: 'dizer' },
  andar: { target: 'caminhar' },
  marchar: { target: 'caminhar' },
  passear: { target: 'caminhar' },
  ouvir: { target: 'escutar' },
  desejar: { target: 'querer' },
  almejar: { target: 'querer' },
  combater: { target: 'lutar' },
  batalhar: { target: 'lutar' },
  brigar: { target: 'lutar' },
  tombar: { target: 'cair' },
  desabar: { target: 'cair' },
  despencar: { target: 'cair' },
  recordar: { target: 'lembrar' },
  adorar: { target: 'amar' },
  curtir: { target: 'gostar' },
  necessitar: { target: 'precisar' },
  carecer: { target: 'precisar' },
  proteger: { target: 'guardar' },
  defender: { target: 'guardar' },
  conservar: { target: 'preservar' },
  manter: { target: 'preservar' },
  redigir: { target: 'escrever' },
  anotar: { target: 'escrever' },
  registrar: { target: 'escrever' },
  reluzir: { target: 'brilhar' },
  cintilar: { target: 'brilhar' },
  resplandecer: { target: 'brilhar' },
  entoar: { target: 'cantar' },
  fugir: { target: 'correr' },
  possuir: { target: 'ter' },
  haver: { target: 'existir' },
  permanecer: { target: 'estar' },
  ficar: { target: 'estar' },
  alcancar: { target: 'chegar' },
  atingir: { target: 'chegar' },
  morar: { target: 'viver' },
  habitar: { target: 'viver' },
  cuidar: { target: 'guardar' },
  // Adjectives & scale
  bonito: { target: 'belo' },
  lindo: { target: 'belo' },
  formoso: { target: 'belo' },
  maravilhoso: { target: 'belo' },
  calmo: { target: 'sereno' },
  tranquilo: { target: 'sereno' },
  pacifico: { target: 'sereno' },
  velho: { target: 'antigo' },
  ancestral: { target: 'antigo' },
  milenar: { target: 'antigo' },
  limpo: { target: 'puro' },
  cristalino: { target: 'puro' },
  infinito: { target: 'eterno' },
  perpetuo: { target: 'eterno' },
  imortal: { target: 'eterno' },
  elevado: { target: 'alto' },
  brilhante: { target: 'claro' },
  luminoso: { target: 'claro' },
  sombrio: { target: 'escuro' },
  tenebroso: { target: 'escuro' },
  honrado: { target: 'nobre' },
  ilustre: { target: 'nobre' },
  digno: { target: 'nobre' },
  macio: { target: 'suave' },
  doce: { target: 'suave' },
  gentil: { target: 'suave' },
  leve: { target: 'suave' },
  aureo: { target: 'dourado' },
  amarelo: { target: 'dourado' },
  leal: { target: 'fiel' },
  verdadeiro: { target: 'fiel' },
  alegre: { target: 'feliz' },
  contente: { target: 'feliz' },
  melancolico: { target: 'triste' },
  poetico: { target: 'lírico' },
  musical: { target: 'lírico' },
  divino: { target: 'sagrado' },
  santo: { target: 'sagrado' },
  poderoso: { target: 'forte' },
  pequeno: { target: 'Ink', particle: 'Ink' },
  pequena: { target: 'Ink', particle: 'Ink' },
  pequenos: { target: 'Ink', particle: 'Ink' },
  pequenas: { target: 'Ink', particle: 'Ink' },
  minusculo: { target: 'Ink', particle: 'Ink' },
  grande: { target: 'Mö', particle: 'Mö' },
  grandes: { target: 'Mö', particle: 'Mö' },
  enorme: { target: 'Mö', particle: 'Mö' },
  imenso: { target: 'Mö', particle: 'Mö' },
  gigante: { target: 'Mö', particle: 'Mö' },
  // Nouns
  garoto: { target: 'criança' },
  menino: { target: 'criança' },
  menina: { target: 'criança' },
  garota: { target: 'criança' },
  jovem: { target: 'criança' },
  filho: { target: 'criança' },
  filha: { target: 'criança' },
  homem: { target: 'pessoa' },
  mulher: { target: 'pessoa' },
  humano: { target: 'pessoa' },
  oceano: { target: 'mar' },
  astro: { target: 'estrela' },
  escuridao: { target: 'noite' },
  trevas: { target: 'noite' },
  brisa: { target: 'vento' },
  vendaval: { target: 'vento' },
  mata: { target: 'floresta' },
  bosque: { target: 'floresta' },
  selva: { target: 'floresta' },
  monte: { target: 'montanha' },
  serra: { target: 'montanha' },
  pico: { target: 'montanha' },
  rocha: { target: 'montanha' },
  amanhecer: { target: 'aurora' },
  alvorada: { target: 'aurora' },
  manha: { target: 'aurora' },
  musica: { target: 'canção' },
  melodia: { target: 'canção' },
  hino: { target: 'canção' },
  idioma: { target: 'língua' },
  fala: { target: 'língua' },
  termo: { target: 'palavra' },
  discurso: { target: 'palavra' },
  poema: { target: 'verso' },
  estrofe: { target: 'verso' },
  tomo: { target: 'livro' },
  caderno: { target: 'livro' },
  obra: { target: 'livro' },
  bilhete: { target: 'carta' },
  mensagem: { target: 'carta' },
  professor: { target: 'mestre' },
  sabio: { target: 'mestre' },
  guia: { target: 'mestre' },
  companheiro: { target: 'amigo' },
  colega: { target: 'amigo' },
  irmao: { target: 'amigo' },
  irma: { target: 'amigo' },
  nacao: { target: 'povo' },
  gente: { target: 'povo' },
  comunidade: { target: 'povo' },
  vila: { target: 'cidade' },
  aldeia: { target: 'cidade' },
  metropole: { target: 'cidade' },
  lar: { target: 'casa' },
  morada: { target: 'casa' },
  residencia: { target: 'casa' },
  peito: { target: 'coração' },
  alma: { target: 'coração' },
  espirito: { target: 'coração' },
  lembranca: { target: 'memória' },
  recordacao: { target: 'memória' },
  estrada: { target: 'caminho' },
  trilha: { target: 'caminho' },
  rota: { target: 'caminho' },
  senda: { target: 'caminho' },
  lamina: { target: 'espada' },
  adaga: { target: 'espada' },
  receio: { target: 'medo' },
  pavor: { target: 'medo' },
  temor: { target: 'medo' },
  furia: { target: 'raiva' },
  odio: { target: 'raiva' },
  ira: { target: 'raiva' },
  cansaco: { target: 'sono' },
  sofrimento: { target: 'dor' },
  magoa: { target: 'dor' },
  // Function words
  porem: { target: 'mas' },
  contudo: { target: 'mas' },
  todavia: { target: 'mas' },
  entretanto: { target: 'mas' },
  pois: { target: 'porque' },
  demais: { target: 'muito' },
  bastante: { target: 'muito' },
  ali: { target: 'lá' },
  ate: { target: 'para' },
  rumo: { target: 'para' },
  minha: { target: 'meu' },
  meus: { target: 'meu' },
  minhas: { target: 'meu' },
  tua: { target: 'teu' },
  teus: { target: 'teu' },
  tuas: { target: 'teu' },
  sua: { target: 'seu' },
  seus: { target: 'seu' },
  suas: { target: 'seu' },
  nossa: { target: 'nosso' },
  nossos: { target: 'nosso' },
  nossas: { target: 'nosso' },
  esta: { target: 'este' },
  esse: { target: 'este' },
  essa: { target: 'este' },
  aquela: { target: 'aquele' },
  com: { target: 'com' },
};

const STATE_IDIOM_NOUNS = new Set([
  'medo',
  'fome',
  'sede',
  'frio',
  'calor',
  'raiva',
  'sono',
  'dor',
  'receio',
  'pavor',
  'temor',
  'furia',
  'odio',
  'ira',
  'cansaco',
  'sofrimento',
  'magoa',
]);

const GOVERNING_DE_VERBS = new Set([
  'gostar',
  'precisar',
  'lembrar',
  'esquecer',
  'cuidar',
  'recordar',
  'necessitar',
  'carecer',
]);

const VS_INVERTIBLE_VERBS = new Set([
  'chegar',
  'cair',
  'brilhar',
  'fluir',
  'existir',
  'viver',
  'ir',
  'correr',
  'caminhar',
]);

const PROCLITIC_TO_OBJECT: Record<string, string> = {
  me: 'eu',
  te: 'tu',
  se: 'ele',
  lhe: 'ele',
  lhes: 'eles',
  nos: 'nós',
  vos: 'vocês',
  o: 'ele',
  a: 'ela',
  os: 'eles',
  as: 'elas',
};

const ENCLITIC_SUFFIX_TO_OBJECT: Record<string, string> = {
  me: 'eu',
  te: 'tu',
  se: 'ele',
  lhe: 'ele',
  lhes: 'eles',
  nos: 'nós',
  vos: 'vocês',
  o: 'ele',
  a: 'ela',
  os: 'eles',
  as: 'elas',
  lo: 'ele',
  la: 'ela',
  los: 'eles',
  las: 'elas',
  no: 'ele',
  na: 'ela',
  nas: 'elas',
};

const COMITATIVE_PRONOUN_FUSION: Record<string, { ptPronoun: string; lcForm: string }> = {
  comigo: { ptPronoun: 'eu', lcForm: 'Hena-rēna' },
  contigo: { ptPronoun: 'tu', lcForm: 'Hena-tūla' },
  consigo: { ptPronoun: 'ele', lcForm: 'Hena-sēru' },
  conosco: { ptPronoun: 'nós', lcForm: 'Hena-nōmin' },
  convosco: { ptPronoun: 'vocês', lcForm: 'Hena-tūlis' },
};

const OBLIQUE_AFTER_COM: Record<string, { ptPronoun: string; lcForm: string }> = {
  mim: { ptPronoun: 'eu', lcForm: 'Hena-rēna' },
  eu: { ptPronoun: 'eu', lcForm: 'Hena-rēna' },
  ti: { ptPronoun: 'tu', lcForm: 'Hena-tūla' },
  tu: { ptPronoun: 'tu', lcForm: 'Hena-tūla' },
  voce: { ptPronoun: 'você', lcForm: 'Hena-tūla' },
  si: { ptPronoun: 'ele', lcForm: 'Hena-sēru' },
  ele: { ptPronoun: 'ele', lcForm: 'Hena-sēru' },
  ela: { ptPronoun: 'ela', lcForm: 'Hena-sēra' },
  nos: { ptPronoun: 'nós', lcForm: 'Hena-nōmin' },
  voces: { ptPronoun: 'vocês', lcForm: 'Hena-tūlis' },
  eles: { ptPronoun: 'eles', lcForm: 'Hena-sēruis' },
  elas: { ptPronoun: 'elas', lcForm: 'Hena-sērais' },
};

const PT_ARTICLES = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas']);
const PT_SUBJECT_PRONOUNS = new Set(['eu', 'tu', 'voce', 'ele', 'ela', 'nos', 'voces', 'eles', 'elas']);
const CLAUSE_SPLIT_CONJUNCTIONS = new Set(['e', 'mas', 'porque', 'ou', 'porem', 'contudo', 'todavia', 'entretanto']);

interface NounResolution {
  entry: LexiconEntry;
  plural: boolean;
  scaleParticle?: 'Ink' | 'Mö';
  rules: string[];
}

interface VerbResolution {
  entry: LexiconEntry;
  tense: VerbTense;
  rules: string[];
}

interface AdjResolution {
  entry?: LexiconEntry;
  particle?: 'Ink' | 'Mö';
  rules: string[];
}

interface PtLookupIndex {
  nounMap: Map<string, { entry: LexiconEntry; plural: boolean }>;
  nounAsciiMap: Map<string, { entry: LexiconEntry; plural: boolean }>;
  verbMap: Map<string, { entry: LexiconEntry; tense: VerbTense }>;
  verbAsciiMap: Map<string, { entry: LexiconEntry; tense: VerbTense }>;
  verbLemmaMap: Map<string, LexiconEntry>;
  adjMap: Map<string, LexiconEntry>;
  adjAsciiMap: Map<string, LexiconEntry>;
  otherMap: Map<string, LexiconEntry>;
  otherAsciiMap: Map<string, LexiconEntry>;
  resolveNoun: (word: string) => NounResolution | undefined;
  resolveVerb: (word: string, forcedTense?: VerbTense) => VerbResolution | undefined;
  resolveAdj: (word: string) => AdjResolution | undefined;
  resolveOther: (word: string) => { entry: LexiconEntry; rules: string[] } | undefined;
}

function buildPtLookupIndex(data: OclLexiconData): PtLookupIndex {
  const nounMap = new Map<string, { entry: LexiconEntry; plural: boolean }>();
  const nounAsciiMap = new Map<string, { entry: LexiconEntry; plural: boolean }>();
  const verbMap = new Map<string, { entry: LexiconEntry; tense: VerbTense }>();
  const verbAsciiMap = new Map<string, { entry: LexiconEntry; tense: VerbTense }>();
  const verbLemmaMap = new Map<string, LexiconEntry>();
  const adjMap = new Map<string, LexiconEntry>();
  const adjAsciiMap = new Map<string, LexiconEntry>();
  const otherMap = new Map<string, LexiconEntry>();
  const otherAsciiMap = new Map<string, LexiconEntry>();

  for (const entry of data.lexico) {
    const ptLower = entry.pt.toLowerCase();
    const ptAscii = stripDiacritics(ptLower);
    if (entry.classe === 'substantivo') {
      nounMap.set(ptLower, { entry, plural: false });
      nounAsciiMap.set(ptAscii, { entry, plural: false });
      if (entry.ptPl) {
        nounMap.set(entry.ptPl.toLowerCase(), { entry, plural: true });
        nounAsciiMap.set(stripDiacritics(entry.ptPl), { entry, plural: true });
      }
    } else if (entry.classe === 'verbo') {
      verbLemmaMap.set(ptAscii, entry);
      verbMap.set(ptLower, { entry, tense: 'pres' });
      verbAsciiMap.set(ptAscii, { entry, tense: 'pres' });
      if (entry.ptFormas) {
        for (const f of entry.ptFormas.pres) {
          verbMap.set(f.toLowerCase(), { entry, tense: 'pres' });
          verbAsciiMap.set(stripDiacritics(f), { entry, tense: 'pres' });
        }
        for (const f of entry.ptFormas.pass) {
          verbMap.set(f.toLowerCase(), { entry, tense: 'pass' });
          verbAsciiMap.set(stripDiacritics(f), { entry, tense: 'pass' });
        }
        for (const f of entry.ptFormas.fut) {
          verbMap.set(f.toLowerCase(), { entry, tense: 'fut' });
          verbAsciiMap.set(stripDiacritics(f), { entry, tense: 'fut' });
        }
      }
    } else if (entry.classe === 'adjetivo') {
      adjMap.set(ptLower, entry);
      adjAsciiMap.set(ptAscii, entry);
      adjMap.set(`${ptLower}s`, entry);
      adjAsciiMap.set(`${ptAscii}s`, entry);
      if (entry.ptFem) {
        const femLower = entry.ptFem.toLowerCase();
        const femAscii = stripDiacritics(femLower);
        adjMap.set(femLower, entry);
        adjAsciiMap.set(femAscii, entry);
        adjMap.set(`${femLower}s`, entry);
        adjAsciiMap.set(`${femAscii}s`, entry);
      }
    } else {
      otherMap.set(ptLower, entry);
      otherAsciiMap.set(ptAscii, entry);
    }
  }

  const lookupNounDirect = (candidate: string): { entry: LexiconEntry; plural: boolean } | undefined => {
    const low = candidate.toLowerCase();
    return nounMap.get(low) ?? nounAsciiMap.get(stripDiacritics(low));
  };

  const lookupNounByLemmaOrSynonym = (
    stem: string,
  ): { entry: LexiconEntry; rule?: string } | undefined => {
    const direct = lookupNounDirect(stem);
    if (direct && !direct.plural) return { entry: direct.entry };
    const ascii = stripDiacritics(stem);
    const syn = PT_SYNONYMS[ascii];
    if (syn && !syn.particle) {
      const hit = lookupNounDirect(syn.target);
      if (hit) {
        return { entry: hit.entry, rule: `Sinônimo conceitual (PT-BR: ${stem} → ${hit.entry.pt})` };
      }
    }
    return undefined;
  };

  const tryBaseStemCandidates = (stem: string): string[] => {
    const cands = [stem, `${stem}a`, `${stem}o`, `${stem}e`];
    if (stem.endsWith('gu')) {
      cands.push(`${stem.slice(0, -1)}o`, `${stem.slice(0, -1)}a`);
    }
    if (stem.endsWith('qu')) {
      cands.push(`${stem.slice(0, -2)}co`, `${stem.slice(0, -2)}ca`);
    }
    if (stem.endsWith('c')) {
      cands.push(`${stem.slice(0, -1)}ca`, `${stem.slice(0, -1)}co`, `${stem}o`, `${stem}a`);
    }
    return cands;
  };

  const resolveNoun = (word: string): NounResolution | undefined => {
    const low = word.toLowerCase();
    const ascii = stripDiacritics(low);

    // Stage 1: Exact / accent-free lookup
    const exact = nounMap.get(low) ?? nounAsciiMap.get(ascii);
    if (exact) {
      return { entry: exact.entry, plural: exact.plural, rules: [] };
    }

    // Stage 2A: Portuguese Diminutives (-zinho/-zinha/-inho/-inha + plurals)
    const dimMatch = ascii.match(/^(.+?)(zinh|inh)(o|a)(s)?$/);
    if (dimMatch && dimMatch[1].length >= 2) {
      const baseStem = dimMatch[1];
      const plural = Boolean(dimMatch[4]);
      for (const cand of tryBaseStemCandidates(baseStem)) {
        const hit = lookupNounByLemmaOrSynonym(cand);
        if (hit) {
          const rules = ['Diminutivo morfológico (-inho/-zinho) → partícula Ink'];
          if (hit.rule) rules.push(hit.rule);
          return { entry: hit.entry, plural, scaleParticle: 'Ink', rules };
        }
      }
    }

    // Stage 2B: Portuguese Augmentatives (-zão/-zona/-zões/-zonas/-ão/-ona/-ões/-onas)
    const augMatch = ascii.match(/^(.+?)(zao|zoes|zona|zonas|ao|oes|ona|onas)$/);
    if (augMatch && augMatch[1].length >= 2) {
      const baseStem = augMatch[1];
      const suffix = augMatch[2];
      const plural = suffix.endsWith('s');
      for (const cand of tryBaseStemCandidates(baseStem)) {
        const hit = lookupNounByLemmaOrSynonym(cand);
        if (hit) {
          const rules = ['Aumentativo morfológico (-ão/-zão) → partícula Mö'];
          if (hit.rule) rules.push(hit.rule);
          return { entry: hit.entry, plural, scaleParticle: 'Mö', rules };
        }
      }
    }

    // Stage 2C: Plural & Feminine lemmatization
    const lemmatizedCandidates: Array<{ cand: string; plural: boolean; note: string }> = [];
    if (ascii.endsWith('oes') || ascii.endsWith('aes')) {
      lemmatizedCandidates.push({ cand: `${ascii.slice(0, -3)}ao`, plural: true, note: 'Lematização plural (-ões/-ães → -ão)' });
    }
    if (ascii.endsWith('is') && ascii.length > 3) {
      lemmatizedCandidates.push({ cand: `${ascii.slice(0, -2)}l`, plural: true, note: 'Lematização plural (-is → -l)' });
    }
    if (ascii.endsWith('ns') && ascii.length > 3) {
      lemmatizedCandidates.push({ cand: `${ascii.slice(0, -2)}m`, plural: true, note: 'Lematização plural (-ns → -m)' });
    }
    if (ascii.endsWith('es') && ascii.length > 3) {
      lemmatizedCandidates.push({ cand: ascii.slice(0, -2), plural: true, note: 'Lematização plural (-es → raiz)' });
    }
    if (ascii.endsWith('s') && ascii.length > 2) {
      const singular = ascii.slice(0, -1);
      lemmatizedCandidates.push({ cand: singular, plural: true, note: 'Lematização plural (-s → raiz)' });
      if (singular.endsWith('a')) {
        lemmatizedCandidates.push({ cand: `${singular.slice(0, -1)}o`, plural: true, note: 'Lematização feminino plural (-as → -o)' });
      }
    }
    if (ascii.endsWith('ora')) {
      lemmatizedCandidates.push({ cand: ascii.slice(0, -1), plural: false, note: 'Lematização feminina (-ora → -or)' });
    }
    if (ascii.endsWith('a') && ascii.length > 2) {
      lemmatizedCandidates.push({ cand: `${ascii.slice(0, -1)}o`, plural: false, note: 'Lematização feminina (-a → -o)' });
      lemmatizedCandidates.push({ cand: `${ascii.slice(0, -1)}ao`, plural: false, note: 'Lematização feminina (-ã → -ão)' });
    }

    for (const item of lemmatizedCandidates) {
      const hit = lookupNounByLemmaOrSynonym(item.cand);
      if (hit) {
        const rules = [item.note];
        if (hit.rule) rules.push(hit.rule);
        return { entry: hit.entry, plural: item.plural, rules };
      }
    }

    // Stage 4: Direct Synonym fallback
    const directSyn = PT_SYNONYMS[ascii];
    if (directSyn && !directSyn.particle) {
      const hit = lookupNounDirect(directSyn.target);
      if (hit) {
        return {
          entry: hit.entry,
          plural: hit.plural,
          rules: [`Sinônimo conceitual (PT-BR: ${word} → ${hit.entry.pt})`],
        };
      }
    }

    return undefined;
  };

  const resolveVerbByInfinitive = (
    infinitiveAscii: string,
    tense: VerbTense,
    sourceWord: string,
    extraNote?: string,
  ): VerbResolution | undefined => {
    const direct = verbLemmaMap.get(infinitiveAscii);
    if (direct) {
      return {
        entry: direct,
        tense,
        rules: extraNote ? [extraNote] : [],
      };
    }
    const syn = PT_SYNONYMS[infinitiveAscii];
    if (syn && !syn.particle) {
      const targetEntry = verbLemmaMap.get(stripDiacritics(syn.target));
      if (targetEntry) {
        const rules = extraNote ? [extraNote] : [];
        rules.push(`Sinônimo conceitual (PT-BR: ${sourceWord} → ${targetEntry.pt})`);
        return { entry: targetEntry, tense, rules };
      }
    }
    return undefined;
  };

  const resolveVerb = (word: string, forcedTense?: VerbTense): VerbResolution | undefined => {
    const low = word.toLowerCase();
    const ascii = stripDiacritics(low);

    // Stage 1: Exact / accent-free lookup in lexicon verbMap
    // Guard: "e" without accent is conjunction, only "é" is verb ser!
    if (low !== 'e' && low !== 'a') {
      const exact = verbMap.get(low) ?? (ascii !== 'e' && ascii !== 'a' && ascii !== 'esta' && ascii !== 'ha' ? verbAsciiMap.get(ascii) : undefined);
      if (exact) {
        return { entry: exact.entry, tense: forcedTense ?? exact.tense, rules: [] };
      }
    }
    if (low === 'é') {
      const ser = verbLemmaMap.get('ser');
      if (ser) return { entry: ser, tense: forcedTense ?? 'pres', rules: [] };
    }
    if (low === 'está') {
      const estar = verbLemmaMap.get('estar');
      if (estar) return { entry: estar, tense: forcedTense ?? 'pres', rules: [] };
    }
    if (low === 'há') {
      const existir = verbLemmaMap.get('existir');
      if (existir) {
        return {
          entry: existir,
          tense: forcedTense ?? 'pres',
          rules: ['Reescrita existencial: há → existir'],
        };
      }
    }

    // Stage 3A: Curated irregular verb lookup
    if (low !== 'e' && low !== 'esta' && low !== 'ha') {
      const irr = PT_IRREGULAR_VERBS[ascii];
      if (irr) {
        const hit = resolveVerbByInfinitive(
          stripDiacritics(irr.lemma),
          forcedTense ?? irr.tense,
          word,
          'Lematização verbal irregular (PT-BR → infinitivo)',
        );
        if (hit) return hit;
      }
    }

    // Stage 3B: Direct infinitive synonym (e.g. enxergar -> ver)
    const directSyn = PT_SYNONYMS[ascii];
    if (directSyn && !directSyn.particle) {
      const hit = resolveVerbByInfinitive(
        stripDiacritics(directSyn.target),
        forcedTense ?? 'pres',
        word,
        `Sinônimo conceitual (PT-BR: ${word} → ${directSyn.target})`,
      );
      if (hit) return hit;
    }

    // Stage 3C: Regular Portuguese Verb Stemmer
    const stemRules: Array<{
      re: RegExp;
      conj: 'ar' | 'er' | 'ir';
      tense: VerbTense;
      orthFix?: (stem: string) => string[];
    }> = [
      // Future & Conditional -> fut
      { re: /^(.+?)(arei|aras|ara|aremos|arao|aria|arias|ariamos|ariam)$/, conj: 'ar', tense: 'fut' },
      { re: /^(.+?)(erei|eras|era|eremos|erao|eria|erias|eriamos|eriam)$/, conj: 'er', tense: 'fut' },
      { re: /^(.+?)(irei|iras|ira|iremos|irao|iria|irias|iriamos|iriam)$/, conj: 'ir', tense: 'fut' },
      // Gerund -> pres
      { re: /^(.+?)ando$/, conj: 'ar', tense: 'pres' },
      { re: /^(.+?)endo$/, conj: 'er', tense: 'pres' },
      { re: /^(.+?)indo$/, conj: 'ir', tense: 'pres' },
      // Past Participle -> pass
      { re: /^(.+?)ad[oa]s?$/, conj: 'ar', tense: 'pass' },
      { re: /^(.+?)id[oa]s?$/, conj: 'er', tense: 'pass' },
      { re: /^(.+?)id[oa]s?$/, conj: 'ir', tense: 'pass' },
      // Preterite & Imperfect & Subjunctive Past -> pass
      {
        re: /^(.+?)(ei|aste|ou|amos|aram|ava|avas|avamos|avam|asse|asses|assemos|assem)$/,
        conj: 'ar',
        tense: 'pass',
        orthFix: (s) => {
          const out = [s];
          if (s.endsWith('gu')) out.push(s.slice(0, -1));
          if (s.endsWith('qu')) out.push(`${s.slice(0, -2)}c`);
          if (s.endsWith('c')) out.push(`${s.slice(0, -1)}c`);
          return out;
        },
      },
      {
        re: /^(.+?)(este|eu|eram|ia|ias|iamos|iam|esse|esses|essemos|essem|i)$/,
        conj: 'er',
        tense: 'pass',
      },
      {
        re: /^(.+?)(iste|iu|iram|ia|ias|iamos|iam|isse|isses|issemos|issem|i)$/,
        conj: 'ir',
        tense: 'pass',
      },
      // Present -> pres
      { re: /^(.+?)(o|as|a|amos|am|e|es|emos|em)$/, conj: 'ar', tense: 'pres' },
      { re: /^(.+?)(o|es|e|emos|em|a|as|amos|am)$/, conj: 'er', tense: 'pres' },
      { re: /^(.+?)(o|es|e|imos|em|a|as|amos|am)$/, conj: 'ir', tense: 'pres' },
    ];

    for (const rule of stemRules) {
      const m = ascii.match(rule.re);
      if (!m || m[1].length < 2) continue;
      const stems = rule.orthFix ? rule.orthFix(m[1]) : [m[1]];
      for (const st of stems) {
        const inf = `${st}${rule.conj}`;
        const hit = resolveVerbByInfinitive(
          inf,
          forcedTense ?? rule.tense,
          word,
          `Lematização verbal automática (${word} → ${inf})`,
        );
        if (hit) return hit;
      }
    }

    return undefined;
  };

  const resolveAdj = (word: string): AdjResolution | undefined => {
    const low = word.toLowerCase();
    const ascii = stripDiacritics(low);

    // Scale modifiers -> Ink / Mö
    const synDirect = PT_SYNONYMS[ascii];
    if (synDirect?.particle) {
      return {
        particle: synDirect.particle,
        rules: [`Modificador de escala (${word} → partícula ${synDirect.particle})`],
      };
    }

    // Stage 1: Exact / accent-free
    const exact = adjMap.get(low) ?? adjAsciiMap.get(ascii);
    if (exact) return { entry: exact, rules: [] };

    // Stage 2: Feminine / Plural normalization
    const candidates: Array<{ cand: string; note: string }> = [];
    if (ascii.endsWith('osas')) {
      candidates.push({ cand: `${ascii.slice(0, -4)}oso`, note: 'Lematização adjetival (-osas → -oso)' });
    }
    if (ascii.endsWith('osa')) {
      candidates.push({ cand: `${ascii.slice(0, -3)}oso`, note: 'Lematização adjetival (-osa → -oso)' });
    }
    if (ascii.endsWith('oras')) {
      candidates.push({ cand: `${ascii.slice(0, -4)}or`, note: 'Lematização adjetival (-oras → -or)' });
    }
    if (ascii.endsWith('ora')) {
      candidates.push({ cand: `${ascii.slice(0, -3)}or`, note: 'Lematização adjetival (-ora → -or)' });
    }
    if (ascii.endsWith('is') && ascii.length > 3) {
      candidates.push({ cand: `${ascii.slice(0, -2)}l`, note: 'Lematização plural adjetival (-is → -l)' });
    }
    if (ascii.endsWith('es') && ascii.length > 3) {
      candidates.push({ cand: ascii.slice(0, -2), note: 'Lematização plural adjetival (-es → raiz)' });
    }
    if (ascii.endsWith('as') && ascii.length > 3) {
      candidates.push({ cand: `${ascii.slice(0, -2)}o`, note: 'Lematização feminino plural (-as → -o)' });
      candidates.push({ cand: ascii.slice(0, -1), note: 'Lematização plural adjetival (-s → raiz)' });
    }
    if (ascii.endsWith('s') && ascii.length > 2) {
      candidates.push({ cand: ascii.slice(0, -1), note: 'Lematização plural adjetival (-s → raiz)' });
    }
    if (ascii.endsWith('a') && ascii.length > 2) {
      candidates.push({ cand: `${ascii.slice(0, -1)}o`, note: 'Lematização feminina (-a → -o)' });
    }

    for (const c of candidates) {
      const hit = adjAsciiMap.get(c.cand);
      if (hit) return { entry: hit, rules: [c.note] };
      const syn = PT_SYNONYMS[c.cand];
      if (syn) {
        if (syn.particle) {
          return { particle: syn.particle, rules: [c.note, `Modificador de escala (${word} → ${syn.particle})`] };
        }
        const synHit = adjAsciiMap.get(stripDiacritics(syn.target));
        if (synHit) {
          return {
            entry: synHit,
            rules: [c.note, `Sinônimo conceitual (PT-BR: ${word} → ${synHit.pt})`],
          };
        }
      }
    }

    // Stage 4: Direct Synonym
    if (synDirect && !synDirect.particle) {
      const synHit = adjAsciiMap.get(stripDiacritics(synDirect.target));
      if (synHit) {
        return {
          entry: synHit,
          rules: [`Sinônimo conceitual (PT-BR: ${word} → ${synHit.pt})`],
        };
      }
    }

    return undefined;
  };

  const resolveOther = (word: string): { entry: LexiconEntry; rules: string[] } | undefined => {
    const low = word.toLowerCase();
    const ascii = stripDiacritics(low);
    const exact = otherMap.get(low) ?? (low !== 'é' && low !== 'está' ? otherAsciiMap.get(ascii) : undefined);
    if (exact) return { entry: exact, rules: [] };

    const syn = PT_SYNONYMS[ascii];
    if (syn && !syn.particle) {
      const target = otherMap.get(syn.target.toLowerCase()) ?? otherAsciiMap.get(stripDiacritics(syn.target));
      if (target) {
        return {
          entry: target,
          rules: [`Sinônimo conceitual (PT-BR: ${word} → ${target.pt})`],
        };
      }
    }
    return undefined;
  };

  return {
    nounMap,
    nounAsciiMap,
    verbMap,
    verbAsciiMap,
    verbLemmaMap,
    adjMap,
    adjAsciiMap,
    otherMap,
    otherAsciiMap,
    resolveNoun,
    resolveVerb,
    resolveAdj,
    resolveOther,
  };
}

// ============================================================================
// Clause Rewriting & Idea-Based SVO Normalization (PT-BR -> OCL SVO)
// ============================================================================

function restoreEncliticVerbBase(verbPart: string, suffix: string): string {
  const low = verbPart.toLowerCase();
  // Handle -lo/-la/-los/-las where infinitive -r was dropped and accent added (vê-lo -> ver, amá-lo -> amar, esquecê-lo -> esquecer)
  if (/^l[oa]s?$/.test(suffix)) {
    if (low === 'vê' || low === 've') return 'ver';
    if (low === 'pô' || low === 'po') return 'pôr';
    if (low.endsWith('á')) return `${verbPart.slice(0, -1)}ar`;
    if (low.endsWith('ê')) return `${verbPart.slice(0, -1)}er`;
    if (low.endsWith('í')) return `${verbPart.slice(0, -1)}ir`;
    if (low.endsWith('a') || low.endsWith('e') || low.endsWith('i')) return `${verbPart}r`;
  }
  return verbPart;
}

function isIrPresentAux(word: string): boolean {
  return ['vou', 'vais', 'vai', 'vamos', 'vao'].includes(stripDiacritics(word));
}

function getEstarAuxTense(word: string): VerbTense | null {
  const ascii = stripDiacritics(word);
  if (['estou', 'estas', 'esta', 'estamos', 'estao'].includes(ascii) && word.toLowerCase() !== 'esta') {
    return 'pres';
  }
  if (['estava', 'estavas', 'estavamos', 'estavam', 'estive', 'estiveste', 'esteve', 'estivemos', 'estiveram'].includes(ascii)) {
    return 'pass';
  }
  if (['estarei', 'estaras', 'estara', 'estaremos', 'estarao'].includes(ascii)) {
    return 'fut';
  }
  return null;
}

function getTerHaverAuxTense(word: string): VerbTense | null {
  const ascii = stripDiacritics(word);
  if (['tenho', 'tens', 'tem', 'temos'].includes(ascii)) return 'pres';
  if (['tinha', 'tinhas', 'tinhamos', 'tinham', 'tive', 'tiveste', 'teve', 'tivemos', 'tiveram', 'havia', 'haviam'].includes(ascii)) {
    return 'pass';
  }
  if (['terei', 'teras', 'tera', 'teremos', 'terao'].includes(ascii)) return 'fut';
  return null;
}

function isPortugueseInfinitive(word: string, idx: PtLookupIndex): boolean {
  const ascii = stripDiacritics(word);
  if (!/(ar|er|ir|or)$/.test(ascii) || ascii.length < 3) return false;
  return Boolean(idx.resolveVerb(word));
}

function isPortugueseGerund(word: string, idx: PtLookupIndex): boolean {
  const ascii = stripDiacritics(word);
  if (!/(ando|endo|indo)$/.test(ascii) || ascii.length < 5) return false;
  return Boolean(idx.resolveVerb(word));
}

function isPortugueseParticiple(word: string, idx: PtLookupIndex): boolean {
  const ascii = stripDiacritics(word);
  if (['visto', 'feito', 'dito', 'escrito', 'aberto', 'posto', 'sido', 'tido', 'estado', 'ido'].includes(ascii)) {
    return Boolean(idx.resolveVerb(word));
  }
  if (!/(ado|ido)$/.test(ascii) || ascii.length < 4) return false;
  return Boolean(idx.resolveVerb(word));
}

function tokenIsLikelyVerb(
  tok: NormalizedClauseToken,
  prevTok: NormalizedClauseToken | undefined,
  idx: PtLookupIndex,
): boolean {
  if (tok.forcedRole === 'verb') return true;
  if (
    tok.forcedRole === 'negation' ||
    tok.forcedRole === 'particle' ||
    tok.forcedRole === 'preposition' ||
    tok.isCliticObject ||
    tok.isParticleDirect
  ) {
    return false;
  }
  const low = tok.text.toLowerCase();
  if (PT_ARTICLES.has(low) || isPtNegation(low)) return false;
  // Disambiguate homographs like "o caminho", "o sonho" (article + noun -> noun, not 1sg verb!)
  if (prevTok) {
    const prevLow = prevTok.text.toLowerCase();
    const prevAscii = stripDiacritics(prevLow);
    if (
      PT_ARTICLES.has(prevLow) ||
      ['meu', 'minha', 'teu', 'tua', 'seu', 'sua', 'nosso', 'nossa', 'este', 'esta', 'aquele', 'aquela', 'em', 'de', 'sobre', 'para', 'por', 'com'].includes(prevAscii)
    ) {
      if (idx.resolveNoun(tok.text)) return false;
    }
  }
  // If exact noun/pronoun/conjunction/preposition and not verb
  if (idx.otherMap.has(low) && low !== 'é') return false;
  return Boolean(idx.resolveVerb(tok.text, tok.forcedTense));
}

function tokenIsLikelyNoun(
  tok: NormalizedClauseToken,
  prevTok: NormalizedClauseToken | undefined,
  idx: PtLookupIndex,
): boolean {
  if (tok.forcedRole === 'verb' || tok.forcedRole === 'negation' || tok.forcedRole === 'preposition' || tok.isCliticObject || tok.isParticleDirect) {
    return false;
  }
  const low = tok.text.toLowerCase();
  if (PT_ARTICLES.has(low) || isPtNegation(low) || PT_SUBJECT_PRONOUNS.has(stripDiacritics(low))) return false;
  const [base] = tok.text.split('-');
  if (prevTok && PT_ARTICLES.has(prevTok.text.toLowerCase())) {
    return Boolean(idx.resolveNoun(base));
  }
  // Avoid treating pure verbs as nouns
  if (idx.verbMap.has(low) && !idx.nounMap.has(low)) return false;
  return Boolean(idx.resolveNoun(base));
}

export function normalizePortugueseClause(
  rawTokens: string[],
  data: OclLexiconData,
): NormalizedClauseToken[] {
  const idx = buildPtLookupIndex(data);
  if (rawTokens.length === 0) return [];

  const initiallyCapitalized = isCapitalized(rawTokens[0]);

  // --------------------------------------------------------------------------
  // Step 1: Expand PT-BR contractions & split enclitic hyphenated verbs
  // --------------------------------------------------------------------------
  let tokens: NormalizedClauseToken[] = [];
  for (const raw of rawTokens) {
    const low = raw.toLowerCase();

    // 1A: Enclitic hyphenated verbs (e.g., ama-me, diga-nos, vê-lo) — never split Hena- or OCL honorifics
    if (raw.includes('-') && !/^hena-/i.test(raw)) {
      const dashParts = raw.split('-');
      const lastSuffix = dashParts[dashParts.length - 1].toLowerCase();
      if (dashParts.length === 2 && ENCLITIC_SUFFIX_TO_OBJECT[lastSuffix]) {
        const restoredVerb = restoreEncliticVerbBase(dashParts[0], lastSuffix);
        if (idx.resolveVerb(restoredVerb)) {
          const objPronoun = ENCLITIC_SUFFIX_TO_OBJECT[lastSuffix];
          tokens.push({
            text: matchCase(raw, restoredVerb),
            originalText: raw,
            forcedRole: 'verb',
            extraRules: [`Ênclise decomposta (${raw} → verbo + objeto)`],
          });
          tokens.push({
            text: objPronoun,
            originalText: `-${lastSuffix}`,
            forcedRole: 'object',
            isCliticObject: true,
            extraRules: ['Reordenação SVO: pronome enclítico em posição de Objeto'],
          });
          continue;
        }
      }
    }

    // 1B: PT-BR Contractions
    const contraction = PT_CONTRACTIONS[low];
    if (contraction) {
      tokens.push({
        text: matchCase(raw, contraction.parts[0]),
        originalText: raw,
        forcedRole: contraction.firstRole,
        extraRules: [`Contração PT-BR expandida (${contraction.label})`],
      });
      tokens.push({
        text: contraction.parts[1],
        originalText: raw,
        extraRules: [`Contração PT-BR expandida (${contraction.label})`],
      });
      continue;
    }

    tokens.push({
      text: raw,
      originalText: raw,
      extraRules: [],
    });
  }

  // --------------------------------------------------------------------------
  // Step 2: Standalone Negation check (isolated by punctuation or alone)
  // --------------------------------------------------------------------------
  if (tokens.length === 1 && isPtNegation(tokens[0].text)) {
    return [
      {
        ...tokens[0],
        forcedRole: 'negation',
        isStandaloneNegation: true,
        isParticleDirect: 'Nia',
        extraRules: ['Negação isolada: Nia'],
      },
    ];
  }

  // --------------------------------------------------------------------------
  // Step 3: Idiomatic PT-BR Expressions -> Underlying Meaning
  // --------------------------------------------------------------------------
  const afterIdioms: NormalizedClauseToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    const curAscii = stripDiacritics(cur.text);

    // 3A: State idioms: "estar com (muito)? <medo|fome|sede|frio|calor|raiva|sono|dor>" -> "sentir/ter + <noun>"
    const estarTense = getEstarAuxTense(cur.text);
    if (estarTense && tokens[i + 1] && stripDiacritics(tokens[i + 1].text) === 'com') {
      let stateIdx = i + 2;
      let intensifier: NormalizedClauseToken | undefined;
      if (
        tokens[stateIdx] &&
        ['muito', 'muita', 'muitos', 'muitas'].includes(stripDiacritics(tokens[stateIdx].text))
      ) {
        intensifier = tokens[stateIdx];
        stateIdx++;
      }
      const stateTok = tokens[stateIdx];
      if (stateTok && STATE_IDIOM_NOUNS.has(stripDiacritics(stateTok.text))) {
        const replacementVerb = idx.verbLemmaMap.has('sentir') ? 'sentir' : 'ter';
        afterIdioms.push({
          text: matchCase(cur.text, replacementVerb),
          originalText: `${cur.originalText} ${tokens[i + 1].originalText}`,
          forcedTense: estarTense,
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            `Reescrita idiomática: estar com ${stateTok.text.toLowerCase()} → ${replacementVerb} ${stateTok.text.toLowerCase()}`,
          ],
        });
        if (intensifier) {
          afterIdioms.push(intensifier);
        }
        afterIdioms.push(stateTok);
        i = stateIdx;
        continue;
      }
    }

    // 3B: Obligation idioms: "ter que / ter de + infinitive" -> "dever/precisar + infinitive"
    const terTense = getTerHaverAuxTense(cur.text);
    if (
      terTense &&
      tokens[i + 1] &&
      ['que', 'de'].includes(stripDiacritics(tokens[i + 1].text)) &&
      tokens[i + 2] &&
      isPortugueseInfinitive(tokens[i + 2].text, idx)
    ) {
      const modalVerb = idx.verbLemmaMap.has('dever') ? 'dever' : 'precisar';
      afterIdioms.push({
        text: matchCase(cur.text, modalVerb),
        originalText: `${cur.originalText} ${tokens[i + 1].originalText}`,
        forcedTense: terTense,
        forcedRole: 'verb',
        extraRules: [
          ...cur.extraRules,
          `Reescrita idiomática: ${cur.text.toLowerCase()} ${tokens[i + 1].text.toLowerCase()} → ${modalVerb}`,
        ],
      });
      i += 1; // skip "que"/"de", leave infinitive to be processed next
      continue;
    }

    // 3C: Existential idioms: "há / havia / haverá" -> "existir"
    if (cur.text.toLowerCase() === 'há' || ['havia', 'houve', 'havera'].includes(curAscii)) {
      const exTense: VerbTense =
        cur.text.toLowerCase() === 'há' ? 'pres' : curAscii === 'havera' ? 'fut' : 'pass';
      afterIdioms.push({
        text: matchCase(cur.text, 'existir'),
        originalText: cur.originalText,
        forcedTense: exTense,
        forcedRole: 'verb',
        extraRules: [...cur.extraRules, `Reescrita existencial: ${cur.text.toLowerCase()} → existir`],
      });
      continue;
    }

    afterIdioms.push(cur);
  }
  tokens = afterIdioms;

  // 3D: Governing preposition elision ("gostar de", "precisar de", "lembrar de", "esquecer de")
  const afterGov: NormalizedClauseToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    const resolvedV = tokenIsLikelyVerb(cur, tokens[i - 1], idx) ? idx.resolveVerb(cur.text, cur.forcedTense) : undefined;
    if (
      resolvedV &&
      GOVERNING_DE_VERBS.has(stripDiacritics(resolvedV.entry.pt)) &&
      tokens[i + 1] &&
      stripDiacritics(tokens[i + 1].text) === 'de'
    ) {
      afterGov.push({
        ...cur,
        extraRules: [
          ...cur.extraRules,
          `Regência direta OCL: elisão da preposição gramatical 'de' após '${resolvedV.entry.pt}'`,
        ],
      });
      i += 1; // drop 'de'
      continue;
    }
    afterGov.push(cur);
  }
  tokens = afterGov;

  // --------------------------------------------------------------------------
  // Step 4: Analytical / Periphrastic Verb Tenses -> OCL Absolute Tenses
  // --------------------------------------------------------------------------
  const afterPeriphrastic: NormalizedClauseToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];

    // 4A: ir (present) + [optional clitic] + infinitive -> Future (-ra)
    if (isIrPresentAux(cur.text)) {
      const next1 = tokens[i + 1];
      const next2 = tokens[i + 2];
      if (next1 && isPortugueseInfinitive(next1.text, idx)) {
        afterPeriphrastic.push({
          ...next1,
          text: isCapitalized(cur.text) ? matchCase(cur.text, next1.text) : next1.text,
          originalText: `${cur.originalText} ${next1.originalText}`,
          forcedTense: 'fut',
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            ...next1.extraRules,
            `Tempo analítico (${cur.text.toLowerCase()} + ${next1.text.toLowerCase()}) → Futuro absoluto (-ra)`,
          ],
        });
        i += 1;
        continue;
      }
      if (
        next1 &&
        PROCLITIC_TO_OBJECT[next1.text.toLowerCase()] &&
        next2 &&
        isPortugueseInfinitive(next2.text, idx)
      ) {
        // Keep clitic for Step 5 reordering, collapse auxiliary into infinitive
        afterPeriphrastic.push(next1);
        afterPeriphrastic.push({
          ...next2,
          originalText: `${cur.originalText} ${next2.originalText}`,
          forcedTense: 'fut',
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            ...next2.extraRules,
            `Tempo analítico (${cur.text.toLowerCase()} + ${next2.text.toLowerCase()}) → Futuro absoluto (-ra)`,
          ],
        });
        i += 2;
        continue;
      }
    }

    // 4B: estar + [optional clitic] + gerund -> Present (estou) / Past -em (estava) / Future -ra (estarei)
    const estarT = getEstarAuxTense(cur.text);
    if (estarT) {
      const next1 = tokens[i + 1];
      const next2 = tokens[i + 2];
      if (next1 && isPortugueseGerund(next1.text, idx)) {
        afterPeriphrastic.push({
          ...next1,
          text: isCapitalized(cur.text) ? matchCase(cur.text, next1.text) : next1.text,
          originalText: `${cur.originalText} ${next1.originalText}`,
          forcedTense: estarT,
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            ...next1.extraRules,
            `Tempo progressivo (${cur.text.toLowerCase()} + ${next1.text.toLowerCase()}) → ${
              estarT === 'pass' ? 'Passado absoluto (-em)' : estarT === 'fut' ? 'Futuro absoluto (-ra)' : 'Presente absoluto'
            }`,
          ],
        });
        i += 1;
        continue;
      }
      if (
        next1 &&
        PROCLITIC_TO_OBJECT[next1.text.toLowerCase()] &&
        next2 &&
        isPortugueseGerund(next2.text, idx)
      ) {
        afterPeriphrastic.push(next1);
        afterPeriphrastic.push({
          ...next2,
          originalText: `${cur.originalText} ${next2.originalText}`,
          forcedTense: estarT,
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            ...next2.extraRules,
            `Tempo progressivo (${cur.text.toLowerCase()} + ${next2.text.toLowerCase()}) → ${
              estarT === 'pass' ? 'Passado absoluto (-em)' : 'Presente absoluto'
            }`,
          ],
        });
        i += 2;
        continue;
      }
    }

    // 4C: ter / haver + past participle -> Past (-em)
    const terT = getTerHaverAuxTense(cur.text);
    if (terT) {
      const next1 = tokens[i + 1];
      if (next1 && isPortugueseParticiple(next1.text, idx)) {
        afterPeriphrastic.push({
          ...next1,
          text: isCapitalized(cur.text) ? matchCase(cur.text, next1.text) : next1.text,
          originalText: `${cur.originalText} ${next1.originalText}`,
          forcedTense: 'pass',
          forcedRole: 'verb',
          extraRules: [
            ...cur.extraRules,
            ...next1.extraRules,
            `Tempo composto (${cur.text.toLowerCase()} + ${next1.text.toLowerCase()}) → Passado absoluto (-em)`,
          ],
        });
        i += 1;
        continue;
      }
    }

    afterPeriphrastic.push(cur);
  }
  tokens = afterPeriphrastic;

  // --------------------------------------------------------------------------
  // Step 5: Proclitic Object Pronoun Reordering & Verbal Negation (`an`) Placement
  // --------------------------------------------------------------------------
  let mainVerbIdx = tokens.findIndex((t, i) => tokenIsLikelyVerb(t, tokens[i - 1], idx));

  if (mainVerbIdx !== -1) {
    // 5A: Move pre-verbal proclitic object pronouns (me, te, se, o, a, lhe, nos, vos, os, as, lhes) to right after main verb
    const movedClitics: NormalizedClauseToken[] = [];
    const keptBefore: NormalizedClauseToken[] = [];
    for (let i = 0; i < mainVerbIdx; i++) {
      const tok = tokens[i];
      const low = tok.text.toLowerCase();
      const objTarget = PROCLITIC_TO_OBJECT[low];
      // Distinguish "o/a/os/as" as clitic vs article: clitic ONLY when directly before the main verb (or before another clitic before main verb)
      const isAmbiguousArticle = ['o', 'a', 'os', 'as'].includes(low);
      const isAmbiguousNos = low === 'nos' && tok.originalText.toLowerCase() === 'nós';
      const directlyPreVerbal = i === mainVerbIdx - 1;
      const isSeConjunction = low === 'se' && i === 0;

      if (
        objTarget &&
        !isAmbiguousNos &&
        !isSeConjunction &&
        (!isAmbiguousArticle || directlyPreVerbal) &&
        !tok.forcedRole
      ) {
        // Also avoid mistaking "nos" from expanded "em + os" or subject "nós"
        if (low === 'nos' && (i === 0 || tok.extraRules.some((r) => r.includes('Contração')))) {
          keptBefore.push(tok);
          continue;
        }
        movedClitics.push({
          text: objTarget,
          originalText: tok.originalText,
          forcedRole: 'object',
          isCliticObject: true,
          extraRules: [
            ...tok.extraRules,
            `Reordenação SVO: pronome oblíquo '${tok.text.toLowerCase()}' movido para Objeto`,
          ],
        });
      } else {
        keptBefore.push(tok);
      }
    }

    if (movedClitics.length > 0) {
      const verbTok = tokens[mainVerbIdx];
      const afterVerb = tokens.slice(mainVerbIdx + 1);
      tokens = [...keptBefore, verbTok, ...movedClitics, ...afterVerb];
      mainVerbIdx = keptBefore.length;
    }

    // 5B: Place verbal negation `an` immediately before main verb
    const negIndices: number[] = [];
    tokens.forEach((t, i) => {
      if (isPtNegation(t.text)) negIndices.push(i);
    });

    if (negIndices.length > 0) {
      const firstNeg = tokens[negIndices[0]];
      const wasDisplaced = negIndices[0] !== mainVerbIdx - 1;
      const withoutNeg = tokens.filter((_, i) => !negIndices.includes(i));
      const newVerbIdx = withoutNeg.findIndex((t, i) => tokenIsLikelyVerb(t, withoutNeg[i - 1], idx));
      if (newVerbIdx !== -1) {
        const negToken: NormalizedClauseToken = {
          text: 'an',
          originalText: firstNeg.originalText,
          forcedRole: 'negation',
          isParticleDirect: 'an',
          extraRules: [
            ...firstNeg.extraRules,
            'Partícula de Negação verbal: an (posição pré-verbal)',
            ...(wasDisplaced ? ['Reordenação SVO: negação an anteposta ao núcleo verbal'] : []),
          ],
        };
        tokens = [
          ...withoutNeg.slice(0, newVerbIdx),
          negToken,
          ...withoutNeg.slice(newVerbIdx),
        ];
        mainVerbIdx = newVerbIdx + 1;
      }
    }
  } else {
    // Clause without verb containing 'não' (not standalone): mark 'an' in place
    tokens = tokens.map((t) =>
      isPtNegation(t.text)
        ? {
            ...t,
            text: 'an',
            forcedRole: 'negation',
            isParticleDirect: 'an',
            extraRules: [...t.extraRules, 'Partícula de Negação: an'],
          }
        : t,
    );
  }

  // --------------------------------------------------------------------------
  // Step 6: Inverted VS Subject Reordering ("Chegou a noite" -> "A noite chegou")
  // --------------------------------------------------------------------------
  mainVerbIdx = tokens.findIndex((t, i) => tokenIsLikelyVerb(t, tokens[i - 1], idx));
  const hasPreVerbalSubject =
    mainVerbIdx > 0 &&
    tokens.slice(0, mainVerbIdx).some((t) => t.forcedRole !== 'negation' && t.isParticleDirect !== 'an' && t.text.toLowerCase() !== 'ha');

  if (mainVerbIdx !== -1 && !hasPreVerbalSubject) {
    const verbTok = tokens[mainVerbIdx];
    const verbRes = idx.resolveVerb(verbTok.text, verbTok.forcedTense);
    const verbLemma = verbRes ? stripDiacritics(verbRes.entry.pt) : '';
    const isInvertible = VS_INVERTIBLE_VERBS.has(verbLemma) && verbLemma !== 'existir';
    const nextIdx = mainVerbIdx + 1;

    if (isInvertible && nextIdx < tokens.length) {
      // Capture post-verbal subject NP: [article?] + [pre-adj?] + noun + [post-adj?]
      let npEnd = nextIdx;
      let sawNoun = false;
      if (PT_ARTICLES.has(tokens[npEnd].text.toLowerCase())) {
        npEnd++;
      }
      if (npEnd < tokens.length && idx.resolveAdj(tokens[npEnd].text) && !idx.resolveNoun(tokens[npEnd].text)) {
        npEnd++;
      }
      if (npEnd < tokens.length && tokenIsLikelyNoun(tokens[npEnd], tokens[npEnd - 1], idx)) {
        sawNoun = true;
        npEnd++;
        // Optional trailing adjective belonging to subject NP
        if (npEnd < tokens.length && idx.resolveAdj(tokens[npEnd].text) && !tokenIsLikelyVerb(tokens[npEnd], tokens[npEnd - 1], idx)) {
          npEnd++;
        }
      }

      if (sawNoun) {
        const subjectNp = tokens.slice(nextIdx, npEnd).map((t, sIdx) => ({
          ...t,
          extraRules:
            sIdx === 0
              ? [...t.extraRules, 'Reordenação SVO: sujeito posposto movido para posição inicial (VS → SVO)']
              : t.extraRules,
        }));
        const verbCluster = tokens.slice(0, mainVerbIdx + 1).map((t) => ({
          ...t,
          text: lowercaseFirst(t.text),
        }));
        const remainder = tokens.slice(npEnd);
        tokens = [...subjectNp, ...verbCluster, ...remainder];
      }
    }
  }

  // --------------------------------------------------------------------------
  // Step 7: Modifier & Adjective Order Normalization
  //   - Pre-nominal "pequeno/grande" -> Ink / Mö
  //   - Pre-nominal descriptive adjectives ("antiga espada") -> Noun + Adjective
  // --------------------------------------------------------------------------
  const afterModifiers: NormalizedClauseToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    const next = tokens[i + 1];

    if (
      !cur.forcedRole &&
      !cur.isParticleDirect &&
      next &&
      tokenIsLikelyNoun(next, cur, idx) &&
      !tokenIsLikelyVerb(cur, tokens[i - 1], idx)
    ) {
      const adjRes = idx.resolveAdj(cur.text);
      if (adjRes?.particle) {
        afterModifiers.push({
          text: adjRes.particle,
          originalText: cur.originalText,
          forcedRole: 'particle',
          isParticleDirect: adjRes.particle,
          extraRules: [
            ...cur.extraRules,
            `Modificador de escala pré-nominal (${cur.text.toLowerCase()} → partícula ${adjRes.particle})`,
          ],
        });
        continue;
      }
      if (adjRes?.entry && !idx.resolveNoun(cur.text)) {
        // Swap pre-nominal adjective + noun -> Noun + Adjective
        const swappedNoun: NormalizedClauseToken = {
          ...next,
          text: isCapitalized(cur.text) ? capitalize(next.text) : next.text,
          extraRules: [
            ...next.extraRules,
            `Ordem nominal OCL: adjetivo '${cur.text.toLowerCase()}' padronizado pós-substantivo (Substantivo + Adjetivo)`,
          ],
        };
        const swappedAdj: NormalizedClauseToken = {
          ...cur,
          text: lowercaseFirst(cur.text),
          forcedRole: 'modifier',
          extraRules: [
            ...cur.extraRules,
            'Ordem nominal OCL: adjetivo pós-substantivo (Substantivo + Adjetivo)',
          ],
        };
        afterModifiers.push(swappedNoun, swappedAdj);
        i += 1;
        continue;
      }
    }

    afterModifiers.push(cur);
  }
  tokens = afterModifiers;

  // Ensure initial capitalization stays on first token if clause began capitalized
  if (initiallyCapitalized && tokens.length > 0 && !tokens[0].isParticleDirect) {
    tokens[0] = { ...tokens[0], text: capitalize(tokens[0].text) };
  }

  return tokens;
}

// ============================================================================
// PT-BR -> LC Translator
// ============================================================================

function splitCoordinatedSubclauses(rawTokens: string[], idx: PtLookupIndex): Array<{ tokens: string[]; conj?: string }> {
  // Split on coordinating conjunctions (e, mas, porque, ou, etc.) ONLY if there is a verb before AND after
  const result: Array<{ tokens: string[]; conj?: string }> = [];
  let start = 0;

  const hasVerbInRange = (from: number, to: number): boolean => {
    for (let k = from; k < to; k++) {
      const w = rawTokens[k];
      const low = w.toLowerCase();
      if (PT_ARTICLES.has(low) || isPtNegation(low) || PT_SUBJECT_PRONOUNS.has(stripDiacritics(low))) continue;
      if (isIrPresentAux(w) || getEstarAuxTense(w) || getTerHaverAuxTense(w)) return true;
      if (w.includes('-') && !/^hena-/i.test(w)) {
        const [b, s] = w.split('-');
        if (s && ENCLITIC_SUFFIX_TO_OBJECT[s.toLowerCase()] && idx.resolveVerb(restoreEncliticVerbBase(b, s.toLowerCase()))) {
          return true;
        }
      }
      const prevLow = k > from ? rawTokens[k - 1].toLowerCase() : '';
      if (PT_ARTICLES.has(prevLow) && idx.resolveNoun(w)) continue;
      if (idx.otherMap.has(low) && low !== 'é') continue;
      if (idx.resolveVerb(w)) return true;
    }
    return false;
  };

  for (let i = 1; i < rawTokens.length - 1; i++) {
    const ascii = stripDiacritics(rawTokens[i]);
    if (CLAUSE_SPLIT_CONJUNCTIONS.has(ascii)) {
      if (hasVerbInRange(start, i) && hasVerbInRange(i + 1, rawTokens.length)) {
        result.push({ tokens: rawTokens.slice(start, i), conj: rawTokens[i] });
        start = i + 1;
      }
    }
  }
  result.push({ tokens: rawTokens.slice(start) });
  return result;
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

  const idx = buildPtLookupIndex(data);
  let clauseIndex = 0;

  const lines = sourceText.split('\n');
  const translatedLines = lines.map((line) => {
    if (!line.trim()) return '';
    const segments =
      line.match(/[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+|[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ\s-]+|\s+/g) ?? [];
    const wordTokens: string[] = [];
    const outputChunks: string[] = [];

    const translateNormalizedSubclause = (subTokens: NormalizedClauseToken[]): string[] => {
      let seenVerb = false;
      const clauseOut: string[] = [];

      for (let i = 0; i < subTokens.length; i++) {
        const tok = subTokens[i];
        const raw = tok.text;
        const lower = raw.toLowerCase();
        const ascii = stripDiacritics(lower);

        // 1. Direct normalized particles (Nia, an, Ink, Mö, Ha)
        if (tok.isParticleDirect) {
          const outForm =
            tok.isParticleDirect === 'Nia'
              ? matchCase(tok.originalText, 'Nia')
              : tok.isParticleDirect;
          const rules = tok.extraRules.length > 0 ? tok.extraRules : [`Partícula OCL: ${outForm}`];
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(outForm);
          analyzedTokens.push({
            source: tok.originalText,
            target: outForm,
            lcForm: outForm,
            slot: 'Partícula',
            classe: tok.isParticleDirect === 'Nia' || tok.isParticleDirect === 'an' ? 'Negação' : 'Partícula',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(outForm),
          });
          continue;
        }

        // 2. Already-LC particles typed directly by user (an, Nia, Ink, Mö, Ha, Hena-)
        if (['an', 'nia', 'ink', 'mö', 'ha', 'hena-'].includes(lower) || raw.startsWith('Hena-')) {
          const rules = [...tok.extraRules, `Partícula OCL preservada: ${raw}`];
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(raw);
          analyzedTokens.push({
            source: tok.originalText,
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

        // 3. Fused PT-BR comitative oblique pronouns (comigo, contigo, consigo, conosco, convosco) -> Hena-
        const fusedCom = COMITATIVE_PRONOUN_FUSION[ascii];
        if (fusedCom) {
          const varied = applyVariationToLC(fusedCom.lcForm, undefined, variation);
          const finalForm = matchCase(raw, varied.form);
          const rules = [
            ...tok.extraRules,
            `Fusão comitativa oblíqua: ${raw.toLowerCase()} → ${fusedCom.lcForm}`,
          ];
          if (varied.ruleTag) rules.push(varied.ruleTag);
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: tok.originalText,
            target: finalForm,
            lcForm: finalForm,
            slot: seenVerb ? 'Objeto' : 'Modificador',
            classe: 'Pronome (Comitativo)',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            phonetics: analyzeWordPhonetics(finalForm),
          });
          continue;
        }

        // 4. Preposition "com" + oblique pronoun or noun -> Hena- fusion
        if (lower === 'com' && subTokens[i + 1]) {
          const nextTok = subTokens[i + 1];
          const nextAscii = stripDiacritics(nextTok.text);

          // 4A: "com" + oblique/personal pronoun -> Hena-<pronoun>
          const obl = OBLIQUE_AFTER_COM[nextAscii];
          if (obl) {
            const varied = applyVariationToLC(obl.lcForm, undefined, variation);
            const finalForm = matchCase(raw, varied.form);
            const rules = [
              ...tok.extraRules,
              `Fusão comitativa oblíqua: com ${nextTok.text.toLowerCase()} → ${obl.lcForm}`,
            ];
            if (varied.ruleTag) rules.push(varied.ruleTag);
            rules.forEach((r) => appliedRulesSet.add(r));
            clauseOut.push(finalForm);
            analyzedTokens.push({
              source: `${tok.originalText} ${nextTok.originalText}`,
              target: finalForm,
              lcForm: finalForm,
              slot: seenVerb ? 'Objeto' : 'Modificador',
              classe: 'Pronome (Comitativo)',
              rules,
              honorificsApplied: [],
              isPlural: false,
              isNature: false,
              phonetics: analyzeWordPhonetics(finalForm),
            });
            i += 1;
            continue;
          }

          // 4B: "com" + [optional article] + noun -> Hena-<noun>
          let nounIdx = i + 1;
          let skippedArt = '';
          if (PT_ARTICLES.has(nextTok.text.toLowerCase()) && subTokens[i + 2]) {
            skippedArt = `${nextTok.originalText} `;
            nounIdx = i + 2;
          }
          const targetNounTok = subTokens[nounIdx];
          const nounRes = targetNounTok ? idx.resolveNoun(targetNounTok.text.split('-')[0]) : undefined;
          if (nounRes) {
            const varied = applyVariationToLC(nounRes.entry.lc, nounRes.entry, variation);
            const honorificsApplied: string[] = [];
            if (nounRes.entry.honorificoSugerido && variation !== 'coloquial') {
              honorificsApplied.push(nounRes.entry.honorificoSugerido);
            }
            const suffixed = buildHonorificWord(
              varied.form,
              honorificsApplied,
              nounRes.plural,
              variation === 'coloquial',
            );
            const form = `Hena-${suffixed}`;
            const rules = [
              ...tok.extraRules,
              ...nounRes.rules,
              'Partícula Companhia: Hena-',
            ];
            if (nounRes.plural) rules.push('Plural nominal: -is');
            if (varied.ruleTag) rules.push(varied.ruleTag);
            rules.forEach((r) => appliedRulesSet.add(r));
            clauseOut.push(form);
            analyzedTokens.push({
              source: `${tok.originalText} ${skippedArt}${targetNounTok.originalText}`,
              target: form,
              lcForm: form,
              slot: seenVerb ? 'Objeto' : 'Modificador',
              classe: 'Substantivo (Comitativo)',
              rules,
              honorificsApplied,
              isPlural: nounRes.plural,
              isNature: Boolean(nounRes.entry.natureza),
              phonetics: analyzeWordPhonetics(form),
            });
            i = nounIdx;
            continue;
          }
        }

        // 5. Articles: Pe / Te / Ne / Ni / Un / Han & Nature Rule Ni (skip if tagged as preposition 'a')
        if (PT_ARTICLES.has(lower) && tok.forcedRole !== 'preposition') {
          // Look ahead past optional Ink/Mö scale particle to inspect the governing noun
          let lookIdx = i + 1;
          if (subTokens[lookIdx]?.isParticleDirect === 'Ink' || subTokens[lookIdx]?.isParticleDirect === 'Mö') {
            lookIdx++;
          }
          const nextTok = subTokens[lookIdx];
          const nextNoun = nextTok ? idx.resolveNoun(nextTok.text.split('-')[0]) : undefined;

          let articleLc: string;
          let articleRule: string;
          let isNature = false;
          let classeLabel = 'Artigo';

          if (nextNoun?.entry.natureza) {
            isNature = true;
            classeLabel = 'Marcador Neutro';
            articleLc = variation === 'lirico' ? 'Sen' : 'Ni';
            articleRule =
              variation === 'lirico'
                ? 'Regra da Natureza: Neutro Ni/Sen (Registro Lírico)'
                : 'Regra da Natureza: Neutro Ni';
          } else if (lower === 'o') {
            articleLc = 'Pe';
            articleRule = 'Artigo definido masculino singular: Pe';
          } else if (lower === 'a') {
            articleLc = 'Te';
            articleRule = 'Artigo definido feminino singular: Te';
          } else if (lower === 'os' || lower === 'as') {
            articleLc = 'Ne';
            articleRule = 'Artigo definido plural: Ne';
          } else if (lower === 'um' || lower === 'uma') {
            articleLc = 'Un';
            articleRule = 'Artigo indefinido singular: Un';
          } else {
            articleLc = 'Han';
            articleRule = 'Artigo indefinido plural: Han';
          }

          const rules = [...tok.extraRules, articleRule];
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(articleLc);
          analyzedTokens.push({
            source: tok.originalText,
            target: articleLc,
            lcForm: articleLc,
            slot: 'Partícula',
            classe: classeLabel,
            rules,
            honorificsApplied: [],
            isPlural: lower === 'os' || lower === 'as' || lower === 'uns' || lower === 'umas',
            isNature,
            phonetics: analyzeWordPhonetics(articleLc),
          });
          continue;
        }

        // 6. Verbs (explicitly forced OR resolved via exact/irregular/stemmer/synonym)
        const verbHit = tokenIsLikelyVerb(tok, subTokens[i - 1], idx)
          ? idx.resolveVerb(raw, tok.forcedTense)
          : undefined;

        if (verbHit) {
          seenVerb = true;
          const varied = applyVariationToLC(verbHit.entry.lc, verbHit.entry, variation);
          const inflected = inflectLcVerb(varied.form, verbHit.tense);
          const finalForm = matchCase(raw, inflected.form);
          const rules = [
            ...tok.extraRules,
            'Ordem SVO: Núcleo Verbal',
            inflected.tenseRule,
            ...verbHit.rules,
          ];
          if (varied.ruleTag) rules.push(varied.ruleTag);
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: tok.originalText,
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

        // 7. Nouns (supports manual honorifics like "mestre-jo", diminutives -> Ink, augmentatives -> Mö, plurals, synonyms)
        const [rawRoot, ...manualParts] = raw.split('-');
        const nounHit =
          tok.forcedRole !== 'preposition' && tok.forcedRole !== 'modifier'
            ? idx.resolveNoun(rawRoot)
            : undefined;

        if (nounHit) {
          const slot: SyntacticSlot =
            tok.forcedRole === 'object' ? 'Objeto' : seenVerb ? 'Objeto' : 'Sujeito';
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

          if (
            honorificsApplied.length === 0 &&
            nounHit.entry.honorificoSugerido &&
            variation !== 'coloquial'
          ) {
            honorificsApplied.push(nounHit.entry.honorificoSugerido);
          }

          // Emit scale particle (Ink / Mö) before noun if morphological diminutive/augmentative triggered
          if (nounHit.scaleParticle) {
            const pRule =
              nounHit.scaleParticle === 'Ink'
                ? 'Diminutivo morfológico (-inho/-zinho) → partícula Ink'
                : 'Aumentativo morfológico (-ão/-zão) → partícula Mö';
            appliedRulesSet.add(pRule);
            clauseOut.push(nounHit.scaleParticle);
            analyzedTokens.push({
              source: tok.originalText,
              target: nounHit.scaleParticle,
              lcForm: nounHit.scaleParticle,
              slot: 'Partícula',
              classe: 'Modificador Analítico',
              rules: [pRule],
              honorificsApplied: [],
              isPlural: false,
              isNature: false,
              phonetics: analyzeWordPhonetics(nounHit.scaleParticle),
            });
          }

          const built = buildHonorificWord(
            varied.form,
            honorificsApplied,
            isPlural,
            variation === 'coloquial',
          );
          const finalForm = nounHit.scaleParticle ? built : matchCase(raw, built);
          const rules = [
            ...tok.extraRules,
            `Desambiguação SVO (${slot})`,
            ...nounHit.rules,
          ];
          if (nounHit.entry.natureza) {
            rules.push('Regra da Natureza: Neutro Ni');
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
            source: tok.originalText,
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

        // 8. Adjectives & Scale Modifiers (Ink / Mö)
        const adjHit = tok.forcedRole !== 'preposition' ? idx.resolveAdj(raw) : undefined;
        if (adjHit) {
          if (adjHit.particle) {
            const rules = [...tok.extraRules, ...adjHit.rules];
            rules.forEach((r) => appliedRulesSet.add(r));
            clauseOut.push(adjHit.particle);
            analyzedTokens.push({
              source: tok.originalText,
              target: adjHit.particle,
              lcForm: adjHit.particle,
              slot: 'Partícula',
              classe: 'Modificador Analítico',
              rules,
              honorificsApplied: [],
              isPlural: false,
              isNature: false,
              phonetics: analyzeWordPhonetics(adjHit.particle),
            });
            continue;
          }
          if (adjHit.entry) {
            const varied = applyVariationToLC(adjHit.entry.lc, adjHit.entry, variation);
            const finalForm = matchCase(raw, varied.form);
            const rules = [
              ...tok.extraRules,
              'Modificador adjetival invariável',
              ...adjHit.rules,
            ];
            if (varied.ruleTag) rules.push(varied.ruleTag);
            rules.forEach((r) => appliedRulesSet.add(r));
            clauseOut.push(finalForm);
            analyzedTokens.push({
              source: tok.originalText,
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
        }

        // 9. Pronouns, Prepositions, Conjunctions, Adverbs, Particles
        const otherHit = idx.resolveOther(raw);
        if (otherHit) {
          const varied = applyVariationToLC(otherHit.entry.lc, otherHit.entry, variation);
          const finalForm = matchCase(raw, varied.form);
          const slot: SyntacticSlot =
            tok.forcedRole === 'object'
              ? 'Objeto'
              : otherHit.entry.classe === 'pronome'
                ? seenVerb
                  ? 'Objeto'
                  : 'Sujeito'
                : otherHit.entry.classe === 'particula'
                  ? 'Partícula'
                  : 'Modificador';
          const classeLabel = formatClassePt(otherHit.entry.classe);
          const rules = [...tok.extraRules, ...otherHit.rules];
          if (otherHit.entry.classe === 'pronome') {
            rules.push(`Desambiguação SVO (${slot})`);
          } else {
            rules.push(`Conectivo normativo (${classeLabel})`);
          }
          if (varied.ruleTag) rules.push(varied.ruleTag);
          rules.forEach((r) => appliedRulesSet.add(r));
          clauseOut.push(finalForm);
          analyzedTokens.push({
            source: tok.originalText,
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

        // 10. Uncodified fallback
        const fallback = `[${raw}]`;
        const rules = [...tok.extraRules, 'Termo fora do léxico JSON v1.0'];
        rules.forEach((r) => appliedRulesSet.add(r));
        clauseOut.push(fallback);
        analyzedTokens.push({
          source: tok.originalText,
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

      return clauseOut;
    };

    const flushClause = () => {
      if (wordTokens.length === 0) return;
      const subclauses = splitCoordinatedSubclauses(wordTokens, idx);
      const combinedOut: string[] = [];

      for (const sub of subclauses) {
        const normalized = normalizePortugueseClause(sub.tokens, data);
        const subOut = translateNormalizedSubclause(normalized);
        combinedOut.push(...subOut);

        if (sub.conj) {
          const conjHit = idx.resolveOther(sub.conj);
          const conjLc = conjHit
            ? applyVariationToLC(conjHit.entry.lc, conjHit.entry, variation).form
            : `[${sub.conj}]`;
          const rules = conjHit
            ? [...conjHit.rules, 'Conectivo normativo (Conjunção)']
            : ['Termo fora do léxico JSON v1.0'];
          rules.forEach((r) => appliedRulesSet.add(r));
          combinedOut.push(conjLc);
          analyzedTokens.push({
            source: sub.conj,
            target: conjLc,
            lcForm: conjLc,
            slot: 'Modificador',
            classe: 'Conjunção',
            rules,
            honorificsApplied: [],
            isPlural: false,
            isNature: false,
            isUncodified: !conjHit,
            phonetics: analyzeWordPhonetics(conjLc),
          });
        }
      }

      // Archaic variation adds ceremonial Ha on opening clause if not present and not standalone Nia
      if (
        variation === 'arcaico' &&
        clauseIndex === 0 &&
        combinedOut.length > 0 &&
        combinedOut[0].toLowerCase() !== 'ha' &&
        combinedOut[0].toLowerCase() !== 'nia'
      ) {
        combinedOut.unshift('Ha');
        appliedRulesSet.add('Variação: Variante Arcaica (vocativo inicial Ha)');
      }

      clauseIndex++;
      outputChunks.push(combinedOut.join(' '));
      wordTokens.length = 0;
    };

    for (const seg of segments) {
      if (/^[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+$/.test(seg) && seg !== '-') {
        wordTokens.push(seg);
      } else if (/^\s+$/.test(seg)) {
        if (
          wordTokens.length === 0 &&
          outputChunks.length > 0 &&
          !outputChunks[outputChunks.length - 1].endsWith(' ')
        ) {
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

// ============================================================================
// LC -> PT-BR Reverse Translator
// ============================================================================

const LC_HENA_PRONOUN_TO_PT: Record<string, string> = {
  rena: 'comigo',
  tula: 'contigo',
  seru: 'com ele',
  sera: 'com ela',
  nomin: 'conosco',
  tulis: 'convosco',
  seruis: 'com eles',
  serais: 'com elas',
};

function detectSubjectPersonFromLc(bareToken: string, isPlural: boolean): number | null {
  if (bareToken === 'rena') return 0; // eu (1sg)
  if (bareToken === 'tula') return 1; // tu (2sg)
  if (bareToken === 'seru' || bareToken === 'sera') return 2; // ele/ela (3sg)
  if (bareToken === 'nomin') return 3; // nós (1pl)
  if (bareToken === 'seruis' || bareToken === 'serais' || bareToken === 'tulis') return 4; // eles/elas/vocês (3pl)
  if (isPlural) return 4;
  return null;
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

  const lcMap = new Map<string, LexiconEntry>();
  const lcAsciiMap = new Map<string, LexiconEntry>();
  for (const entry of data.lexico) {
    if (!lcMap.has(entry.lc.toLowerCase())) {
      lcMap.set(entry.lc.toLowerCase(), entry);
    }
    const bare = stripDiacritics(entry.lc);
    if (!lcAsciiMap.has(bare)) {
      lcAsciiMap.set(bare, entry);
    }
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
    const segments =
      line.match(/[A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ-]+|[^A-Za-zÀ-ÖØ-öø-ÿāēīōūĀĒĪŌŪ\s-]+|\s+/g) ?? [];
    const wordTokens: string[] = [];
    const outputChunks: string[] = [];

    const flushClause = () => {
      if (wordTokens.length === 0) return;
      let seenVerb = false;
      let subjectPersonIdx: number | null = null;
      const ptOut: string[] = [];

      for (let i = 0; i < wordTokens.length; i++) {
        const raw = wordTokens[i];
        const lower = raw.toLowerCase();
        const bare = stripDiacritics(raw);

        // Standalone negation Nia
        if (lower === 'nia') {
          const rendered = matchCase(raw, 'não');
          const rules = ['Negação isolada: Nia'];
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

        // Articles Pe / Te / Ne / Ni / Sen / Un / Han
        if (['pe', 'te', 'ne', 'ni', 'sen', 'un', 'han'].includes(lower)) {
          let lookIdx = i + 1;
          if (
            wordTokens[lookIdx] &&
            ['ink', 'mö'].includes(wordTokens[lookIdx].toLowerCase())
          ) {
            lookIdx++;
          }
          const nextRaw = wordTokens[lookIdx];
          const nextBase = nextRaw ? nextRaw.split('-')[0] : '';
          const nextEntry = nextBase ? lookupLC(nextBase) : undefined;
          const nextPlural = nextRaw
            ? /-is$/i.test(nextRaw) || (/is$/i.test(nextRaw) && !lookupLC(nextRaw))
            : false;
          const fem = nextEntry?.generoPt === 'f';

          let article = 'o';
          let rule = 'Artigo OCL';
          let isNature = false;
          if (lower === 'ni' || lower === 'sen') {
            article = fem ? (nextPlural ? 'as' : 'a') : nextPlural ? 'os' : 'o';
            rule = 'Regra da Natureza: Neutro Ni/Sen';
            isNature = true;
          } else if (lower === 'pe') {
            article = 'o';
            rule = 'Artigo definido masculino: Pe';
          } else if (lower === 'te') {
            article = 'a';
            rule = 'Artigo definido feminino: Te';
          } else if (lower === 'ne') {
            article = fem ? 'as' : 'os';
            rule = 'Artigo definido plural: Ne';
          } else if (lower === 'un') {
            article = fem ? 'uma' : 'um';
            rule = 'Artigo indefinido singular: Un';
          } else if (lower === 'han') {
            article = fem ? 'umas' : 'uns';
            rule = 'Artigo indefinido plural: Han';
          }

          const rendered = i === 0 ? matchCase(raw, article) : article;
          const rules = [rule];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
            lcForm: raw,
            slot: 'Partícula',
            classe: isNature ? 'Marcador da Natureza' : 'Artigo',
            rules,
            honorificsApplied: [],
            isPlural: nextPlural || lower === 'ne' || lower === 'han',
            isNature,
            phonetics: analyzeWordPhonetics(raw),
          });
          continue;
        }

        // Vocative Ha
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

        // Verbal negation an (preserves subject person agreement for the following verb!)
        if (lower === 'an') {
          const rendered = matchCase(raw, 'não');
          const rules = ['Partícula de Negação verbal: an'];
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

        // Analytical scale particles Ink / Mö
        if (lower === 'ink' || lower === 'mö') {
          const baseRendered = lower === 'ink' ? 'pequeno' : 'grande';
          const rendered = i === 0 ? matchCase(raw, baseRendered) : baseRendered;
          const rules = [lower === 'ink' ? 'Partícula Diminutiva: Ink' : 'Partícula Aumentativa: Mö'];
          rules.forEach((r) => appliedRulesSet.add(r));
          ptOut.push(rendered);
          analyzedTokens.push({
            source: raw,
            target: rendered,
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

        // Prefixal company particle Hena- (including oblique pronoun fusion!)
        let hasHena = false;
        let working = raw;
        if (/^hena-/i.test(working)) {
          hasHena = true;
          working = working.slice(5);
          const fusedPt = LC_HENA_PRONOUN_TO_PT[stripDiacritics(working)];
          if (fusedPt) {
            const rendered = i === 0 ? matchCase(raw, fusedPt) : fusedPt;
            const rules = ['Fusão comitativa oblíqua: Hena-'];
            rules.forEach((r) => appliedRulesSet.add(r));
            ptOut.push(rendered);
            analyzedTokens.push({
              source: raw,
              target: rendered,
              lcForm: raw,
              slot: seenVerb ? 'Objeto' : 'Modificador',
              classe: 'Pronome (Comitativo)',
              rules,
              honorificsApplied: [],
              isPlural: false,
              isNature: false,
              phonetics: analyzeWordPhonetics(raw),
            });
            continue;
          }
        }

        // Parse hyphenated honorifics + plural -is
        const parts = working.split('-').filter(Boolean);
        const rootCandidate = parts[0] ?? working;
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

        // Decode verb tense suffixes (-em Past with optional final -a restoration, -ra Future, legacy -on Future)
        let detectedTense: VerbTense | null = null;
        let entry = lookupLC(rootCandidate);

        if (!entry && rootCandidate.length > 3 && /em$/i.test(rootCandidate)) {
          const stemWithoutEm = rootCandidate.slice(0, -2);
          const tryDirect = lookupLC(stemWithoutEm);
          const tryWithA = lookupLC(`${stemWithoutEm}a`);
          if (tryDirect?.classe === 'verbo') {
            entry = tryDirect;
            detectedTense = 'pass';
          } else if (tryWithA?.classe === 'verbo') {
            entry = tryWithA;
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

        if (!entry && rootCandidate.length > 3 && /on$/i.test(rootCandidate)) {
          const tryVerb = lookupLC(rootCandidate.slice(0, -2));
          if (tryVerb?.classe === 'verbo') {
            entry = tryVerb;
            detectedTense = 'fut';
          }
        }

        // Fused plural -is without hyphen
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
            const personIdx = subjectPersonIdx ?? 2;
            targetWord = entry.ptFormas?.[tense]?.[personIdx] ?? entry.pt;
            rules.push(
              tense === 'pass'
                ? 'Tempo: Passado -em'
                : tense === 'fut'
                  ? 'Tempo: Futuro -ra'
                  : 'Tempo: Presente absoluto',
            );
            rules.push('Desambiguação SVO (Verbo)');
            if (i > 0 && wordTokens[i - 1].toLowerCase() === 'an' && subjectPersonIdx !== null) {
              rules.push('Concordância verbal preservada com sujeito anterior à negação an');
            }
          } else if (entry.classe === 'substantivo') {
            if (!seenVerb && subjectPersonIdx === null) {
              subjectPersonIdx = isPlural ? 4 : 2;
            }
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
            if (!seenVerb) {
              const detected = detectSubjectPersonFromLc(bare, isPlural);
              if (detected !== null) subjectPersonIdx = detected;
            }
            rules.push(`Desambiguação SVO (${slot})`);
          } else {
            slot = 'Modificador';
            rules.push(`Conectivo normativo (${formatClassePt(entry.classe)})`);
            // Reset clause subject after coordinating conjunctions
            if (entry.classe === 'conjuncao') {
              seenVerb = false;
              subjectPersonIdx = null;
            }
          }

          if (hasHena) {
            targetWord = `com ${targetWord}`;
            rules.push('Partícula Companhia: Hena-');
          }

          const rendered = hasHena && i > 0 ? targetWord : matchCase(raw, targetWord);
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
        if (
          wordTokens.length === 0 &&
          outputChunks.length > 0 &&
          !outputChunks[outputChunks.length - 1].endsWith(' ')
        ) {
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
