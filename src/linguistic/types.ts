export type Gender = 'm' | 'f';
export type NumberForm = 'sg' | 'pl';
export type CaseType = 'nom' | 'gen' | 'loc' | 'all' | 'ins';
export type VerbTense = 'pres' | 'pret' | 'impf' | 'fut';
export type VerbPerson = 'inf' | '1sg' | '2sg' | '3sg' | '1pl' | '3pl' | 'imp';
export type TranslationDirection = 'lc-to-pt' | 'pt-to-lc';
export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'pronoun'
  | 'determiner'
  | 'preposition'
  | 'conjunction'
  | 'adverb'
  | 'numeral'
  | 'interjection'
  | 'unknown';

export interface NounEntry {
  lc: string;
  ptSg: string;
  ptPl: string;
  gender: Gender;
  domain: string;
  notes?: string;
}

export interface VerbConjugation {
  inf: string;
  pres: { '1sg': string; '2sg': string; '3sg': string; '1pl': string; '3pl': string };
  pret: { '1sg': string; '2sg': string; '3sg': string; '1pl': string; '3pl': string };
  impf: { '1sg': string; '2sg': string; '3sg': string; '1pl': string; '3pl': string };
  fut: { '1sg': string; '2sg': string; '3sg': string; '1pl': string; '3pl': string };
  imp: string;
}

export interface VerbEntry {
  stem: string;
  lcInf: string;
  pt: VerbConjugation;
  transitive?: boolean;
  domain: string;
  notes?: string;
}

export interface AdjectiveEntry {
  lc: string;
  ptMsg: string;
  ptFsg: string;
  ptMpl: string;
  ptFpl: string;
  preNominalInPt?: boolean;
  domain: string;
}

export interface DeterminerEntry {
  lc: string;
  kind: 'def' | 'indef' | 'dem' | 'poss';
  ptMsg: string;
  ptFsg: string;
  ptMpl: string;
  ptFpl: string;
}

export interface FunctionWordEntry {
  lc: string;
  pt: string;
  pos: 'pronoun' | 'preposition' | 'conjunction' | 'adverb' | 'numeral' | 'interjection';
  notes?: string;
}

export interface RuleApplication {
  ruleId: string;
  ruleName: string;
  sourceSegment: string;
  outputSegment: string;
  explanation: string;
}

export interface TokenGloss {
  source: string;
  normalizedRoot: string;
  pos: PartOfSpeech;
  morphology: string;
  target: string;
  ipa: string;
  isUncodified?: boolean;
}

export interface TranslationResult {
  direction: TranslationDirection;
  sourceText: string;
  translatedText: string;
  lcText: string;
  ipaTranscription: string;
  glosses: TokenGloss[];
  rulesApplied: RuleApplication[];
  uncodifiedTokens: string[];
  tokenCount: number;
  coveragePercent: number;
}

export interface SavedTranslation {
  id: string;
  direction: TranslationDirection;
  sourceText: string;
  translatedText: string;
  ipa: string;
  savedAt: string;
}

export interface LexiconItem {
  id: string;
  lc: string;
  pt: string;
  pos: PartOfSpeech;
  ipa: string;
  grammarNote: string;
  domain: string;
}

export type CorpusCategory =
  | 'Lyric Poetry'
  | 'Civic Decrees'
  | 'Epistolary & Ceremonial'
  | 'Proverbs & Maxims';

export interface ArchivalTextEntry {
  accessionId: string;
  title: string;
  subtitle: string;
  category: CorpusCategory;
  period: string;
  sourceFolio: string;
  lcText: string;
  editorialNote: string;
  translatorCredit: string;
}
