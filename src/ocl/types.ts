export type TranslationDirection = 'pt-to-lc' | 'lc-to-pt';

export type LinguisticVariationId = 'padrao' | 'lirico' | 'arcaico' | 'coloquial';

export type SyntacticSlot = 'Sujeito' | 'Verbo' | 'Objeto' | 'Partícula' | 'Modificador';

export type LexicalClass =
  | 'pronome'
  | 'substantivo'
  | 'verbo'
  | 'adjetivo'
  | 'preposicao'
  | 'conjuncao'
  | 'adverbio'
  | 'particula';

export interface OclMeta {
  instituicao: string;
  lingua: string;
  normaBadge: string;
  versao: string;
  atualizadoEm: string;
  repositorioUrl: string;
  caminhoArquivo: string;
  licenca: string;
}

export interface VariationSpec {
  id: LinguisticVariationId;
  nome: string;
  codigo: string;
  resumo: string;
  traco: string;
}

export interface HonorificSpec {
  sufixo: string;
  rotulo: string;
  descricao: string;
}

export interface ParticleSpec {
  forma: string;
  rotulo: string;
  posicao: string;
  exemplo: string;
  descricao: string;
}

export interface ExamplePreset {
  id: string;
  titulo: string;
  direcao: TranslationDirection;
  texto: string;
}

export interface VerbFormsPt {
  pres: string[];
  pass: string[];
  fut: string[];
}

export interface LexiconEntry {
  id: string;
  pt: string;
  ptPl?: string;
  ptFem?: string;
  ptFormas?: VerbFormsPt;
  lc: string;
  lcLirico?: string;
  lcArcaico?: string;
  classe: LexicalClass;
  generoPt?: 'm' | 'f';
  natureza?: boolean;
  dominio?: string;
  notas?: string;
  honorificoSugerido?: string;
}

export interface OclLexiconData {
  meta: OclMeta;
  variacoes: VariationSpec[];
  honorificos: HonorificSpec[];
  particulas: ParticleSpec[];
  exemplos: ExamplePreset[];
  lexico: LexiconEntry[];
}

export interface SyllablePhonetics {
  word: string;
  syllables: string[];
  stressedIndex: number;
  stressRule: string;
  ruleCategory: 'initial-forte' | 'vogal-fechada' | 'diacritico' | 'padrao';
}

export interface DiacriticLegendItem {
  nome: 'Mácron' | 'Trema' | 'Grave' | 'Agudo';
  caracteresEncontrados: string[];
  funcao: string;
}

export interface AnalyzedToken {
  source: string;
  target: string;
  lcForm: string;
  slot: SyntacticSlot;
  classe: string;
  rules: string[];
  honorificsApplied: string[];
  isPlural: boolean;
  isNature: boolean;
  isUncodified?: boolean;
  phonetics: SyllablePhonetics;
}

export interface OclTranslationResult {
  direction: TranslationDirection;
  variation: LinguisticVariationId;
  sourceText: string;
  translatedText: string;
  lcText: string;
  tokens: AnalyzedToken[];
  phoneticWords: SyllablePhonetics[];
  diacriticsLegend: DiacriticLegendItem[];
  appliedRuleSummary: string[];
}
