export type GeneroGramatical = "masculino" | "feminino" | "neutro";

export type ClasseGramatical =
  | "substantivo"
  | "verbo"
  | "adjetivo"
  | "adverbio"
  | "pronome"
  | "particula"
  | "conjuncao"
  | "preposicao";

export interface PronomeItem {
  pessoa: string;
  sujeito: string;
  possessivo: string;
  pt_sujeito: string[];
}

export interface HonorificoItem {
  sufixo: string;
  funcao: string;
  uso: string;
}

export interface DerivacaoRegra {
  sufixo: string;
  funcao: string;
}

export interface DiacriticoRegra {
  nome: string;
  simbolo: string;
  descricao: string;
  exemplos: string[];
}

export interface VariacaoCatalogo {
  id: string;
  nome: string;
  descricao: string;
}

export interface EntradaSignificado {
  classe: ClasseGramatical;
  genero?: GeneroGramatical;
  pt: string[];
}

export interface DerivacaoLexica {
  sufixo: "-to" | "-na" | "-jia" | "-ia";
  forma: string;
  classe: ClasseGramatical;
  pt: string[];
}

export interface VariacaoPalavra {
  forma: string;
  nota?: string;
}

export interface PalavraLexico {
  id: string;
  lema: string;
  natureza: boolean;
  entradas: EntradaSignificado[];
  derivacoes?: DerivacaoLexica[];
  variacoes?: Record<string, VariacaoPalavra>;
}

export interface OclLexico {
  meta: {
    organizacao: string;
    idioma: string;
    versao_norma: string;
    atualizado_em: string;
  };
  gramatica: {
    ordem_frasal: "SVO";
    ordem_bloco_nominal: string[];
    artigos: Record<GeneroGramatical, { singular: string; plural: string }>;
    particulas: {
      negacao_verbal: string;
      negacao_isolada: string;
      diminutivo: string;
      aumentativo: string;
      vocativo: string;
    };
    tempos_verbais: {
      presente: string;
      passado: string;
      futuro: string;
    };
    plural_sufixo: string;
    pronomes: {
      obliquo_sufixo: string;
      companhia_prefixo: string;
      tabela: PronomeItem[];
    };
    honorificos: HonorificoItem[];
    derivacoes: DerivacaoRegra[];
    fonetica: {
      iniciais_fortes_tonica_inicio: string[];
      vogais_fechadas_tonica_fim: string[];
      diacriticos: DiacriticoRegra[];
    };
  };
  variacoes: VariacaoCatalogo[];
  dicionario: PalavraLexico[];
}