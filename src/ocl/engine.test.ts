import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeWordPhonetics,
  buildHonorificWord,
  extractDiacriticsLegend,
  normalizePortugueseClause,
  translateOcl,
} from './engine';
import type { OclLexiconData } from './types';

const lexiconPath = path.resolve(process.cwd(), 'public/data/ocl-lexico.json');
const runtimeLexicon = JSON.parse(fs.readFileSync(lexiconPath, 'utf-8')) as OclLexiconData;

// Real OCL grammar test lexicon using official pronouns (Ana, Ento, Anon, Nae), verb Woma, and target vocabulary
const oclGrammarLexicon: OclLexiconData = {
  meta: runtimeLexicon.meta,
  variacoes: runtimeLexicon.variacoes,
  honorificos: runtimeLexicon.honorificos,
  particulas: runtimeLexicon.particulas,
  exemplos: runtimeLexicon.exemplos,
  lexico: [
    { id: 'p-eu', pt: 'eu', lc: 'Ana', classe: 'pronome' },
    { id: 'p-tu', pt: 'tu', lc: 'Ento', classe: 'pronome' },
    { id: 'p-voce', pt: 'você', lc: 'Ento', classe: 'pronome' },
    { id: 'p-ele', pt: 'ele', lc: 'Nof', classe: 'pronome' },
    { id: 'p-ela', pt: 'ela', lc: 'Nas', classe: 'pronome' },
    { id: 'p-nos', pt: 'nós', lc: 'Anon', classe: 'pronome' },
    { id: 'p-eles', pt: 'eles', lc: 'Nae', classe: 'pronome' },
    { id: 'p-elas', pt: 'elas', lc: 'Nae', classe: 'pronome' },

    { id: 'n-lobo', pt: 'lobo', ptPl: 'lobos', lc: 'loba', classe: 'substantivo', generoPt: 'm', natureza: false },
    { id: 'n-floresta', pt: 'floresta', ptPl: 'florestas', lc: 'silva', classe: 'substantivo', generoPt: 'f', natureza: true },
    { id: 'n-noite', pt: 'noite', ptPl: 'noites', lc: 'nokta', classe: 'substantivo', generoPt: 'f', natureza: true },
    { id: 'n-medo', pt: 'medo', ptPl: 'medos', lc: 'foba', classe: 'substantivo', generoPt: 'm', natureza: false },
    { id: 'n-espada', pt: 'espada', ptPl: 'espadas', lc: 'spada', classe: 'substantivo', generoPt: 'f', natureza: false },
    { id: 'n-amigo', pt: 'amigo', ptPl: 'amigos', lc: 'amika', classe: 'substantivo', generoPt: 'm', natureza: false },
    { id: 'n-estrela', pt: 'estrela', ptPl: 'estrelas', lc: 'astra', classe: 'substantivo', generoPt: 'f', natureza: true },
    { id: 'n-coracao', pt: 'coração', ptPl: 'corações', lc: 'kora', classe: 'substantivo', generoPt: 'm', natureza: false },

    {
      id: 'v-amar',
      pt: 'amar',
      ptFormas: {
        pres: ['amo', 'amas', 'ama', 'amamos', 'amam'],
        pass: ['amei', 'amaste', 'amou', 'amamos', 'amaram'],
        fut: ['amarei', 'amarás', 'amará', 'amaremos', 'amarão'],
      },
      lc: 'Woma',
      classe: 'verbo',
    },
    {
      id: 'v-esquecer',
      pt: 'esquecer',
      ptFormas: {
        pres: ['esqueço', 'esqueces', 'esquece', 'esquecemos', 'esquecem'],
        pass: ['esqueci', 'esqueceste', 'esqueceu', 'esquecemos', 'esqueceram'],
        fut: ['esquecerei', 'esquecerás', 'esquecerá', 'esqueceremos', 'esquecerão'],
      },
      lc: 'Kelis',
      classe: 'verbo',
    },
    {
      id: 'v-sentir',
      pt: 'sentir',
      ptFormas: {
        pres: ['sinto', 'sentes', 'sente', 'sentimos', 'sentem'],
        pass: ['senti', 'sentiste', 'sentiu', 'sentimos', 'sentiram'],
        fut: ['sentirei', 'sentirás', 'sentirá', 'sentiremos', 'sentirão'],
      },
      lc: 'Senti',
      classe: 'verbo',
    },
    {
      id: 'v-chegar',
      pt: 'chegar',
      ptFormas: {
        pres: ['chego', 'chegas', 'chega', 'chegamos', 'chegam'],
        pass: ['cheguei', 'chegaste', 'chegou', 'chegamos', 'chegaram'],
        fut: ['chegarei', 'chegarás', 'chegará', 'chegaremos', 'chegarão'],
      },
      lc: 'Vena',
      classe: 'verbo',
    },
    {
      id: 'v-caminhar',
      pt: 'caminhar',
      ptFormas: {
        pres: ['caminho', 'caminhas', 'caminha', 'caminhamos', 'caminham'],
        pass: ['caminhei', 'caminhaste', 'caminhou', 'caminhamos', 'caminharam'],
        fut: ['caminharei', 'caminharás', 'caminhará', 'caminharemos', 'caminharão'],
      },
      lc: 'Pava',
      classe: 'verbo',
    },
    {
      id: 'v-ver',
      pt: 'ver',
      ptFormas: {
        pres: ['vejo', 'vês', 'vê', 'vemos', 'veem'],
        pass: ['vi', 'viste', 'viu', 'vimos', 'viram'],
        fut: ['verei', 'verás', 'verá', 'veremos', 'verão'],
      },
      lc: 'Mira',
      classe: 'verbo',
    },
    {
      id: 'v-dever',
      pt: 'dever',
      ptFormas: {
        pres: ['devo', 'deves', 'deve', 'devemos', 'devem'],
        pass: ['devi', 'deveste', 'deveu', 'devemos', 'deveram'],
        fut: ['deverei', 'deverás', 'deverá', 'deveremos', 'deverão'],
      },
      lc: 'Deva',
      classe: 'verbo',
    },
    {
      id: 'v-gostar',
      pt: 'gostar',
      ptFormas: {
        pres: ['gosto', 'gostas', 'gosta', 'gostamos', 'gostam'],
        pass: ['gostei', 'gostaste', 'gostou', 'gostamos', 'gostaram'],
        fut: ['gostarei', 'gostarás', 'gostará', 'gostaremos', 'gostarão'],
      },
      lc: 'Gosta',
      classe: 'verbo',
    },
    {
      id: 'v-lutar',
      pt: 'lutar',
      ptFormas: {
        pres: ['luto', 'lutas', 'luta', 'lutamos', 'lutam'],
        pass: ['lutei', 'lutaste', 'lutou', 'lutamos', 'lutaram'],
        fut: ['lutarei', 'lutarás', 'lutará', 'lutaremos', 'lutarão'],
      },
      lc: 'Luta',
      classe: 'verbo',
    },
    {
      id: 'v-ser',
      pt: 'ser',
      ptFormas: {
        pres: ['sou', 'és', 'é', 'somos', 'são'],
        pass: ['fui', 'foste', 'foi', 'fomos', 'foram'],
        fut: ['serei', 'serás', 'será', 'seremos', 'serão'],
      },
      lc: 'Saru',
      classe: 'verbo',
    },
    {
      id: 'v-dar',
      pt: 'dar',
      ptFormas: {
        pres: ['dou', 'dás', 'dá', 'damos', 'dão'],
        pass: ['dei', 'deste', 'deu', 'demos', 'deram'],
        fut: ['darei', 'darás', 'dará', 'daremos', 'darão'],
      },
      lc: 'Dara',
      classe: 'verbo',
    },

    { id: 'a-frio', pt: 'frio', ptFem: 'fria', lc: 'frida', classe: 'adjetivo' },
    { id: 'a-antigo', pt: 'antigo', ptFem: 'antiga', lc: 'antika', classe: 'adjetivo' },

    { id: 'f-em', pt: 'em', lc: 'en', classe: 'preposicao' },
    { id: 'f-de', pt: 'de', lc: 'de', classe: 'preposicao' },
    { id: 'f-e', pt: 'e', lc: 'e', classe: 'conjuncao' },
    { id: 'f-mas', pt: 'mas', lc: 'mas', classe: 'conjuncao' },
  ],
};

