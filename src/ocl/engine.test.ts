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
const lexiconData = JSON.parse(fs.readFileSync(lexiconPath, 'utf-8')) as OclLexiconData;

test('ocl-lexico.json loads with Norma v1.0 metadata and expanded vocabulary', () => {
  assert.equal(lexiconData.meta.normaBadge, 'Norma v1.0 · JSON');
  assert.equal(lexiconData.honorificos.length, 6);
  assert.equal(lexiconData.particulas.length, 5);
  assert.equal(lexiconData.variacoes.length, 4);
  assert.ok(lexiconData.lexico.length >= 120);
});

test('Nature Rule (Ni) and Past Tense (-em dropping final -a) trigger in PT-BR -> LC', () => {
  const res = translateOcl(
    'A estrela brilhou sobre o mar sereno.',
    'pt-to-lc',
    'padrao',
    lexiconData,
  );
  assert.equal(res.translatedText, 'Ni sōlva prīlem sòr Ni gēra sēren.');
  assert.ok(res.appliedRuleSummary.some((r) => r.includes('Regra da Natureza')));
  assert.ok(res.appliedRuleSummary.some((r) => r.includes('elisão do -a final')));
  assert.ok(res.tokens.some((t) => t.slot === 'Sujeito'));
  assert.ok(res.tokens.some((t) => t.slot === 'Verbo'));
  assert.ok(res.tokens.some((t) => t.slot === 'Objeto'));
});

test('Articles Pe / Te / Ne / Un / Han map non-nature nouns accurately', () => {
  const res = translateOcl(
    'O mestre cantou a canção. Os amigos escrevem uma carta e uns versos.',
    'pt-to-lc',
    'padrao',
    lexiconData,
  );
  assert.equal(
    res.translatedText,
    'Pe mēstra-jo kárinem Te kárnen. Ne sōra-ma-is skrīva Un lētra è Han vērsu-is.',
  );
});

