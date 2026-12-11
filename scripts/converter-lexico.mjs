import fs from "node:fs";
import path from "node:path";

const ARQUIVO_ENTRADA = path.resolve("data/lexico-bruto.jsonl");
const SAIDA_OCL = path.resolve("data/ocl-lexico.json");
const SAIDA_PLANA = path.resolve("public/data/lexico-plano.json");

function nfc(texto) {
  return String(texto ?? "")
    .replace(/\t+/g, " ")
    .trim()
    .normalize("NFC");
}

function slugBase(texto) {
  return nfc(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function interpretarClasseEGenero(classeBruta) {
  const c = nfc(classeBruta).toLowerCase();

  let genero;
  if (c.includes("neutro")) genero = "neutro";
  else if (c.includes("masc/fem") || c.includes("comum")) genero = "comum";
  else if (c.includes("masc")) genero = "masculino";
  else if (c.includes("fem")) genero = "feminino";

  const classes = [];
  if (c.includes("holopfrase") || c.includes("holofrase")) classes.push("holofrase");
  else if (c.includes("artigo")) classes.push("artigo");
  else if (c.includes("possessivo")) classes.push("possessivo");
  else if (c.includes("pron.") || c.includes("pronome")) classes.push("pronome");
  else if (c.includes("interjei")) classes.push("interjeicao");
  else if (c.includes("exclama")) classes.push("exclamacao");
  else if (c.includes("vocativo")) classes.push("vocativo");
  else if (c.includes("sufixo")) classes.push("sufixo");
  else if (c.includes("numeral")) classes.push("numeral");
  else if (c.includes("nega")) classes.push("negacao");
  else if (c.includes("locu")) classes.push("locucao");
  else if (c.includes("express")) classes.push("expressao");
  else if (c.includes("título") || c.includes("titulo")) classes.push("titulo");
  else if (c.includes("dire")) classes.push("direcao");
  else {
    if (c.includes("verbo")) classes.push("verbo");
    if (c.includes("subst") || c.includes("subs.")) classes.push("substantivo");
    if (c.includes("adj")) classes.push("adjetivo");
    if (c.includes("adv")) classes.push("adverbio");
    if (c.includes("prep")) classes.push("preposicao");
    if (c.includes("conj")) classes.push("conjuncao");
  }

  if (classes.length === 0) {
    if (genero) classes.push("pronome");
    else classes.push("outro");
  }

  return { classes, genero };
}

const PADRAO_NATUREZA =
  /\b(lobo|cavalo|peixe|cobra|serpente|leão|gato|cão|bezerro|gado|pássaro|passaro|urso|raposa|águia|falcão|dragão|rato|roedor|inseto|aranha|formiga|sapo|rã|porco|javali|cervo|veado|corvo|chacal|baleia|pantera|unicórnio|coruja|escorpião|fênix|hipocampo|manticora|leviatã|flor|árvore|folha|raiz|arbusto|moita|espinho|musgo|semente|cogumelo|erva|trigo|maçã|cipó|hera|samambaia|trepadeira|cacto|pétala|lírio|rosa|gengibre|pau-brasil|ébano|lótus|vitória-régia|cevada|cebola|alho|feijão|fruta|tâmara)\b/i;

function ehFaunaOuFlora(lc, ptTexto, classes) {
  if (!classes.includes("substantivo")) return false;
  return PADRAO_NATUREZA.test(ptTexto);
}

function dividirTraducoes(ptBruto, classes) {
  const limpo = nfc(ptBruto);
  if (classes.includes("holofrase")) return [limpo];
  return limpo
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// 1. Ler e fazer parse de todas as linhas do JSONL bruto
const linhas = fs.readFileSync(ARQUIVO_ENTRADA, "utf8").split(/\r?\n/);
const registros = [];
const avisos = [];

for (let i = 0; i < linhas.length; i++) {
let linha = linhas[i].replace(/^\uFEFF/, "").trim().replace(/,\s*$/, "");  if (!linha) continue;

  let obj;
  try {
    obj = JSON.parse(linha);
  } catch (err) {
    avisos.push(`Linha ${i + 1} ignorada (JSON inválido): ${linha.slice(0, 60)}`);
    continue;
  }

  const lc = nfc(obj[""] ?? obj.LC ?? obj.lc);
  const pt = nfc(obj["__1"] ?? obj["PT-BR"] ?? obj.pt);
  const classe = nfc(obj["__2"] ?? obj.CLASE ?? obj.classe);
  const nota = nfc(obj["__3"] ?? obj.NOTA ?? obj.nota);

  if (!lc || (lc === "LC" && pt === "PT-BR") || lc === "...") continue;
  registros.push({ lc, pt, classe, nota });
}

// 2. Corrigir desalinhamento das notas nas últimas 10 linhas (Aluro -> Shibana)
const idxAluro = registros.findIndex(
  (r) => r.lc === "Aluro" && r.nota.includes("terminação feminina -ra")
);
if (idxAluro !== -1 && registros[idxAluro + 9]?.lc === "Shibana") {
  for (let k = idxAluro + 9; k > idxAluro; k--) {
    registros[k].nota = registros[k - 1].nota;
  }
  registros[idxAluro].nota = "";
  avisos.push("Corrigido automaticamente o desalinhamento de notas de Aluro até Shibana.");
}

// 3. Corrigir inconsistências pontuais conhecidas da planilha
for (const r of registros) {
  if (r.lc === "Irmão/soldado") {
    r.lc = "Sona";
    avisos.push('Corrigido "Irmão/soldado" -> lema "Sona".');
  }
  if (r.lc === "Sho" && r.pt === "1") {
    r.pt = "1000";
    avisos.push('Corrigido numeral "Sho": 1 -> "1000" (confira se era mil).');
  }
  if (r.lc === "Ter saudade") {
    avisos.push('Revisão manual necessária: entrada "Ter saudade" está sem o lema em LC.');
  }
}

// 4. Agrupar homônimos e mesclar entradas duplicadas preservando diacríticos
const mapa = new Map();
const idsUsados = new Set();
let totalNatureza = 0;

for (const r of registros) {
  const chave = r.lc.toLowerCase(); // preserva diacríticos (ex.: Tika != Tìka)
  const { classes, genero: generoOriginal } = interpretarClasseEGenero(r.classe);
  const natureza = ehFaunaOuFlora(r.lc, r.pt, classes);
  if (natureza) totalNatureza++;

  const generoFinal = natureza ? "neutro" : generoOriginal;
  const traducoes = dividirTraducoes(r.pt, classes);

  if (!mapa.has(chave)) {
    let id = slugBase(r.lc) || "termo";
    let contador = 2;
    while (idsUsados.has(id)) {
      id = `${slugBase(r.lc)}-${contador++}`;
    }
    idsUsados.add(id);

    mapa.set(chave, {
      id,
      lema: r.lc,
      natureza,
      entradas: [],
      notas: []
    });
  }

  const item = mapa.get(chave);
  if (natureza) item.natureza = true;

  for (const cls of classes) {
    const existente = item.entradas.find(
      (e) => e.classe === cls && e.genero === (cls === "substantivo" ? generoFinal : e.genero)
    );
    if (existente) {
      for (const t of traducoes) {
        if (!existente.pt.includes(t)) existente.pt.push(t);
      }
    } else {
      const novaEntrada = { classe: cls, pt: [...traducoes] };
      if (generoFinal && (cls === "substantivo" || cls === "artigo" || cls === "pronome")) {
        novaEntrada.genero = generoFinal;
      }
      item.entradas.push(novaEntrada);
    }
  }

  if (r.nota && r.nota !== "-" && !item.notas.includes(r.nota)) {
    item.notas.push(r.nota);
  }
}

const dicionario = Array.from(mapa.values()).map((item) => {
  const saida = {
    id: item.id,
    lema: item.lema,
    natureza: item.natureza,
    entradas: item.entradas
  };
  if (item.notas.length > 0) saida.nota = item.notas.join(" | ");
  return saida;
});

// 5. Montar o JSON oficial completo da OCL com gramática real preenchida
const oclLexico = {
  meta: {
    organizacao: "Organização Carneniana de Línguas (OCL)",
    idioma: "Língua Lírica-Carneniana",
    versao_norma: "1.1.0",
    atualizado_em: new Date().toISOString().slice(0, 10),
    total_lemas: dicionario.length
  },
  gramatica: {
    ordem_frasal: "SVO",
    ordem_bloco_nominal: [
      "possessivo",
      "artigo",
      "particula_tamanho",
      "adjetivo",
      "substantivo",
      "honorificos",
      "plural"
    ],
    artigos: {
      masculino: { singular: "Pe", plural: "Ne" },
      feminino: { singular: "Te", plural: "Ne" },
      neutro: { singular: "Ni", plural: "Ni" },
      indefinidos: { singular: "Un", plural: "Han" }
    },
    particulas: {
      negacao_verbal: "an",
      negacao_isolada: "Nia",
      diminutivo: "Ink",
      aumentativo: "Mö",
      vocativo: "Ha"
    },
    tempos_verbais: { presente: "", passado: "em", futuro: "ra" },
    plural_sufixo: "is",
    pronomes: {
      obliquo_sufixo: "i",
      companhia_prefixo: "Hena",
      tabela: [
        { pessoa: "1s", sujeito: "Ana", possessivo: "Pa", obliquo: "Ani", companhia: "Henani", pt_sujeito: ["eu"] },
        { pessoa: "2s", sujeito: "Ento", possessivo: "Peka", obliquo: "Enti", companhia: "Henanti", pt_sujeito: ["tu", "você"] },
        { pessoa: "3sm", sujeito: "Nof", possessivo: "Pefa", obliquo: "None", companhia: "Henanofi", pt_sujeito: ["ele"] },
        { pessoa: "3sf", sujeito: "Nas", possessivo: "Pesa", obliquo: "Nasi", companhia: "Henanasi", pt_sujeito: ["ela"] },
        { pessoa: "3sn", sujeito: "Sen", possessivo: "Pefa", obliquo: "Sui", companhia: "Henasui", pt_sujeito: ["isso", "elu"] },
        { pessoa: "1p", sujeito: "Anon", possessivo: "Pena", obliquo: "Anoni", companhia: "Henanoni", pt_sujeito: ["nós"] },
        { pessoa: "2p", sujeito: "Nae", possessivo: "Pura", obliquo: "Uri", companhia: "Henauri", pt_sujeito: ["vós", "vocês"] },
        { pessoa: "3p", sujeito: "Nae", possessivo: "Pau", obliquo: "Naei", companhia: "Henanaei", pt_sujeito: ["eles", "elas"] }
      ]
    },
    honorificos: [
      { sufixo: "-ma", funcao: "Afeto", uso: "Família, amantes e amigos íntimos" },
      { sufixo: "-rê", funcao: "Grandeza", uso: "Reis, sumo sacerdotes e entidades mágicas (acima de -k)" },
      { sufixo: "-li", funcao: "Diminutivo", uso: "Crianças, animais de estimação ou tom brincalhão" },
      { sufixo: "-jo", funcao: "Maestria", uso: "Especialistas e mestres de um ofício" },
      { sufixo: "-nu", funcao: "Desprezo", uso: "Inimigos, prisioneiros ou tom rudemente educado" },
      { sufixo: "-k", funcao: "Respeito", uso: "Respeito formal padrão (equivalente a Sr.)" }
    ],
    derivacoes: [
      { sufixo: "-to", funcao: "Conceito ou estado" },
      { sufixo: "-na", funcao: "Adjetivo descritivo" },
      { sufixo: "-jia", funcao: "Agente ou profissão" },
      { sufixo: "-ia", funcao: "Lugar ou objeto" }
    ],
    fonetica: {
      iniciais_fortes_tonica_inicio: ["TR", "GE", "P", "S", "R", "Q"],
      vogais_fechadas_tonica_fim: ["I", "U"],
      diacriticos: [
        { nome: "Macron", simbolo: "¯", descricao: "Som longo e contínuo", exemplos: ["Mōa", "Shēn"] },
        { nome: "Trema", simbolo: "¨", descricao: "Som gutural, vindo do fundo da garganta", exemplos: ["Mö", "Sövi"] },
        { nome: "Grave", simbolo: "`", descricao: "Som curto, seco e rápido/decrescente", exemplos: ["Vèli", "Kàzi"] },
        { nome: "Agudo", simbolo: "´", descricao: "Som ascendente e vibrante", exemplos: ["Níra", "Rísh"] }
      ]
    }
  },
  variacoes: [
    { id: "padrao_ocl", nome: "Padrão OCL", descricao: "Norma oficial contemporânea estabelecida pela OCL." },
    { id: "lirico", nome: "Registro Lírico", descricao: "Variante poética e cerimonial." }
  ],
  dicionario
};

// 6. Gerar também uma versão plana (array simples) em public/data/
const listaPlana = dicionario.flatMap((item) =>
  item.entradas.map((e) => ({
    id: item.id,
    lc: item.lema,
    pt: e.pt.join(" / "),
    classe: e.classe,
    genero: e.genero ?? null,
    natureza: item.natureza,
    nota: item.nota ?? ""
  }))
);

fs.mkdirSync(path.dirname(SAIDA_OCL), { recursive: true });
fs.mkdirSync(path.dirname(SAIDA_PLANA), { recursive: true });
fs.writeFileSync(SAIDA_OCL, JSON.stringify(oclLexico, null, 2), "utf8");
fs.writeFileSync(SAIDA_PLANA, JSON.stringify(listaPlana, null, 2), "utf8");

const homonimos = dicionario.filter((d) => d.entradas.length > 1).length;
console.log("✔ Conversão concluída!");
console.log(`- Linhas lidas: ${registros.length}`);
console.log(`- Lemas únicos gerados: ${dicionario.length}`);
console.log(`- Homônimos agrupados (múltiplas classes): ${homonimos}`);
console.log(`- Itens marcados na Regra da Natureza (Neutro): ${totalNatureza}`);
console.log(`- Arquivos gerados:\n  1) ${SAIDA_OCL}\n  2) ${SAIDA_PLANA}`);
if (avisos.length > 0) {
  console.log("\nAvisos e correções:");
  avisos.forEach((a) => console.log(`  * ${a}`));
}