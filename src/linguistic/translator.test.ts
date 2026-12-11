import test from 'node:test';
import assert from 'node:assert/strict';
import { translateText, transcribeToIPA, getFullLexicon } from './translator';
import { NOUNS, VERBS } from './lexicon';
import { ARCHIVAL_CORPUS, TRANSLATOR_SAMPLES } from './corpus';

test('zero noun-verb homonym collisions exist across normative lexicon', () => {
  const nounSet = new Set(NOUNS.map((n) => n.lc.toLowerCase()));
  const suffixes = ['en', 'i', 'es', 'a', 'om', 'un', 'o'];
  for (const verb of VERBS) {
    for (const s of suffixes) {
      const form = `${verb.stem}${s}`.toLowerCase();
      assert.equal(
        nounSet.has(form),
        false,
        `Homonym collision between noun "${form}" and verb "${verb.lcInf}"`,
      );
    }
  }
});

test('deterministic noun plural and oblique case contractions (LC -> PT-BR)', () => {
  const loc = translateText('nôvaor', 'lc-to-pt');
  assert.equal(loc.translatedText, 'na noite');
  assert.ok(loc.rulesApplied.some((r) => r.ruleId === 'CLO-R03'));
  assert.ok(loc.rulesApplied.some((r) => r.ruleId === 'CLO-R09'));

  const gen = translateText('marêis', 'lc-to-pt');
  assert.equal(gen.translatedText, 'do mar');

  const pl = translateText('el sôlvan', 'lc-to-pt');
  assert.equal(pl.translatedText, 'as estrelas');
  assert.ok(pl.rulesApplied.some((r) => r.ruleId === 'CLO-R02'));
  assert.ok(pl.rulesApplied.some((r) => r.ruleId === 'CLO-R07'));
});

test('verbal tense prefixes, negation, and person conjugation', () => {
  assert.equal(translateText('ên kâri', 'lc-to-pt').translatedText, 'eu canto');
  assert.equal(translateText('êla vamêma', 'lc-to-pt').translatedText, 'ela recordou');
  assert.equal(translateText('el âgua seflûa', 'lc-to-pt').translatedText, 'a água fluía');
  assert.equal(translateText('nôm kanâvom', 'lc-to-pt').translatedText, 'nós navegaremos');
  assert.equal(translateText('êla nekapârta', 'lc-to-pt').translatedText, 'ela não partirá');
});

test('pre-nominal adjective reordering and gender-number agreement', () => {
  const femPl = translateText('el âlta sôlvan', 'lc-to-pt');
  assert.equal(femPl.translatedText, 'as estrelas altas');
  assert.ok(femPl.rulesApplied.some((r) => r.ruleId === 'CLO-R08'));

  const mascSg = translateText('el sêrena marê', 'lc-to-pt');
  assert.equal(mascSg.translatedText, 'o mar sereno');
});

test('poetic SOV to SVO clause alignment works with and without trailing obliques', () => {
  const res = translateText('Ên el âlta sôlva mîri.', 'lc-to-pt');
  assert.equal(res.translatedText, 'Eu contemplo a estrela alta.');
  assert.ok(res.rulesApplied.some((r) => r.ruleId === 'CLO-R10'));

  const withLocative = translateText('Ên el âlta sôlva mîri nôvaor.', 'lc-to-pt');
  assert.equal(withLocative.translatedText, 'Eu contemplo a estrela alta na noite.');
  assert.ok(withLocative.rulesApplied.some((r) => r.ruleId === 'CLO-R10'));
});

test('default sample renders completely grammatical Brazilian Portuguese', () => {
  const res = translateText(TRANSLATOR_SAMPLES[0].lcText, 'lc-to-pt');
  assert.equal(
    res.translatedText,
    'Eu contemplo a estrela alta na noite.\nA voz suave canta a canção do mar.',
  );
});

test('ASCII diacritic-tolerant fallback emits CLO-R01 and remains deterministic', () => {
  const res = translateText('En el alta solva miri.', 'lc-to-pt');
  assert.equal(res.translatedText, 'Eu contemplo a estrela alta.');
  assert.ok(res.rulesApplied.some((r) => r.ruleId === 'CLO-R01'));
});

test('uncodified words are explicitly flagged without hallucination', () => {
  const res = translateText('El zyxwvut brîlha.', 'lc-to-pt');
  assert.equal(res.translatedText, 'O [zyxwvut] brilha.');
  assert.deepEqual(res.uncodifiedTokens, ['zyxwvut']);
  assert.ok(res.rulesApplied.some((r) => r.ruleId === 'CLO-R11'));
});

test('IPA transcription is deterministic and properly delimited', () => {
  const ipa = transcribeToIPA('El sêrena marê');
  assert.equal(ipa, '/el sˈeɾena maɾˈe/');
});

test('inverse deterministic PT-BR -> LC translation works for core grammar', () => {
  const res = translateText('Eu canto na noite.', 'pt-to-lc');
  assert.equal(res.translatedText, 'Ên kâri nôvaor.');

  const adjRes = translateText('a estrela alta', 'pt-to-lc');
  assert.equal(adjRes.translatedText, 'el âlta sôlva');

  const negRes = translateText('Ela não vive.', 'pt-to-lc');
  assert.equal(negRes.translatedText, 'Êla nevîva.');
});

test('every archival corpus text and sample preset translates with 100% lexical coverage', () => {
  for (const entry of ARCHIVAL_CORPUS) {
    const res = translateText(entry.lcText, 'lc-to-pt');
    assert.equal(
      res.uncodifiedTokens.length,
      0,
      `Corpus ${entry.accessionId} has uncodified tokens: ${res.uncodifiedTokens.join(', ')}`,
    );
    assert.equal(res.coveragePercent, 100);
    assert.ok(res.translatedText.length > 10);
  }

  for (const sample of TRANSLATOR_SAMPLES) {
    const res = translateText(sample.lcText, 'lc-to-pt');
    assert.equal(
      res.uncodifiedTokens.length,
      0,
      `Sample ${sample.id} has uncodified tokens: ${res.uncodifiedTokens.join(', ')}`,
    );
  }
});

test('full normative lexicon exposes >130 codified entries', () => {
  const lex = getFullLexicon();
  assert.ok(lex.length >= 130, `Expected >= 130 lexicon entries, got ${lex.length}`);
});
