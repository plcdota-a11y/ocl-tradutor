import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeWordPhonetics,
  buildHonorificWord,
  extractDiacriticsLegend,
  translateOcl,
} from './engine';
import type { OclLexiconData } from './types';

const lexiconPath = path.resolve(process.cwd(), 'public/data/ocl-lexico.json');
const lexiconData = JSON.parse(fs.readFileSync(lexiconPath, 'utf-8')) as OclLexiconData;

test('ocl-lexico.json loads with Norma v1.0 metadata and complete tables', () => {
  assert.equal(lexiconData.meta.normaBadge, 'Norma v1.0 · JSON');
  assert.equal(lexiconData.honorificos.length, 6);
  assert.equal(lexiconData.particulas.length, 5);
  assert.equal(lexiconData.variacoes.length, 4);
  assert.ok(lexiconData.lexico.length >= 60);
});

test('Nature Rule (Neutro Ni/Sen) and Past Tense (-em) trigger in PT-BR -> LC', () => {
  const res = translateOcl(
    'A estrela brilhou sobre o mar sereno.',
    'pt-to-lc',
    'padrao',
    lexiconData,
  );
  assert.equal(res.translatedText, 'Ni sōlva prīlaem sòr Sen gēra sēren.');
  assert.ok(res.appliedRuleSummary.includes('Regra da Natureza: Neutro Ni/Sen'));
  assert.ok(res.appliedRuleSummary.includes('Tempo: Passado -em'));
  assert.ok(res.tokens.some((t) => t.slot === 'Sujeito'));
  assert.ok(res.tokens.some((t) => t.slot === 'Verbo'));
  assert.ok(res.tokens.some((t) => t.slot === 'Objeto'));
});

test('Honorific Stacker stacks suffixes before plural -is', () => {
  const stacked = buildHonorificWord('kárnen', ['-ma', '-rê'], true, false);
  assert.equal(stacked, 'kárnen-ma-rê-is');

  const compact = buildHonorificWord('kárnen', ['-ma', '-k'], true, true);
  assert.equal(compact, 'kárnenmakis');
});

test('Negation particle an and Future tense (-on) work deterministically', () => {
  const res = translateOcl(
    'Nós não esqueceremos a luz pura.',
    'pt-to-lc',
    'padrao',
    lexiconData,
  );
  assert.equal(res.translatedText, 'Nōmin an qēlison Sen pēla pūra.');
  assert.ok(res.appliedRuleSummary.includes('Partícula de Negação: an'));
  assert.ok(res.appliedRuleSummary.includes('Tempo: Futuro -on'));
});

test('LC -> PT-BR decodes Ha vocative, Ni/Sen, honorifics, plural -is, and -em past tense', () => {
  const res = translateOcl(
    'Ha Ni sōlva-rê! Rēna trēvisem Sen gēra-ma-is.',
    'lc-to-pt',
    'padrao',
    lexiconData,
  );
  assert.equal(res.translatedText, 'Ó a estrela! Eu contemplei os mares.');
  assert.ok(res.appliedRuleSummary.some((r) => r.includes('Trava por Honorífico')));
  assert.ok(res.appliedRuleSummary.includes('Tempo: Passado -em'));
  assert.ok(res.appliedRuleSummary.includes('Regra da Natureza: Neutro Ni/Sen'));
});

test('Linguistic variations transform LC output deterministically', () => {
  const lirico = translateOcl('A estrela brilha.', 'pt-to-lc', 'lirico', lexiconData);
  assert.ok(lirico.translatedText.includes('Sen sōlvā'));

  const arcaico = translateOcl('A estrela brilha.', 'pt-to-lc', 'arcaico', lexiconData);
  assert.ok(arcaico.translatedText.startsWith('Ha '));
  assert.ok(arcaico.translatedText.includes('söulva'));

  const coloquial = translateOcl('A estrela brilha.', 'pt-to-lc', 'coloquial', lexiconData);
  assert.equal(coloquial.translatedText, 'Ni solva prila.');
});

test('Phonetic stress analyzer identifies strong initials (P, S, R, TR, GE, Q) and diacritics legend', () => {
  const pStrong = analyzeWordPhonetics('trēvisem');
  assert.equal(pStrong.ruleCategory, 'initial-forte');
  assert.equal(pStrong.stressedIndex, 0);

  const acute = analyzeWordPhonetics('kárnen');
  assert.equal(acute.ruleCategory, 'diacritico');
  assert.equal(acute.stressedIndex, 0);

  const legend = extractDiacriticsLegend('kárnen sōlva söulva sòr');
  const names = legend.map((l) => l.nome);
  assert.ok(names.includes('Agudo'));
  assert.ok(names.includes('Mácron'));
  assert.ok(names.includes('Trema'));
  assert.ok(names.includes('Grave'));
});