test('public/data/ocl-lexico.json preserves required schema intact', () => {
  assert.ok(runtimeLexicon.meta.instituicao);
  assert.ok(Array.isArray(runtimeLexicon.variacoes) && runtimeLexicon.variacoes.length > 0);
  assert.ok(Array.isArray(runtimeLexicon.honorificos) && runtimeLexicon.honorificos.length === 6);
  assert.ok(Array.isArray(runtimeLexicon.particulas) && runtimeLexicon.particulas.length === 5);
  assert.ok(Array.isArray(runtimeLexicon.exemplos) && runtimeLexicon.exemplos.length > 0);
  assert.ok(Array.isArray(runtimeLexicon.lexico) && runtimeLexicon.lexico.length > 0);
});

test('Four target PT -> LC verification sentences translate cleanly with OCL rules', () => {
  // 1. "Eu não vou te esquecer."
  const s1 = translateOcl('Eu não vou te esquecer.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(s1.translatedText, 'Ana an Kelisra Ento.');
  assert.ok(s1.appliedRuleSummary.some((r) => r.includes('Negação verbal: an')));
  assert.ok(s1.appliedRuleSummary.some((r) => r.includes('Tempo: Futuro -ra')));

  // 2. "Não, eu estou com medo."
  const s2 = translateOcl('Não, eu estou com medo.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(s2.translatedText, 'Nia, Ana Senti foba.');
  assert.ok(s2.appliedRuleSummary.includes('Negação isolada: Nia'));
  assert.ok(s2.appliedRuleSummary.some((r) => r.includes('Reescrita idiomática')));

  // 3. "Chegou a noite fria."
  const s3 = translateOcl('Chegou a noite fria.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(s3.translatedText, 'Ni nokta frida Venem.');
  assert.ok(s3.appliedRuleSummary.some((r) => r.includes('VS → SVO')));
  assert.ok(s3.appliedRuleSummary.some((r) => r.includes('Regra da Natureza: Neutro Ni')));

  // 4. "O lobinho caminhou comigo na floresta."
  const s4 = translateOcl(
    'O lobinho caminhou comigo na floresta.',
    'pt-to-lc',
    'padrao',
    oclGrammarLexicon,
  );
  assert.equal(s4.translatedText, 'Pe Ink loba Pavem Henani en Ni silva.');
  assert.ok(s4.appliedRuleSummary.some((r) => r.includes('Diminutivo morfológico')));
  assert.ok(s4.appliedRuleSummary.some((r) => r.includes('Henani')));
});

test('Negation: verbal an before main verb across clitics/auxiliaries; standalone Nia only when isolated', () => {
  const negClitic = translateOcl('Eu não te amo.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(negClitic.translatedText, 'Ana an Woma Ento.');

  const standalone = translateOcl('Não.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(standalone.translatedText, 'Nia.');

  const normalized = normalizePortugueseClause(['Eu', 'não', 'vou', 'te', 'esquecer'], oclGrammarLexicon);
  assert.deepEqual(
    normalized.map((t) => t.text),
    ['Eu', 'an', 'esquecer', 'tu'],
  );
  assert.equal(normalized[2].forcedTense, 'fut');
});

test('Verb tenses: Past -em drops trailing -a (Woma -> Womem), Future -ra, and NO legacy -on', () => {
  const past = translateOcl('Eu amei.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(past.translatedText, 'Ana Womem.');

  const fut = translateOcl('Eu amarei.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(fut.translatedText, 'Ana Womara.');

  // Imperfect ir + infinitive -> Past (-em)
  const irImpf = translateOcl('Eu ia te esquecer.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(irImpf.translatedText, 'Ana Kelisem Ento.');

  // LC -> PT must NOT decode legacy -on suffix as future
  const legacyOn = translateOcl('Ana Womaon.', 'lc-to-pt', 'padrao', oclGrammarLexicon);
  assert.ok(legacyOn.translatedText.includes('[Womaon]'));
});

test('Articles Pe / Te / Ne / Ni / Un / Han and Nature Rule Ni (never Sen in PT -> LC)', () => {
  const res = translateOcl(
    'O lobo, a espada, os amigos, uma espada, uns lobos e a estrela.',
    'pt-to-lc',
    'padrao',
    oclGrammarLexicon,
  );
  assert.equal(
    res.translatedText,
    'Pe loba, Te spada, Ne amika-is, Un spada, Han loba-is e Ni astra.',
  );

  // Even in lirico variation, PT -> LC must keep Ni (not substitute Sen)
  const lirico = translateOcl('A estrela e a noite.', 'pt-to-lc', 'lirico', oclGrammarLexicon);
  assert.ok(lirico.translatedText.startsWith('Ni '));
  assert.ok(!lirico.translatedText.includes('Sen'));

  // Indefinite article before nature noun stays Un / Han
  const indefNature = translateOcl('Uma estrela.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(indefNature.translatedText, 'Un astra.');
});

test('Company particle Hena- fuses ONLY with oblique pronouns and stays standalone Hena before nouns', () => {
  const pronouns = translateOcl(
    'comigo, contigo, com ele, com ela, consigo, conosco, convosco, com eles.',
    'pt-to-lc',
    'padrao',
    oclGrammarLexicon,
  );
  assert.equal(
    pronouns.translatedText,
    'Henani, Henanti, Henanofi, Henanasi, Henasui, Henanoni, Henauri, Henanaei.',
  );

  const beforeNoun = translateOcl(
    'Eu caminho com o amigo.',
    'pt-to-lc',
    'padrao',
    oclGrammarLexicon,
  );
  assert.equal(beforeNoun.translatedText, 'Ana Pava Hena Pe amika.');
  assert.ok(!beforeNoun.translatedText.includes('Hena-'));
});

test('Reverse LC -> PT decodes an, Nia, -em, -ra, Pe/Te/Ne/Ni/Un/Han/Sen, Hena pronouns, and real pronoun agreement', () => {
  const r1 = translateOcl('Ana an Womem Ento.', 'lc-to-pt', 'padrao', oclGrammarLexicon);
  assert.equal(r1.translatedText, 'Eu não amei tu.');

  const r2 = translateOcl('Anon an Kelisra.', 'lc-to-pt', 'padrao', oclGrammarLexicon);
  assert.equal(r2.translatedText, 'Nós não esqueceremos.');

  const r3 = translateOcl('Ento Womara.', 'lc-to-pt', 'padrao', oclGrammarLexicon);
  assert.equal(r3.translatedText, 'Tu amarás.');

  const r4 = translateOcl('Nae an Venem.', 'lc-to-pt', 'padrao', oclGrammarLexicon);
  assert.equal(r4.translatedText, 'Eles não chegaram.');

  const r5 = translateOcl(
    'Nia! Sen astra, Pe loba, Te spada, Ne amika-is, Un spada, Han loba-is, Henani, Henanti, Hena Pe amika.',
    'lc-to-pt',
    'padrao',
    oclGrammarLexicon,
  );
  assert.equal(
    r5.translatedText,
    'Não! A estrela, o lobo, a espada, os amigos, uma espada, uns lobos, comigo, contigo, com o amigo.',
  );
});

test('Idiomatic rewrites (a gente, ter que, governing de), enclisis, pre-nominal adj, and accent-sensitive guards', () => {
  const agente = translateOcl('A gente vai lutar.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(agente.translatedText, 'Anon Lutara.');

  const terQue = translateOcl('Nós temos que lutar.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(terQue.translatedText, 'Anon Deva Luta.');

  const gostarDe = translateOcl('Eu gosto da floresta.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(gostarDe.translatedText, 'Ana Gosta Ni silva.');

  const enclitic = translateOcl('Ama-me e vê-lo.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(enclitic.translatedText, 'Woma Ana e Mira Nof.');

  const preAdj = translateOcl('A antiga espada.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(preAdj.translatedText, 'Te spada antika.');

  // Accent-sensitive disambiguation: "e" (conj) vs "é" (ser), "da" (de+a) vs "dá" (dar)
  const accentTest = translateOcl('O lobo é frio e dá a espada.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(accentTest.translatedText, 'Pe loba Saru frida e Dara Te spada.');

  // Plural -ões -> -ão must NOT misclassify corações as augmentative Mö
  const pluralAo = translateOcl('Os corações.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(pluralAo.translatedText, 'Ne kora-is.');

  // Proclitic "nos" before verb must NOT expand into "em + os"
  const procNos = translateOcl('Ele nos ama.', 'pt-to-lc', 'padrao', oclGrammarLexicon);
  assert.equal(procNos.translatedText, 'Nof Woma Anon.');
});

test('Honorific stacker, phonetics, diacritics legend, and runtime lexicon integration', () => {
  assert.equal(buildHonorificWord('kárnen', ['-ma', '-rê'], true, false), 'kárnen-ma-rê-is');
  assert.equal(analyzeWordPhonetics('Pētra').ruleCategory, 'initial-forte');
  assert.equal(analyzeWordPhonetics('kárnen').ruleCategory, 'diacritico');
  assert.ok(extractDiacriticsLegend('kárnen Pētra Mö sòr').length === 4);

  // Smoke-check runtime public/data/ocl-lexico.json on target sentences
  const rt1 = translateOcl('Eu não vou te esquecer.', 'pt-to-lc', 'padrao', runtimeLexicon);
  assert.ok(!rt1.translatedText.includes('['), `Uncodified token in runtime lexicon: ${rt1.translatedText}`);
  assert.ok(rt1.translatedText.includes(' an '));

  const rt2 = translateOcl('Não, eu estou com medo.', 'pt-to-lc', 'padrao', runtimeLexicon);
  assert.ok(!rt2.translatedText.includes('['), `Uncodified token in runtime lexicon: ${rt2.translatedText}`);
  assert.ok(rt2.translatedText.startsWith('Nia, '));

  const rt3 = translateOcl('Chegou a noite fria.', 'pt-to-lc', 'padrao', runtimeLexicon);
  assert.ok(!rt3.translatedText.includes('['), `Uncodified token in runtime lexicon: ${rt3.translatedText}`);
  assert.ok(rt3.translatedText.startsWith('Ni '));
});