test('Negation: verbal an before main verb across clitics/auxiliaries, standalone Nia only when isolated', () => {
  const cliticNeg = translateOcl('Eu não te amo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(cliticNeg.translatedText, 'Rēna an māren tūla.');
  assert.ok(cliticNeg.appliedRuleSummary.some((r) => r.includes('Negação verbal: an')));
  assert.ok(cliticNeg.appliedRuleSummary.some((r) => r.includes('pronome oblíquo')));

  const auxNeg = translateOcl('Nós não vamos esquecer.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(auxNeg.translatedText, 'Nōmin an qēlisra.');
  assert.ok(auxNeg.appliedRuleSummary.some((r) => r.includes('Tempo: Futuro -ra')));

  const auxNeg3 = translateOcl('Ele não vai cair.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(auxNeg3.translatedText, 'Sēru an kālara.');

  const standalone = translateOcl('Não.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(standalone.translatedText, 'Nia.');
  assert.ok(standalone.appliedRuleSummary.includes('Negação isolada: Nia'));

  const isolatedComma = translateOcl('Não, eu quero cantar.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(isolatedComma.translatedText, 'Nia, rēna qēra kárin.');
});

test('Reverse LC -> PT decodes an and Nia while preserving subject-verb person agreement across an', () => {
  const res1 = translateOcl('Rēna an māren tūla.', 'lc-to-pt', 'padrao', lexiconData);
  assert.equal(res1.translatedText, 'Eu não amo tu.');

  const res2 = translateOcl('Nōmin an qēlisra.', 'lc-to-pt', 'padrao', lexiconData);
  assert.equal(res2.translatedText, 'Nós não esqueceremos.');

  const res3 = translateOcl('Nia! Ni sōlva prīlem.', 'lc-to-pt', 'padrao', lexiconData);
  assert.equal(res3.translatedText, 'Não! A estrela brilhou.');
});

test('Periphrastic tenses (ir + inf, estar + gerund, ter + participle) map to OCL absolute tenses', () => {
  const fut = translateOcl('Vou amar a luz.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(fut.translatedText, 'Mārenra Ni pēla.');

  const progPres = translateOcl('Estou correndo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(progPres.translatedText, 'Kūri.');

  const progPass = translateOcl('Ela estava cantando.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(progPass.translatedText, 'Sēra kárinem.');

  const perfPass = translateOcl('Eu tinha visto o mar.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(perfPass.translatedText, 'Rēna vērem Ni gēra.');
});

test('Clitic reordering (proclisis and enclisis) produces strict SVO', () => {
  const proc = translateOcl('Eu te vejo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(proc.translatedText, 'Rēna vēra tūla.');

  const enc1 = translateOcl('Ama-me.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(enc1.translatedText, 'Māren rēna.');

  const enc2 = translateOcl('Diga-nos a verdade.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(enc2.translatedText, 'Dīsa nōmin Te vērda.');

  const enc3 = translateOcl('Vê-lo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(enc3.translatedText, 'Vēra sēru.');
});

test('Idiomatic expressions rewrite to underlying meaning and drop governing de', () => {
  const medo = translateOcl('Eu estou com medo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(medo.translatedText, 'Rēna sēnti fōba.');
  assert.ok(medo.appliedRuleSummary.some((r) => r.includes('Reescrita idiomática')));

  const dever = translateOcl('Nós temos que lutar.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(dever.translatedText, 'Nōmin dēva lūta.');

  const existir = translateOcl('Há luz.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(existir.translatedText, 'Sīsta pēla.');

  const gostar = translateOcl('Eu gosto da estrela.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(gostar.translatedText, 'Rēna gōsta Ni sōlva.');
  assert.ok(gostar.appliedRuleSummary.some((r) => r.includes("elisão da preposição gramatical 'de'")));
});

test('Modifiers, adjective standardization, VS -> SVO inversion, and Hena- oblique fusion', () => {
  const adjOrder = translateOcl('A antiga espada brilha.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(adjOrder.translatedText, 'Te spāda qāntik prīla.');
  assert.ok(adjOrder.appliedRuleSummary.some((r) => r.includes('Substantivo + Adjetivo')));

  const sizeMod = translateOcl('A pequena estrela e o grande mar.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(sizeMod.translatedText, 'Ni Ink sōlva è Ni Mö gēra.');

  const vs1 = translateOcl('Chegou a noite.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(vs1.translatedText, 'Ni qēna vēnem.');
  assert.ok(vs1.appliedRuleSummary.some((r) => r.includes('VS → SVO')));

  const vs2 = translateOcl('Caiu a estrela.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(vs2.translatedText, 'Ni sōlva kālem.');

  const hena = translateOcl('Eu caminho contigo e ela fala comigo.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(hena.translatedText, 'Rēna pāvan Hena-tūla è sēra sālen Hena-rēna.');
});

test('4-stage fallback pipeline handles contractions, diminutives, augmentatives, stemmer, and synonyms', () => {
  const contractions = translateOcl('Eu caminharei pelo caminho num dia dele.', 'pt-to-lc', 'padrao', lexiconData);
  assert.ok(!contractions.translatedText.includes('['), `Unexpected uncodified token in: ${contractions.translatedText}`);
  assert.equal(contractions.translatedText, 'Rēna pāvanra pòr Pe kāmin èn Ni dīva dè sēru.');

  const dimAug = translateOcl('A estrelinha brilha sobre o marzão.', 'pt-to-lc', 'padrao', lexiconData);
  assert.equal(dimAug.translatedText, 'Ni Ink sōlva prīla sòr Ni Mö gēra.');

  const stemAndSyn = translateOcl('O garoto bonito enxergava a florzinha.', 'pt-to-lc', 'padrao', lexiconData);
  assert.ok(!stemAndSyn.translatedText.includes('['), `Unexpected uncodified token in: ${stemAndSyn.translatedText}`);
  assert.equal(stemAndSyn.translatedText, 'Pe pūli bēla vērem Ni Ink pīra.');
});

test('Honorific Stacker, variations, phonetics, and LC -> PT honorific decoding remain intact', () => {
  assert.equal(buildHonorificWord('kárnen', ['-ma', '-rê'], true, false), 'kárnen-ma-rê-is');

  const lcToPt = translateOcl(
    'Ha Ni sōlva-rê! Rēna trēvisem Sen gēra-ma-is Hena-tūla.',
    'lc-to-pt',
    'padrao',
    lexiconData,
  );
  assert.equal(lcToPt.translatedText, 'Ó a estrela! Eu contemplei os mares contigo.');

  const lirico = translateOcl('A estrela brilha.', 'pt-to-lc', 'lirico', lexiconData);
  assert.ok(lirico.translatedText.includes('Sen sōlvā'));

  const arcaico = translateOcl('A estrela brilha.', 'pt-to-lc', 'arcaico', lexiconData);
  assert.ok(arcaico.translatedText.startsWith('Ha '));

  const coloquial = translateOcl('A estrela brilha.', 'pt-to-lc', 'coloquial', lexiconData);
  assert.equal(coloquial.translatedText, 'Ni solva prila.');

  assert.equal(analyzeWordPhonetics('trēvisem').ruleCategory, 'initial-forte');
  assert.equal(analyzeWordPhonetics('kárnen').ruleCategory, 'diacritico');
  assert.ok(extractDiacriticsLegend('kárnen sōlva söulva sòr').length === 4);

  const normalized = normalizePortugueseClause(['Eu', 'não', 'te', 'amo'], lexiconData);
  assert.deepEqual(
    normalized.map((t) => t.text),
    ['Eu', 'an', 'amo', 'tu'],
  );
});
