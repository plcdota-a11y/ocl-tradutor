import fs from "node:fs";
import path from "node:path";

const ARQUIVO_ENTRADA = path.resolve("data/lexico-bruto.jsonl");
const ARQUIVO_SAIDA = path.resolve("public/data/ocl-lexico.json");
const BACKUP_MOCK = path.resolve("data/ocl-lexico-mock-backup.json");

function nfc(texto) {
  return String(texto ?? "")
    .replace(/\t+/g, " ")
    .trim()
    .normalize("NFC");
}

function slug(texto) {
  return nfc(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function limparPtParaBusca(texto) {
  return nfc(texto)
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/["""'!?]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function pluralizarPt(palavra) {
  if (!palavra || palavra.includes(" ") || palavra.length < 2) return undefined;
  const p = palavra.toLowerCase();
  if (p.endsWith("s") || p.endsWith("x")) return p;
  if (p.endsWith("ão")) return p.slice(0, -2) + "ões";
  if (p.endsWith("m")) return p.slice(0, -1) + "ns";
  if (p.endsWith("r") || p.endsWith("z")) return p + "es";
  if (p.endsWith("al") || p.endsWith("el") || p.endsWith("ol") || p.endsWith("ul")) {
    return p.slice(0, -1) + "is";
  }
  if (p.endsWith("il")) return p.slice(0, -1) + "s";
  return p + "s";
}

function femininoPt(adjetivo) {
  if (!adjetivo || adjetivo.includes(" ")) return undefined;
  const a = adjetivo.toLowerCase();
  if (a.endsWith("o") && a.length > 2) return a.slice(0, -1) + "a";
  if (a.endsWith("ão") && a.length > 3) return a.slice(0, -2) + "ã";
  return undefined;
}

function inferirGeneroPt(palavra, classeBruta) {
  const c = classeBruta.toLowerCase();
  if (c.includes("fem") && !c.includes("masc")) return "f";
  if (c.includes("masc") && !c.includes("fem")) return "m";

  const p = palavra.split(" ")[0].toLowerCase();
  if (/(a|ção|são|dade|tude|gem|ice|ez)$/.test(p) && !/(dia|mapa|clima|tema|sistema|problema|poema|planeta|cometa|drama|idioma)$/.test(p)) {
    return "f";
  }
  return "m";
}

const VERBOS_IRREGULARES = {
  ser: {
    pres: ["sou", "és", "é", "somos", "são"],
    pass: ["fui", "foste", "foi", "fomos", "foram"],
    fut: ["serei", "serás", "será", "seremos", "serão"]
  },
  estar: {
    pres: ["estou", "estás", "está", "estamos", "estão"],
    pass: ["estive", "estiveste", "esteve", "estivemos", "estiveram"],
    fut: ["estarei", "estarás", "estará", "estaremos", "estarão"]
  },
  ter: {
    pres: ["tenho", "tens", "tem", "temos", "têm"],
    pass: ["tive", "tiveste", "teve", "tivemos", "tiveram"],
    fut: ["terei", "terás", "terá", "teremos", "terão"]
  },
  ver: {
    pres: ["vejo", "vês", "vê", "vemos", "veem"],
    pass: ["vi", "viste", "viu", "vimos", "viram"],
    fut: ["verei", "verás", "verá", "veremos", "verão"]
  },
  ir: {
    pres: ["vou", "vais", "vai", "vamos", "vão"],
    pass: ["fui", "foste", "foi", "fomos", "foram"],
    fut: ["irei", "irás", "irá", "iremos", "irão"]
  },
  vir: {
    pres: ["venho", "vens", "vem", "vimos", "vêm"],
    pass: ["vim", "vieste", "veio", "viemos", "vieram"],
    fut: ["virei", "virás", "virá", "viremos", "virão"]
  },
  fazer: {
    pres: ["faço", "fazes", "faz", "fazemos", "fazem"],
    pass: ["fiz", "fizeste", "fez", "fizemos", "fizeram"],
    fut: ["farei", "farás", "fará", "faremos", "farão"]
  },
  dar: {
    pres: ["dou", "dás", "dá", "damos", "dão"],
    pass: ["dei", "deste", "deu", "demos", "deram"],
    fut: ["darei", "darás", "dará", "daremos", "darão"]
  },
  dizer: {
    pres: ["digo", "dizes", "diz", "dizemos", "dizem"],
    pass: ["disse", "disseste", "disse", "dissemos", "disseram"],
    fut: ["direi", "dirás", "dirá", "diremos", "dirão"]
  },
  saber: {
    pres: ["sei", "sabes", "sabe", "sabemos", "sabem"],
    pass: ["soube", "soubeste", "soube", "soubemos", "souberam"],
    fut: ["saberei", "saberás", "saberá", "saberemos", "saberão"]
  },
  querer: {
    pres: ["quero", "queres", "quer", "queremos", "querem"],
    pass: ["quis", "quiseste", "quis", "quisemos", "quiseram"],
    fut: ["quererei", "quererás", "quererá", "quereremos", "quererão"]
  },
  ouvir: {
    pres: ["ouço", "ouves", "ouve", "ouvimos", "ouvem"],
    pass: ["ouvi", "ouviste", "ouviu", "ouvimos", "ouviram"],
    fut: ["ouvirei", "ouvirás", "ouvirá", "ouviremos", "ouvirão"]
  },
  cair: {
    pres: ["caio", "cais", "cai", "caímos", "caem"],
    pass: ["caí", "caíste", "caiu", "caímos", "caíram"],
    fut: ["cairei", "cairás", "cairá", "cairemos", "cairão"]
  },
  ler: {
    pres: ["leio", "lês", "lê", "lemos", "leem"],
    pass: ["li", "leste", "leu", "lemos", "leram"],
    fut: ["lerei", "lerás", "lerá", "leremos", "lerão"]
  },
  dormir: {
    pres: ["durmo", "dormes", "dorme", "dormimos", "dormem"],
    pass: ["dormi", "dormiste", "dormiu", "dormimos", "dormiram"],
    fut: ["dormirei", "dormirás", "dormirá", "dormiremos", "dormirão"]
  },
  pedir: {
    pres: ["peço", "pedes", "pede", "pedimos", "pedem"],
    pass: ["pedi", "pediste", "pediu", "pedimos", "pediram"],
    fut: ["pedirei", "pedirás", "pedirá", "pediremos", "pedirão"]
  },
  perder: {
    pres: ["perco", "perdes", "perde", "perdemos", "perdem"],
    pass: ["perdi", "perdeste", "perdeu", "perdemos", "perderam"],
    fut: ["perderei", "perderás", "perderá", "perderemos", "perderão"]
  },
  trazer: {
    pres: ["trago", "trazes", "traz", "trazemos", "trazem"],
    pass: ["trouxe", "trouxeste", "trouxe", "trouxemos", "trouxeram"],
    fut: ["trarei", "trarás", "trará", "traremos", "trarão"]
  },
  poder: {
    pres: ["posso", "podes", "pode", "podemos", "podem"],
    pass: ["pude", "pudeste", "pôde", "pudemos", "puderam"],
    fut: ["poderei", "poderás", "poderá", "poderemos", "poderão"]
  },
  construir: {
    pres: ["construo", "constróis", "constrói", "construímos", "constroem"],
    pass: ["construí", "construíste", "construiu", "construímos", "construíram"],
    fut: ["construirei", "construirás", "construirá", "construiremos", "construirão"]
  },
  fugir: {
    pres: ["fujo", "foges", "foge", "fugimos", "fogem"],
    pass: ["fugi", "fugiste", "fugiu", "fugimos", "fugiram"],
    fut: ["fugirei", "fugirás", "fugirá", "fugiremos", "fugirão"]
  },
  servir: {
    pres: ["sirvo", "serves", "serve", "servimos", "servem"],
    pass: ["servi", "serviste", "serviu", "servimos", "serviram"],
    fut: ["servirei", "servirás", "servirá", "serviremos", "servirão"]
  },
  mentir: {
    pres: ["minto", "mentes", "mente", "mentimos", "mentem"],
    pass: ["menti", "mentiste", "mentiu", "mentimos", "mentiram"],
    fut: ["mentirei", "mentirás", "mentirá", "mentiremos", "mentirão"]
  },
  seguir: {
    pres: ["sigo", "segues", "segue", "seguimos", "seguem"],
    pass: ["segui", "seguiste", "seguiu", "seguimos", "seguiram"],
    fut: ["seguirei", "seguirás", "seguirá", "seguiremos", "seguirão"]
  }
};

function conjugarVerboPt(infinitivoBruto) {
  const verbo = infinitivoBruto.replace(/-se$/, "").trim().toLowerCase();
  if (!verbo || verbo.includes(" ")) return undefined;
  if (VERBOS_IRREGULARES[verbo]) return VERBOS_IRREGULARES[verbo];

  if (verbo.endsWith("ar") && verbo.length > 2) {
    const r = verbo.slice(0, -2);
    let p1 = r + "ei";
    if (verbo.endsWith("car")) p1 = r.slice(0, -1) + "quei";
    else if (verbo.endsWith("gar")) p1 = r + "uei";
    else if (verbo.endsWith("çar")) p1 = r.slice(0, -1) + "cei";
    return {
      pres: [r + "o", r + "as", r + "a", r + "amos", r + "am"],
      pass: [p1, r + "aste", r + "ou", r + "amos", r + "aram"],
      fut: [verbo + "ei", verbo + "ás", verbo + "á", verbo + "emos", verbo + "ão"]
    };
  }

  if (verbo.endsWith("er") && verbo.length > 2) {
    const r = verbo.slice(0, -2);
    let pres1 = r + "o";
    if (verbo.endsWith("cer")) pres1 = r.slice(0, -1) + "ço";
    else if (verbo.endsWith("ger")) pres1 = r.slice(0, -1) + "jo";
    return {
      pres: [pres1, r + "es", r + "e", r + "emos", r + "em"],
      pass: [r + "i", r + "este", r + "eu", r + "emos", r + "eram"],
      fut: [verbo + "ei", verbo + "ás", verbo + "á", verbo + "emos", verbo + "ão"]
    };
  }

  if (verbo.endsWith("ir") && verbo.length > 2) {
    const r = verbo.slice(0, -2);
    return {
      pres: [r + "o", r + "es", r + "e", r + "imos", r + "em"],
      pass: [r + "i", r + "iste", r + "iu", r + "imos", r + "iram"],
      fut: [verbo + "ei", verbo + "ás", verbo + "á", verbo + "emos", verbo + "ão"]
    };
  }

  return undefined;
}

function mapearClassesOcl(classeBruta) {
  const c = nfc(classeBruta).toLowerCase();
  const resultado = [];

  if (c.includes("verbo")) resultado.push("verbo");
  if (c.includes("subst") || c.includes("subs.") || c.includes("título") || c.includes("titulo") || c.includes("numeral") || c.includes("dire")) {
    resultado.push("substantivo");
  }
  if (c.includes("adj")) resultado.push("adjetivo");
  if (c.includes("adv")) resultado.push("adverbio");
  if (c.includes("prep") || c.includes("locu")) resultado.push("preposicao");
  if (c.includes("conj")) resultado.push("conjuncao");
  if (c.includes("pron") || c.includes("possessivo")) resultado.push("pronome");
  if (
    c.includes("artigo") ||
    c.includes("nega") ||
    c.includes("vocativo") ||
    c.includes("sufixo") ||
    c.includes("interjei") ||
    c.includes("exclama") ||
    c.includes("holopfrase") ||
    c.includes("express")
  ) {
    resultado.push("particula");
  }

  if (resultado.length === 0) {
    if (c === "masc." || c === "fem." || c === "neutro") resultado.push("pronome");
    else resultado.push("substantivo");
  }

  return [...new Set(resultado)];
}

const PADRAO_NATUREZA =
  /\b(lobo|cavalo|peixe|cobra|serpente|leão|gato|cão|bezerro|gado|pássaro|passaro|urso|raposa|águia|falcão|dragão|rato|roedor|inseto|aranha|formiga|sapo|rã|porco|javali|cervo|veado|corvo|chacal|baleia|pantera|unicórnio|coruja|escorpião|fênix|hipocampo|manticora|leviatã|flor|árvore|folha|raiz|arbusto|moita|espinho|musgo|semente|cogumelo|erva|trigo|maçã|cipó|hera|samambaia|trepadeira|cacto|pétala|lírio|rosa|gengibre|pau-brasil|ébano|lótus|vitória-régia|cevada|cebola|alho|feijão|fruta|tâmara|água|mar|rio|chuva|vento|nuvem|pedra|rocha|luz|escuridão|trevas|terra|solo|lama|fumaça|gelo|pó|poeira|neve|tempestade|brisa|trovão|raio|vulcão|pântano|lago|ilha|caverna|praia|areia|deserto|vale|floresta|selva|bosque|estrela|lua|sol|céu)\b/i;

function classificarDominio(classeBruta, ptTexto, ehNatureza) {
  if (ehNatureza) return "Natureza & Fauna/Flora";
  const c = classeBruta.toLowerCase();
  if (c.includes("título") || c.includes("titulo")) return "Títulos & Nobreza";
  if (c.includes("numeral")) return "Numerais";
  if (c.includes("holopfrase")) return "Holofrases";
  if (c.includes("verbo")) return "Ações & Verbos";
  if (c.includes("adj")) return "Qualidades";
  if (c.includes("pron") || c.includes("possessivo")) return "Pronomes";
  if (/\b(espada|escudo|lança|arco|flecha|armadura|batalha|guerra|soldado|guerreiro|cerco|inimigo)\b/i.test(ptTexto)) {
    return "Guerra & Armas";
  }
  if (/\b(magia|mago|feitiço|maldição|mana|deus|deusa|templo|sagrado|divino|alma|espírito|profecia)\b/i.test(ptTexto)) {
    return "Magia & Sagrado";
  }
  return "Léxico Geral OCL";
}

// 1. Fazer backup do mock original uma única vez
if (fs.existsSync(ARQUIVO_SAIDA) && !fs.existsSync(BACKUP_MOCK)) {
  fs.mkdirSync(path.dirname(BACKUP_MOCK), { recursive: true });
  fs.copyFileSync(ARQUIVO_SAIDA, BACKUP_MOCK);
}

// 2. Ler o JSONL bruto
const linhas = fs.readFileSync(ARQUIVO_ENTRADA, "utf8").split(/\r?\n/);
const registros = [];
const avisos = [];

for (let i = 0; i < linhas.length; i++) {
  const linha = linhas[i].replace(/^\uFEFF/, "").trim().replace(/,\s*$/, "");
  if (!linha) continue;

  let obj;
  try {
    obj = JSON.parse(linha);
  } catch {
    avisos.push(`Linha ${i + 1} ignorada (JSON inválido).`);
    continue;
  }

  const lc = nfc(obj[""] ?? obj.LC ?? obj.lc);
  const pt = nfc(obj["__1"] ?? obj["PT-BR"] ?? obj.pt);
  const classe = nfc(obj["__2"] ?? obj.CLASE ?? obj.classe);
  const nota = nfc(obj["__3"] ?? obj.NOTA ?? obj.nota);

  if (!lc || (lc === "LC" && pt === "PT-BR") || lc === "...") continue;
  registros.push({ lc, pt, classe, nota });
}

// 3. Corrigir notas deslocadas nas últimas 10 linhas (Aluro -> Shibana)
const idxAluro = registros.findIndex(
  (r) => r.lc === "Aluro" && r.nota.includes("terminação feminina -ra")
);
if (idxAluro !== -1 && registros[idxAluro + 9]?.lc === "Shibana") {
  for (let k = idxAluro + 9; k > idxAluro; k--) {
    registros[k].nota = registros[k - 1].nota;
  }
  registros[idxAluro].nota = "";
  avisos.push("Corrigido desalinhamento de notas de Aluro até Shibana.");
}

// 4. Correções pontuais conhecidas
for (const r of registros) {
  if (r.lc === "Irmão/soldado") {
    r.lc = "Sona";
    avisos.push('Corrigido "Irmão/soldado" -> lema "Sona".');
  }
  if (r.lc === "Sho" && r.pt === "1") {
    r.pt = "1000";
    avisos.push('Corrigido numeral "Sho": 1 -> "1000".');
  }
  if (r.lc === "Ter saudade") {
    avisos.push('Atenção: "Ter saudade" ainda está sem lema em LC no arquivo bruto.');
  }
}

// 5. Converter para o array `lexico` no formato exato esperado pelo site
const lexico = [];
const vistos = new Set();
const idsUsados = new Set();

const PREFIXO_ID = {
  pronome: "p",
  substantivo: "n",
  verbo: "v",
  adjetivo: "a",
  preposicao: "f",
  particula: "f",
  conjuncao: "f",
  adverbio: "f"
};

for (const r of registros) {
  // Pular sufixos honoríficos (já ficam no bloco `honorificos`)
  if (r.classe.toLowerCase().includes("sufixo") && r.lc.startsWith("-")) continue;

  const classes = mapearClassesOcl(r.classe);
  const ehHolofrase = r.classe.toLowerCase().includes("holopfrase");
  const significadosBrutos = ehHolofrase
    ? [r.pt]
    : r.pt.split(/\s*\/\s*/).map((s) => s.trim()).filter(Boolean);

  for (const classe of classes) {
    for (const sigBruto of significadosBrutos) {
      const ptLimpo = limparPtParaBusca(sigBruto);
      if (!ptLimpo) continue;

      const chaveUnica = `${classe}|${ptLimpo}|${r.lc.toLowerCase()}`;
      if (vistos.has(chaveUnica)) continue;
      vistos.add(chaveUnica);

      const prefixo = PREFIXO_ID[classe] ?? "x";
      let id = `${prefixo}-${slug(ptLimpo) || slug(r.lc)}`;
      let cont = 2;
      while (idsUsados.has(id)) {
        id = `${prefixo}-${slug(ptLimpo) || slug(r.lc)}-${cont++}`;
      }
      idsUsados.add(id);

      const ehNeutroPlanilha = r.classe.toLowerCase().includes("neutro");
      const natureza =
        classe === "substantivo" && (ehNeutroPlanilha || PADRAO_NATUREZA.test(sigBruto));

      const item = {
        id,
        pt: ptLimpo,
        lc: r.lc,
        classe
      };

      if (classe === "substantivo") {
        const pl = pluralizarPt(ptLimpo);
        if (pl && pl !== ptLimpo) item.ptPl = pl;
        item.generoPt = inferirGeneroPt(ptLimpo, r.classe);
        item.natureza = natureza;
      } else if (classe === "pronome") {
        item.natureza = ehNeutroPlanilha;
      } else if (classe === "verbo") {
        const formas = conjugarVerboPt(ptLimpo);
        if (formas) item.ptFormas = formas;
      } else if (classe === "adjetivo") {
        const fem = femininoPt(ptLimpo);
        if (fem) item.ptFem = fem;
      }

      item.dominio = classificarDominio(r.classe, sigBruto, natureza);

      const partesNota = [];
      if (sigBruto.includes("(")) partesNota.push(sigBruto);
      if (r.nota && r.nota !== "-") partesNota.push(r.nota);
      if (partesNota.length > 0) item.notas = partesNota.join(" — ");

      lexico.push(item);
    }
  }
}

// 6. Montar o JSON completo no schema exato do portal OCL
const saidaFinal = {
  meta: {
    instituicao: "OCL — Organização Carneniana de Línguas",
    lingua: "Língua Lírica-Carneniana (LC)",
    normaBadge: "Norma v1.1 · JSON",
    versao: "1.1.0",
    atualizadoEm: new Date().toISOString().slice(0, 10),
    repositorioUrl: "https://github.com/plcdota-a11y/ocl-tradutor",
    caminhoArquivo: "/data/ocl-lexico.json",
    licenca: "Domínio Normativo Aberto OCL"
  },
  variacoes: [
    {
      id: "padrao",
      nome: "Padrão OCL",
      codigo: "LC-STD",
      resumo: "Norma oficial da academia: ordem SVO rigorosa, diacríticos canônicos e marcadores neutros Ni/Sen.",
      traco: "Preserva a grafia normativa completa e a marcação explícita de tempo absoluto (-em / -ra)."
    },
    {
      id: "lirico",
      nome: "Registro Lírico",
      codigo: "LC-LIR",
      resumo: "Variante poética e cantada com alongamento por mácron e uso expressivo do léxico cerimonial.",
      traco: "Destaca vogais longas (ā, ē, ō) e construções solenes com o vocativo Ha."
    },
    {
      id: "arcaico",
      nome: "Variante Arcaica",
      codigo: "LC-ARC",
      resumo: "Registro histórico dos códices clássicos, preservando tremas guturais e fórmulas cerimoniais.",
      traco: "Mantém articulações guturais com trema (ä, ë, ö) e sufixação honorífica intensificada."
    }
  ],
  honorificos: [
    {
      sufixo: "-ma",
      rotulo: "Afeto",
      descricao: "Família, amantes e amigos íntimos."
    },
    {
      sufixo: "-rê",
      rotulo: "Grandeza",
      descricao: "Reis, sumo sacerdotes e entidades mágicas (acima de -k)."
    },
    {
      sufixo: "-li",
      rotulo: "Diminutivo",
      descricao: "Crianças, animais de estimação ou tom brincalhão."
    },
    {
      sufixo: "-jo",
      rotulo: "Maestria",
      descricao: "Especialistas e mestres de um ofício."
    },
    {
      sufixo: "-nu",
      rotulo: "Desprezo",
      descricao: "Inimigos, prisioneiros ou tom rudemente educado."
    },
    {
      sufixo: "-k",
      rotulo: "Respeito",
      descricao: "Respeito formal padrão (equivalente a Sr.)."
    }
  ],
  particulas: [
    {
      forma: "an",
      rotulo: "Negação verbal",
      posicao: "pré-verbal",
      exemplo: "an naya",
      descricao: "Partícula independente colocada obrigatoriamente antes do verbo principal."
    },
    {
      forma: "Nia",
      rotulo: "Negação isolada",
      posicao: "independente",
      exemplo: "Nia.",
      descricao: "Resposta negativa isolada para perguntas (diferente de an)."
    },
    {
      forma: "Ink",
      rotulo: "Diminutivo",
      posicao: "pré-nominal",
      exemplo: "Ink sifa",
      descricao: "Partícula independente colocada antes do substantivo."
    },
    {
      forma: "Mö",
      rotulo: "Aumentativo",
      posicao: "pré-nominal",
      exemplo: "Mö kruk",
      descricao: "Partícula independente de grande proporção antes do substantivo."
    },
    {
      forma: "Ha",
      rotulo: "Vocativo",
      posicao: "inicial",
      exemplo: "Ha Uro-rê",
      descricao: "Clamores, chamados e exclamações, equivalente a 'Ó' e 'Ô'."
    },
    {
      forma: "Hena-",
      rotulo: "Companhia",
      posicao: "prefixo pronominal",
      exemplo: "Henani",
      descricao: "Funde-se diretamente ao pronome oblíquo (comigo, contigo, com ele)."
    }
  ],
  exemplos: [
    {
      id: "ex-natureza-passado",
      titulo: "Lobo e Água (Passado + Natureza)",
      direcao: "pt-to-lc",
      texto: "O lobo viu a água fria."
    },
    {
      id: "ex-rei-espada",
      titulo: "Rei e Espada (Passado + Noite)",
      direcao: "pt-to-lc",
      texto: "O rei protegeu a espada antiga na noite."
    },
    {
      id: "ex-negacao-futuro",
      titulo: "Negação e Futuro Absoluto",
      direcao: "pt-to-lc",
      texto: "Nós não esqueceremos a luz pura."
    }
  ],
  lexico
};

fs.mkdirSync(path.dirname(ARQUIVO_SAIDA), { recursive: true });
fs.writeFileSync(ARQUIVO_SAIDA, JSON.stringify(saidaFinal, null, 2), "utf8");

// Remover arquivo antigo não utilizado pelo site, se existir
const planoAntigo = path.resolve("public/data/lexico-plano.json");
if (fs.existsSync(planoAntigo)) fs.unlinkSync(planoAntigo);

console.log("✔ public/data/ocl-lexico.json atualizado com sucesso!");
console.log(`- Linhas lidas da planilha: ${registros.length}`);
console.log(`- Entradas pesquisáveis geradas em lexico: ${lexico.length}`);
console.log(`- Backup do mock salvo em: ${BACKUP_MOCK}`);
if (avisos.length > 0) {
  console.log("\nAvisos:");
  avisos.forEach((a) => console.log(`  * ${a}`));
}