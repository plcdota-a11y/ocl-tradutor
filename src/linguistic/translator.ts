import {
  ADJECTIVES,
  DETERMINERS,
  FUNCTION_WORDS,
  NOUNS,
  VERBS,
} from './lexicon';
import type {
  AdjectiveEntry,
  CaseType,
  DeterminerEntry,
  FunctionWordEntry,
  Gender,
  LexiconItem,
  NounEntry,
  NumberForm,
  PartOfSpeech,
  RuleApplication,
  TokenGloss,
  TranslationDirection,
  TranslationResult,
  VerbEntry,
  VerbPerson,
  VerbTense,
} from './types';

export function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function transcribeWordToIPA(lcWord: string): string {
  const clean = lcWord.toLowerCase();
  let ipa = clean;

  // Digraphs first
  ipa = ipa
    .replace(/lh/g, 'ʎ')
    .replace(/nh/g, 'ɲ')
    .replace(/ch/g, 'ʃ')
    .replace(/th/g, 'θ')
    .replace(/kh/g, 'x')
    .replace(/rr/g, 'ʁ')
    .replace(/ss/g, 's');

  // Stressed / marked vowels in Lyric-Carnenian orthography
  ipa = ipa
    .replace(/â/g, 'ˈa')
    .replace(/á/g, 'ˈa')
    .replace(/ê/g, 'ˈe')
    .replace(/é/g, 'ˈɛ')
    .replace(/î/g, 'ˈi')
    .replace(/í/g, 'ˈi')
    .replace(/ô/g, 'ˈo')
    .replace(/ó/g, 'ˈɔ')
    .replace(/û/g, 'ˈu')
    .replace(/ú/g, 'ˈu')
    .replace(/ã/g, 'ɐ̃')
    .replace(/õ/g, 'õ');

  // Consonant adjustments
  ipa = ipa
    .replace(/c(?=[ei])/g, 's')
    .replace(/c/g, 'k')
    .replace(/g(?=[ei])/g, 'ʒ')
    .replace(/j/g, 'ʒ')
    .replace(/x/g, 'ks')
    .replace(/r(?=[aeiouˈ])/g, 'ɾ');

  return ipa;
}

export function transcribeToIPA(lcText: string): string {
  if (!lcText.trim()) return '';
  const lines = lcText.split('\n');
  const transcribedLines = lines.map((line) => {
    const parts = line.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ]+/g) ?? [];
    return parts
      .map((part) => {
        if (/^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(part)) {
          return transcribeWordToIPA(part);
        }
        return part;
      })
      .join('');
  });
  return `/${transcribedLines.join(' / ')}/`;
}

// Fast normalized lookup maps for deterministic LC analysis
const nounMap = new Map<string, NounEntry>();
const nounAsciiMap = new Map<string, NounEntry>();
for (const n of NOUNS) {
  nounMap.set(n.lc.toLowerCase(), n);
  nounAsciiMap.set(stripDiacritics(n.lc), n);
}

const verbMap = new Map<string, VerbEntry>();
const verbAsciiMap = new Map<string, VerbEntry>();
for (const v of VERBS) {
  verbMap.set(v.stem.toLowerCase(), v);
  verbAsciiMap.set(stripDiacritics(v.stem), v);
}

const adjMap = new Map<string, AdjectiveEntry>();
const adjAsciiMap = new Map<string, AdjectiveEntry>();
for (const a of ADJECTIVES) {
  adjMap.set(a.lc.toLowerCase(), a);
  adjAsciiMap.set(stripDiacritics(a.lc), a);
}

const detMap = new Map<string, DeterminerEntry>();
const detAsciiMap = new Map<string, DeterminerEntry>();
for (const d of DETERMINERS) {
  detMap.set(d.lc.toLowerCase(), d);
  detAsciiMap.set(stripDiacritics(d.lc), d);
}

const funcMap = new Map<string, FunctionWordEntry>();
const funcAsciiMap = new Map<string, FunctionWordEntry>();
for (const f of FUNCTION_WORDS) {
  funcMap.set(f.lc.toLowerCase(), f);
  funcAsciiMap.set(stripDiacritics(f.lc), f);
}

interface ParsedNoun {
  kind: 'noun';
  entry: NounEntry;
  number: NumberForm;
  caseType: CaseType;
  usedAsciiFallback: boolean;
}

interface ParsedVerb {
  kind: 'verb';
  entry: VerbEntry;
  tense: VerbTense;
  person: VerbPerson;
  negated: boolean;
  usedAsciiFallback: boolean;
}

interface ParsedAdjective {
  kind: 'adjective';
  entry: AdjectiveEntry;
  usedAsciiFallback: boolean;
}

interface ParsedDeterminer {
  kind: 'determiner';
  entry: DeterminerEntry;
  usedAsciiFallback: boolean;
}

interface ParsedFunction {
  kind: 'function';
  entry: FunctionWordEntry;
  usedAsciiFallback: boolean;
}

interface ParsedUnknown {
  kind: 'unknown';
  raw: string;
}

type ParsedToken =
  | ParsedNoun
  | ParsedVerb
  | ParsedAdjective
  | ParsedDeterminer
  | ParsedFunction
  | ParsedUnknown;

function lookupNoun(candidate: string): { entry: NounEntry; ascii: boolean } | null {
  const exact = nounMap.get(candidate.toLowerCase());
  if (exact) return { entry: exact, ascii: false };
  const ascii = nounAsciiMap.get(stripDiacritics(candidate));
  if (ascii) return { entry: ascii, ascii: true };
  return null;
}

function lookupVerbStem(candidate: string): { entry: VerbEntry; ascii: boolean } | null {
  const exact = verbMap.get(candidate.toLowerCase());
  if (exact) return { entry: exact, ascii: false };
  const ascii = verbAsciiMap.get(stripDiacritics(candidate));
  if (ascii) return { entry: ascii, ascii: true };
  return null;
}

function parseLCNoun(rawLower: string): ParsedNoun | null {
  // 1. Direct nominative singular
  const direct = lookupNoun(rawLower);
  if (direct) {
    return {
      kind: 'noun',
      entry: direct.entry,
      number: 'sg',
      caseType: 'nom',
      usedAsciiFallback: direct.ascii,
    };
  }

  // 2. Check oblique case suffixes: -is (gen), -or (loc), -al (all), -um (ins)
  const caseSuffixes: Array<{ suffix: string; caseType: CaseType }> = [
    { suffix: 'is', caseType: 'gen' },
    { suffix: 'or', caseType: 'loc' },
    { suffix: 'al', caseType: 'all' },
    { suffix: 'um', caseType: 'ins' },
  ];

  for (const { suffix, caseType } of caseSuffixes) {
    if (rawLower.length > suffix.length + 2 && rawLower.endsWith(suffix)) {
      const base = rawLower.slice(0, -suffix.length);
      // Singular + case (e.g. nôvaor -> nôva + or)
      const sgHit =
        lookupNoun(base) ??
        lookupNoun(`${base}a`) ??
        lookupNoun(`${base}e`) ??
        lookupNoun(`${base}u`);
      if (sgHit) {
        return {
          kind: 'noun',
          entry: sgHit.entry,
          number: 'sg',
          caseType,
          usedAsciiFallback: sgHit.ascii,
        };
      }
      // Plural (-en or -n) + case (e.g. sôlvanor -> sôlva + n + or)
      if (base.endsWith('en')) {
        const plHit = lookupNoun(base.slice(0, -2));
        if (plHit) {
          return {
            kind: 'noun',
            entry: plHit.entry,
            number: 'pl',
            caseType,
            usedAsciiFallback: plHit.ascii,
          };
        }
      }
      if (base.endsWith('n')) {
        const plHit = lookupNoun(base.slice(0, -1));
        if (plHit) {
          return {
            kind: 'noun',
            entry: plHit.entry,
            number: 'pl',
            caseType,
            usedAsciiFallback: plHit.ascii,
          };
        }
      }
    }
  }

  // 3. Nominative plural: -en (after consonant) or -n (after vowel)
  if (rawLower.length > 3 && rawLower.endsWith('en')) {
    const hit = lookupNoun(rawLower.slice(0, -2));
    if (hit) {
      return {
        kind: 'noun',
        entry: hit.entry,
        number: 'pl',
        caseType: 'nom',
        usedAsciiFallback: hit.ascii,
      };
    }
  }
  if (rawLower.length > 3 && rawLower.endsWith('n')) {
    const hit = lookupNoun(rawLower.slice(0, -1));
    if (hit) {
      return {
        kind: 'noun',
        entry: hit.entry,
        number: 'pl',
        caseType: 'nom',
        usedAsciiFallback: hit.ascii,
      };
    }
  }

  return null;
}

function parseLCVerb(rawLower: string): ParsedVerb | null {
  let working = rawLower;
  let negated = false;
  let tense: VerbTense = 'pres';

  // Optional negation prefix ne-
  if (working.startsWith('ne') && working.length > 4) {
    // Check if stripping ne- yields a valid verb (avoid colliding with words like nêvoa)
    const afterNe = working.slice(2);
    const tryNegated = parseVerbTenseAndEnding(afterNe);
    if (tryNegated) {
      return {
        ...tryNegated,
        negated: true,
      };
    }
  }

  const direct = parseVerbTenseAndEnding(working);
  if (direct) {
    return {
      ...direct,
      negated,
    };
  }

  // Fallback for tense without ne-
  void tense;
  return null;
}

function parseVerbTenseAndEnding(word: string): Omit<ParsedVerb, 'negated'> | null {
  const tensePrefixes: Array<{ prefix: string; tense: VerbTense }> = [
    { prefix: 'va', tense: 'pret' },
    { prefix: 'se', tense: 'impf' },
    { prefix: 'ka', tense: 'fut' },
    { prefix: '', tense: 'pres' },
  ];

  const endings: Array<{ suffix: string; person: VerbPerson }> = [
    { suffix: 'en', person: 'inf' },
    { suffix: 'es', person: '2sg' },
    { suffix: 'om', person: '1pl' },
    { suffix: 'un', person: '3pl' },
    { suffix: 'i', person: '1sg' },
    { suffix: 'a', person: '3sg' },
    { suffix: 'o', person: 'imp' },
  ];

  for (const { prefix, tense } of tensePrefixes) {
    if (prefix && !word.startsWith(prefix)) continue;
    const withoutTense = prefix ? word.slice(prefix.length) : word;
    for (const { suffix, person } of endings) {
      if (withoutTense.length > suffix.length + 1 && withoutTense.endsWith(suffix)) {
        const stem = withoutTense.slice(0, -suffix.length);
        const hit = lookupVerbStem(stem);
        if (hit) {
          return {
            kind: 'verb',
            entry: hit.entry,
            tense,
            person,
            usedAsciiFallback: hit.ascii,
          };
        }
      }
    }
  }
  return null;
}

function analyzeLCToken(rawToken: string): ParsedToken {
  const lower = rawToken.toLowerCase();
  const ascii = stripDiacritics(lower);

  // Determiners first (short closed class: el, un, tê, sâ, mî, nôs...)
  const detExact = detMap.get(lower);
  if (detExact) return { kind: 'determiner', entry: detExact, usedAsciiFallback: false };

  // Function words exact match
  const funcExact = funcMap.get(lower);
  if (funcExact) return { kind: 'function', entry: funcExact, usedAsciiFallback: false };

  // Adjectives exact match
  const adjExact = adjMap.get(lower);
  if (adjExact) return { kind: 'adjective', entry: adjExact, usedAsciiFallback: false };

  // Nouns exact or inflected
  const nounParsed = parseLCNoun(lower);
  if (nounParsed && !nounParsed.usedAsciiFallback) return nounParsed;

  // Verbs exact or inflected
  const verbParsed = parseLCVerb(lower);
  if (verbParsed && !verbParsed.usedAsciiFallback) return verbParsed;

  // ASCII-tolerant fallbacks (when user types without diacritics)
  const detAscii = detAsciiMap.get(ascii);
  if (detAscii) return { kind: 'determiner', entry: detAscii, usedAsciiFallback: true };

  const funcAscii = funcAsciiMap.get(ascii);
  if (funcAscii) return { kind: 'function', entry: funcAscii, usedAsciiFallback: true };

  const adjAscii = adjAsciiMap.get(ascii);
  if (adjAscii) return { kind: 'adjective', entry: adjAscii, usedAsciiFallback: true };

  if (nounParsed) return nounParsed;
  if (verbParsed) return verbParsed;

  return { kind: 'unknown', raw: rawToken };
}

function selectDeterminerPt(entry: DeterminerEntry, gender: Gender, number: NumberForm): string {
  if (gender === 'm' && number === 'sg') return entry.ptMsg;
  if (gender === 'f' && number === 'sg') return entry.ptFsg;
  if (gender === 'm' && number === 'pl') return entry.ptMpl;
  return entry.ptFpl;
}

function selectAdjectivePt(entry: AdjectiveEntry, gender: Gender, number: NumberForm): string {
  if (gender === 'm' && number === 'sg') return entry.ptMsg;
  if (gender === 'f' && number === 'sg') return entry.ptFsg;
  if (gender === 'm' && number === 'pl') return entry.ptMpl;
  return entry.ptFpl;
}

function conjugateVerbPt(verb: VerbEntry, tense: VerbTense, person: VerbPerson): string {
  if (person === 'inf') return verb.pt.inf;
  if (person === 'imp') return verb.pt.imp;
  return verb.pt[tense][person];
}

function applyCapitalization(template: string, text: string): string {
  if (!text) return text;
  if (template === template.toUpperCase() && template.length > 1) {
    return text.toUpperCase();
  }
  if (template[0] === template[0].toUpperCase() && template[0] !== template[0].toLowerCase()) {
    return text[0].toUpperCase() + text.slice(1);
  }
  return text;
}

function contractPtPrepositions(
  words: string[],
  rules: RuleApplication[],
  seenRules: Set<string>,
): string[] {
  const contractions: Record<string, Record<string, string>> = {
    de: {
      o: 'do',
      a: 'da',
      os: 'dos',
      as: 'das',
      um: 'dum',
      uma: 'duma',
      este: 'deste',
      esta: 'desta',
      estes: 'destes',
      estas: 'destas',
      aquele: 'daquele',
      aquela: 'daquela',
    },
    em: {
      o: 'no',
      a: 'na',
      os: 'nos',
      as: 'nas',
      um: 'num',
      uma: 'numa',
      este: 'neste',
      esta: 'nesta',
      estes: 'nestes',
      estas: 'nestas',
      aquele: 'naquele',
      aquela: 'naquela',
    },
    por: {
      o: 'pelo',
      a: 'pela',
      os: 'pelos',
      as: 'pelas',
    },
  };

  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const curr = words[i];
    const next = words[i + 1];
    const currLower = curr.toLowerCase();
    const nextLower = next?.toLowerCase();
    if (next && contractions[currLower]?.[nextLower]) {
      const contracted = applyCapitalization(curr, contractions[currLower][nextLower]);
      out.push(contracted);
      const key = `CLO-R09:${currLower}+${nextLower}`;
      if (!seenRules.has(key)) {
        seenRules.add(key);
        rules.push({
          ruleId: 'CLO-R09',
          ruleName: 'Lusophone Preposition Contraction',
          sourceSegment: `${curr} ${next}`,
          outputSegment: contracted,
          explanation: `Mandatory PT-BR contraction of preposition "${currLower}" with determiner "${nextLower}".`,
        });
      }
      i++;
    } else {
      out.push(curr);
    }
  }
  return out;
}

function casePrepositionPt(caseType: CaseType): string | null {
  switch (caseType) {
    case 'gen':
      return 'de';
    case 'loc':
      return 'em';
    case 'all':
      return 'para';
    case 'ins':
      return 'com';
    default:
      return null;
  }
}

function caseLabel(caseType: CaseType): string {
  switch (caseType) {
    case 'gen':
      return 'GEN (-is)';
    case 'loc':
      return 'LOC (-or)';
    case 'all':
      return 'ALL (-al)';
    case 'ins':
      return 'INS (-um)';
    default:
      return 'NOM';
  }
}

function tenseLabel(tense: VerbTense): string {
  switch (tense) {
    case 'pret':
      return 'PRET (va-)';
    case 'impf':
      return 'IMPF (se-)';
    case 'fut':
      return 'FUT (ka-)';
    default:
      return 'PRES';
  }
}

interface ClauseItem {
  raw: string;
  parsed: ParsedToken;
  wasCapitalized: boolean;
}

function translateLCClause(
  items: ClauseItem[],
  glosses: TokenGloss[],
  rules: RuleApplication[],
  seenRules: Set<string>,
  uncodified: string[],
): string {
  const pushRule = (
    ruleId: string,
    ruleName: string,
    sourceSegment: string,
    outputSegment: string,
    explanation: string,
  ) => {
    const key = `${ruleId}:${sourceSegment}->${outputSegment}`;
    if (!seenRules.has(key)) {
      seenRules.add(key);
      rules.push({ ruleId, ruleName, sourceSegment, outputSegment, explanation });
    }
  };

  // Detect poetic SOV pattern: [Pronoun] [Object NP] [Verb(conjugated)] [Optional trailing obliques]
  let workingItems = [...items];
  if (workingItems.length >= 3) {
    const first = workingItems[0];
    const verbIdx = workingItems.findIndex(
      (it, idx) => idx >= 2 && it.parsed.kind === 'verb' && it.parsed.person !== 'inf',
    );
    const hasEarlierVerb =
      verbIdx > 0 &&
      workingItems.slice(0, verbIdx).some((it) => it.parsed.kind === 'verb');

    if (
      verbIdx >= 2 &&
      !hasEarlierVerb &&
      first.parsed.kind === 'function' &&
      first.parsed.entry.pos === 'pronoun'
    ) {
      const objectSlice = workingItems.slice(1, verbIdx);
      const trailingSlice = workingItems.slice(verbIdx + 1);
      const hasNominativeNoun = objectSlice.some(
        (it) => it.parsed.kind === 'noun' && it.parsed.caseType === 'nom',
      );
      if (hasNominativeNoun) {
        const reordered = [first, workingItems[verbIdx], ...objectSlice, ...trailingSlice];
        pushRule(
          'CLO-R10',
          'Poetic SOV → SVO Clause Alignment',
          workingItems.map((it) => it.raw).join(' '),
          reordered.map((it) => it.raw).join(' '),
          'Poetic Lyric-Carnenian SOV verb shifted directly after the subject for canonical Brazilian Portuguese SVO order.',
        );
        workingItems = reordered;
      }
    }
  }

  const ptWords: string[] = [];

  for (let i = 0; i < workingItems.length; i++) {
    const item = workingItems[i];
    const p = item.parsed;

    if (
      p.kind !== 'unknown' &&
      'usedAsciiFallback' in p &&
      p.usedAsciiFallback
    ) {
      const canonical =
        p.kind === 'verb'
          ? p.entry.lcInf
          : p.entry.lc;
      pushRule(
        'CLO-R01',
        'Orthographic Diacritic Normalization',
        item.raw,
        canonical,
        `ASCII input "${item.raw}" matched deterministically to codified normative root "${canonical}".`,
      );
    }

    // Pattern: [Determiner?] [Adjective] [Noun] OR [Determiner] [Noun]
    if (p.kind === 'determiner') {
      const next1 = workingItems[i + 1];
      const next2 = workingItems[i + 2];

      // Case A: Det + Adj + Noun
      if (
        next1?.parsed.kind === 'adjective' &&
        next2?.parsed.kind === 'noun'
      ) {
        const noun = next2.parsed;
        const adj = next1.parsed;
        const detPt = selectDeterminerPt(p.entry, noun.entry.gender, noun.number);
        const nounPt = noun.number === 'pl' ? noun.entry.ptPl : noun.entry.ptSg;
        const adjPt = selectAdjectivePt(adj.entry, noun.entry.gender, noun.number);
        const casePrep = casePrepositionPt(noun.caseType);

        if (casePrep) {
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, casePrep) : casePrep);
          ptWords.push(detPt);
          pushRule(
            'CLO-R03',
            'Nominal Oblique Case Resolution',
            next2.raw,
            `${casePrep} ${detPt} ${nounPt}`,
            `Case suffix ${caseLabel(noun.caseType)} rendered as PT-BR preposition "${casePrep}".`,
          );
        } else {
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, detPt) : detPt);
        }

        ptWords.push(nounPt);
        ptWords.push(adjPt);

        pushRule(
          'CLO-R07',
          'Determiner Gender-Number Agreement',
          `${item.raw} ${next2.raw}`,
          `${detPt} ${nounPt}`,
          `Determiner "${p.entry.lc}" inflected to "${detPt}" (${noun.entry.gender === 'f' ? 'feminine' : 'masculine'} ${noun.number === 'pl' ? 'plural' : 'singular'}).`,
        );
        pushRule(
          'CLO-R08',
          'Attributive Adjective Reordering & Agreement',
          `${next1.raw} ${next2.raw}`,
          `${nounPt} ${adjPt}`,
          `Pre-nominal LC adjective "${adj.entry.lc}" repositioned post-nominally and inflected to "${adjPt}".`,
        );

        if (noun.number === 'pl') {
          pushRule(
            'CLO-R02',
            'Nominal Plural Inflection',
            next2.raw,
            nounPt,
            `Plural suffix applied to root "${noun.entry.lc}" → "${nounPt}".`,
          );
        }

        glosses.push(
          {
            source: item.raw,
            normalizedRoot: p.entry.lc,
            pos: 'determiner',
            morphology: `DET.${noun.entry.gender.toUpperCase()}.${noun.number.toUpperCase()}`,
            target: detPt,
            ipa: transcribeWordToIPA(item.raw),
          },
          {
            source: next1.raw,
            normalizedRoot: adj.entry.lc,
            pos: 'adjective',
            morphology: `ADJ.${noun.entry.gender.toUpperCase()}.${noun.number.toUpperCase()}`,
            target: adjPt,
            ipa: transcribeWordToIPA(next1.raw),
          },
          {
            source: next2.raw,
            normalizedRoot: noun.entry.lc,
            pos: 'noun',
            morphology: `N.${noun.number.toUpperCase()}.${caseLabel(noun.caseType)}`,
            target: casePrep ? `${casePrep} ... ${nounPt}` : nounPt,
            ipa: transcribeWordToIPA(next2.raw),
          },
        );

        i += 2;
        continue;
      }

      // Case B: Det + Noun
      if (next1?.parsed.kind === 'noun') {
        const noun = next1.parsed;
        const detPt = selectDeterminerPt(p.entry, noun.entry.gender, noun.number);
        const nounPt = noun.number === 'pl' ? noun.entry.ptPl : noun.entry.ptSg;
        const casePrep = casePrepositionPt(noun.caseType);

        if (casePrep) {
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, casePrep) : casePrep);
          ptWords.push(detPt);
          pushRule(
            'CLO-R03',
            'Nominal Oblique Case Resolution',
            next1.raw,
            `${casePrep} ${detPt} ${nounPt}`,
            `Case suffix ${caseLabel(noun.caseType)} rendered as PT-BR preposition "${casePrep}".`,
          );
        } else {
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, detPt) : detPt);
        }
        ptWords.push(nounPt);

        pushRule(
          'CLO-R07',
          'Determiner Gender-Number Agreement',
          `${item.raw} ${next1.raw}`,
          `${detPt} ${nounPt}`,
          `Determiner "${p.entry.lc}" inflected to "${detPt}" matching "${nounPt}" (${noun.entry.gender === 'f' ? 'feminine' : 'masculine'} ${noun.number === 'pl' ? 'plural' : 'singular'}).`,
        );

        if (noun.number === 'pl') {
          pushRule(
            'CLO-R02',
            'Nominal Plural Inflection',
            next1.raw,
            nounPt,
            `Plural suffix applied to root "${noun.entry.lc}" → "${nounPt}".`,
          );
        }

        glosses.push(
          {
            source: item.raw,
            normalizedRoot: p.entry.lc,
            pos: 'determiner',
            morphology: `DET.${noun.entry.gender.toUpperCase()}.${noun.number.toUpperCase()}`,
            target: detPt,
            ipa: transcribeWordToIPA(item.raw),
          },
          {
            source: next1.raw,
            normalizedRoot: noun.entry.lc,
            pos: 'noun',
            morphology: `N.${noun.number.toUpperCase()}.${caseLabel(noun.caseType)}`,
            target: casePrep ? `${casePrep} ${detPt} ${nounPt}` : nounPt,
            ipa: transcribeWordToIPA(next1.raw),
          },
        );

        i += 1;
        continue;
      }

      // Standalone determiner fallback
      const fallbackDet = item.wasCapitalized
        ? applyCapitalization(item.raw, p.entry.ptMsg)
        : p.entry.ptMsg;
      ptWords.push(fallbackDet);
      glosses.push({
        source: item.raw,
        normalizedRoot: p.entry.lc,
        pos: 'determiner',
        morphology: 'DET.DEFAULT',
        target: p.entry.ptMsg,
        ipa: transcribeWordToIPA(item.raw),
      });
      continue;
    }

    // Pattern: Adj + Noun (without preceding determiner)
    if (p.kind === 'adjective') {
      const next1 = workingItems[i + 1];
      if (next1?.parsed.kind === 'noun') {
        const noun = next1.parsed;
        const nounPt = noun.number === 'pl' ? noun.entry.ptPl : noun.entry.ptSg;
        const adjPt = selectAdjectivePt(p.entry, noun.entry.gender, noun.number);
        const casePrep = casePrepositionPt(noun.caseType);

        if (casePrep) {
          const defArt = selectDeterminerPt(DETERMINERS[0], noun.entry.gender, noun.number);
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, casePrep) : casePrep);
          ptWords.push(defArt);
          ptWords.push(nounPt);
          ptWords.push(adjPt);
          pushRule(
            'CLO-R03',
            'Nominal Oblique Case Resolution',
            next1.raw,
            `${casePrep} ${defArt} ${nounPt}`,
            `Oblique case ${caseLabel(noun.caseType)} expanded with definite article in PT-BR.`,
          );
        } else {
          ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, nounPt) : nounPt);
          ptWords.push(adjPt);
        }

        pushRule(
          'CLO-R08',
          'Attributive Adjective Reordering & Agreement',
          `${item.raw} ${next1.raw}`,
          `${nounPt} ${adjPt}`,
          `Pre-nominal LC adjective "${p.entry.lc}" shifted after "${nounPt}" and inflected to "${adjPt}".`,
        );

        if (noun.number === 'pl') {
          pushRule(
            'CLO-R02',
            'Nominal Plural Inflection',
            next1.raw,
            nounPt,
            `Plural suffix applied to root "${noun.entry.lc}" → "${nounPt}".`,
          );
        }

        glosses.push(
          {
            source: item.raw,
            normalizedRoot: p.entry.lc,
            pos: 'adjective',
            morphology: `ADJ.${noun.entry.gender.toUpperCase()}.${noun.number.toUpperCase()}`,
            target: adjPt,
            ipa: transcribeWordToIPA(item.raw),
          },
          {
            source: next1.raw,
            normalizedRoot: noun.entry.lc,
            pos: 'noun',
            morphology: `N.${noun.number.toUpperCase()}.${caseLabel(noun.caseType)}`,
            target: nounPt,
            ipa: transcribeWordToIPA(next1.raw),
          },
        );
        i += 1;
        continue;
      }

      // Predicative adjective (check previous noun for gender/number agreement if present)
      let predGender: Gender = 'm';
      let predNumber: NumberForm = 'sg';
      for (let back = i - 1; back >= 0; back--) {
        const prevP = workingItems[back].parsed;
        if (prevP.kind === 'noun') {
          predGender = prevP.entry.gender;
          predNumber = prevP.number;
          break;
        }
        if (prevP.kind === 'function' && prevP.entry.pos === 'pronoun') {
          if (prevP.entry.lc === 'êla') {
            predGender = 'f';
            predNumber = 'sg';
          } else if (prevP.entry.lc === 'êlan') {
            predGender = 'f';
            predNumber = 'pl';
          } else if (prevP.entry.lc === 'êlun' || prevP.entry.lc === 'nôm') {
            predGender = 'm';
            predNumber = 'pl';
          }
          break;
        }
      }
      const adjPt = selectAdjectivePt(p.entry, predGender, predNumber);
      ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, adjPt) : adjPt);
      glosses.push({
        source: item.raw,
        normalizedRoot: p.entry.lc,
        pos: 'adjective',
        morphology: `ADJ.PRED.${predGender.toUpperCase()}.${predNumber.toUpperCase()}`,
        target: adjPt,
        ipa: transcribeWordToIPA(item.raw),
      });
      continue;
    }

    // Bare Noun (possibly oblique case or plural)
    if (p.kind === 'noun') {
      const nounPt = p.number === 'pl' ? p.entry.ptPl : p.entry.ptSg;
      const casePrep = casePrepositionPt(p.caseType);
      if (p.number === 'pl') {
        pushRule(
          'CLO-R02',
          'Nominal Plural Inflection',
          item.raw,
          nounPt,
          `Plural suffix applied to "${p.entry.lc}" → "${nounPt}".`,
        );
      }

      if (casePrep) {
        const defArt = selectDeterminerPt(DETERMINERS[0], p.entry.gender, p.number);
        ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, casePrep) : casePrep);
        ptWords.push(defArt);
        ptWords.push(nounPt);
        pushRule(
          'CLO-R03',
          'Nominal Oblique Case Resolution',
          item.raw,
          `${casePrep} ${defArt} ${nounPt}`,
          `Case suffix ${caseLabel(p.caseType)} resolved to "${casePrep} ${defArt} ${nounPt}".`,
        );
      } else {
        ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, nounPt) : nounPt);
      }

      glosses.push({
        source: item.raw,
        normalizedRoot: p.entry.lc,
        pos: 'noun',
        morphology: `N.${p.number.toUpperCase()}.${caseLabel(p.caseType)}`,
        target: casePrep ? `${casePrep} ${selectDeterminerPt(DETERMINERS[0], p.entry.gender, p.number)} ${nounPt}` : nounPt,
        ipa: transcribeWordToIPA(item.raw),
      });
      continue;
    }

    // Verb
    if (p.kind === 'verb') {
      const verbPt = conjugateVerbPt(p.entry, p.tense, p.person);
      if (p.negated) {
        ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, 'não') : 'não');
        ptWords.push(verbPt);
        pushRule(
          'CLO-R05',
          'Verbal Negation Prefix',
          item.raw,
          `não ${verbPt}`,
          `Negation prefix "ne-" expanded to pre-verbal PT-BR "não".`,
        );
      } else {
        ptWords.push(item.wasCapitalized ? applyCapitalization(item.raw, verbPt) : verbPt);
      }

      if (p.tense !== 'pres') {
        pushRule(
          'CLO-R04',
          'Verbal Tense-Aspect Prefixation',
          item.raw,
          verbPt,
          `Agglutinative tense prefix ${tenseLabel(p.tense)} conjugated stem "${p.entry.stem}-" → "${verbPt}".`,
        );
      }
      pushRule(
        'CLO-R06',
        'Verbal Person-Number Conjugation',
        item.raw,
        verbPt,
        `Verb "${p.entry.lcInf}" (${p.entry.pt.inf}) inflected for ${p.person.toUpperCase()} → "${verbPt}".`,
      );

      glosses.push({
        source: item.raw,
        normalizedRoot: p.entry.lcInf,
        pos: 'verb',
        morphology: `${p.negated ? 'NEG+' : ''}${tenseLabel(p.tense)}.${p.person.toUpperCase()}`,
        target: p.negated ? `não ${verbPt}` : verbPt,
        ipa: transcribeWordToIPA(item.raw),
      });
      continue;
    }

    // Function word
    if (p.kind === 'function') {
      const rendered = item.wasCapitalized
        ? applyCapitalization(item.raw, p.entry.pt)
        : p.entry.pt;
      ptWords.push(rendered);
      glosses.push({
        source: item.raw,
        normalizedRoot: p.entry.lc,
        pos: p.entry.pos,
        morphology: p.entry.pos.toUpperCase(),
        target: p.entry.pt,
        ipa: transcribeWordToIPA(item.raw),
      });
      continue;
    }

    // Unknown / Uncodified word
    uncodified.push(item.raw);
    ptWords.push(`[${item.raw}]`);
    pushRule(
      'CLO-R11',
      'Uncodified Lexical Flag',
      item.raw,
      `[${item.raw}]`,
      `Token "${item.raw}" is outside Normative Lexicon CLO-STD-04 and preserved verbatim.`,
    );
    glosses.push({
      source: item.raw,
      normalizedRoot: '—',
      pos: 'unknown',
      morphology: 'UNCODIFIED',
      target: `[${item.raw}]`,
      ipa: transcribeWordToIPA(item.raw),
      isUncodified: true,
    });
  }

  const contracted = contractPtPrepositions(ptWords, rules, seenRules);
  return contracted.join(' ');
}

function translateLCToPT(sourceText: string): TranslationResult {
  const glosses: TokenGloss[] = [];
  const rulesApplied: RuleApplication[] = [];
  const seenRules = new Set<string>();
  const uncodifiedTokens: string[] = [];

  if (!sourceText.trim()) {
    return {
      direction: 'lc-to-pt',
      sourceText,
      translatedText: '',
      lcText: '',
      ipaTranscription: '',
      glosses: [],
      rulesApplied: [],
      uncodifiedTokens: [],
      tokenCount: 0,
      coveragePercent: 100,
    };
  }

  const lines = sourceText.split('\n');
  const translatedLines = lines.map((line) => {
    if (!line.trim()) return '';
    // Split line into clauses separated by punctuation while keeping punctuation intact
    const segments = line.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ\s]+|\s+/g) ?? [];
    let output = '';
    let currentClause: ClauseItem[] = [];

    const flushClause = () => {
      if (currentClause.length === 0) return;
      output += translateLCClause(
        currentClause,
        glosses,
        rulesApplied,
        seenRules,
        uncodifiedTokens,
      );
      currentClause = [];
    };

    for (const seg of segments) {
      if (/^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(seg)) {
        const wasCapitalized =
          seg[0] === seg[0].toUpperCase() && seg[0] !== seg[0].toLowerCase();
        currentClause.push({
          raw: seg,
          parsed: analyzeLCToken(seg),
          wasCapitalized,
        });
      } else if (/^\s+$/.test(seg)) {
        // Space inside a clause is handled by clause joiner; space after punctuation is kept
        if (currentClause.length === 0 && output.length > 0 && !output.endsWith(' ')) {
          output += ' ';
        }
      } else {
        // Punctuation flushes current clause
        flushClause();
        output += seg;
      }
    }
    flushClause();
    return output.trim();
  });

  const tokenCount = glosses.length;
  const knownCount = tokenCount - uncodifiedTokens.length;
  const coveragePercent = tokenCount === 0 ? 100 : Math.round((knownCount / tokenCount) * 100);

  return {
    direction: 'lc-to-pt',
    sourceText,
    translatedText: translatedLines.join('\n'),
    lcText: sourceText,
    ipaTranscription: transcribeToIPA(sourceText),
    glosses,
    rulesApplied,
    uncodifiedTokens,
    tokenCount,
    coveragePercent,
  };
}

// =============================================================================
// INVERSE DETERMINISTIC PIPELINE: PT-BR -> LC
// =============================================================================

const ptNounLookup = new Map<string, { entry: NounEntry; number: NumberForm }>();
for (const n of NOUNS) {
  ptNounLookup.set(n.ptSg.toLowerCase(), { entry: n, number: 'sg' });
  ptNounLookup.set(n.ptPl.toLowerCase(), { entry: n, number: 'pl' });
}

const ptVerbLookup = new Map<
  string,
  { entry: VerbEntry; tense: VerbTense; person: VerbPerson }
>();
for (const v of VERBS) {
  ptVerbLookup.set(v.pt.inf.toLowerCase(), { entry: v, tense: 'pres', person: 'inf' });
  const tenses: VerbTense[] = ['pres', 'pret', 'impf', 'fut'];
  const persons: Array<'1sg' | '2sg' | '3sg' | '1pl' | '3pl'> = [
    '1sg',
    '2sg',
    '3sg',
    '1pl',
    '3pl',
  ];
  for (const t of tenses) {
    for (const p of persons) {
      const form = v.pt[t][p].toLowerCase();
      if (!ptVerbLookup.has(form)) {
        ptVerbLookup.set(form, { entry: v, tense: t, person: p });
      }
    }
  }
}

const ptAdjLookup = new Map<string, AdjectiveEntry>();
for (const a of ADJECTIVES) {
  ptAdjLookup.set(a.ptMsg.toLowerCase(), a);
  ptAdjLookup.set(a.ptFsg.toLowerCase(), a);
  ptAdjLookup.set(a.ptMpl.toLowerCase(), a);
  ptAdjLookup.set(a.ptFpl.toLowerCase(), a);
}

const ptDetLookup = new Map<string, DeterminerEntry>();
for (const d of DETERMINERS) {
  ptDetLookup.set(d.ptMsg.toLowerCase(), d);
  ptDetLookup.set(d.ptFsg.toLowerCase(), d);
  ptDetLookup.set(d.ptMpl.toLowerCase(), d);
  ptDetLookup.set(d.ptFpl.toLowerCase(), d);
}

const ptFuncLookup = new Map<string, FunctionWordEntry>();
for (const f of FUNCTION_WORDS) {
  ptFuncLookup.set(f.pt.toLowerCase(), f);
}

function inflectLCNoun(entry: NounEntry, number: NumberForm, caseType: CaseType): string {
  let surface = entry.lc;
  if (number === 'pl') {
    const endsWithVowel = /[aeiouáéíóúâêîôûãõ]$/i.test(surface);
    surface += endsWithVowel ? 'n' : 'en';
  }
  if (caseType === 'gen') surface += 'is';
  else if (caseType === 'loc') surface += 'or';
  else if (caseType === 'all') surface += 'al';
  else if (caseType === 'ins') surface += 'um';
  return surface;
}

function inflectLCVerb(
  entry: VerbEntry,
  tense: VerbTense,
  person: VerbPerson,
  negated: boolean,
): string {
  const negPrefix = negated ? 'ne' : '';
  const tensePrefix =
    tense === 'pret' ? 'va' : tense === 'impf' ? 'se' : tense === 'fut' ? 'ka' : '';
  const personSuffix =
    person === 'inf'
      ? 'en'
      : person === '1sg'
        ? 'i'
        : person === '2sg'
          ? 'es'
          : person === '3sg'
            ? 'a'
            : person === '1pl'
              ? 'om'
              : person === '3pl'
                ? 'un'
                : 'o';
  return `${negPrefix}${tensePrefix}${entry.stem}${personSuffix}`;
}

function expandPtContractions(rawWords: string[]): string[] {
  const expansions: Record<string, [string, string]> = {
    do: ['de', 'o'],
    da: ['de', 'a'],
    dos: ['de', 'os'],
    das: ['de', 'as'],
    no: ['em', 'o'],
    na: ['em', 'a'],
    nos: ['em', 'os'],
    nas: ['em', 'as'],
    pelo: ['por', 'o'],
    pela: ['por', 'a'],
    pelos: ['por', 'os'],
    pelas: ['por', 'as'],
    deste: ['de', 'este'],
    desta: ['de', 'esta'],
    neste: ['em', 'este'],
    nesta: ['em', 'esta'],
  };
  const out: string[] = [];
  for (const w of rawWords) {
    const exp = expansions[w.toLowerCase()];
    if (exp) {
      out.push(applyCapitalization(w, exp[0]), exp[1]);
    } else {
      out.push(w);
    }
  }
  return out;
}

function translatePTToLC(sourceText: string): TranslationResult {
  const glosses: TokenGloss[] = [];
  const rulesApplied: RuleApplication[] = [];
  const seenRules = new Set<string>();
  const uncodifiedTokens: string[] = [];

  if (!sourceText.trim()) {
    return {
      direction: 'pt-to-lc',
      sourceText,
      translatedText: '',
      lcText: '',
      ipaTranscription: '',
      glosses: [],
      rulesApplied: [],
      uncodifiedTokens: [],
      tokenCount: 0,
      coveragePercent: 100,
    };
  }

  const pushRule = (
    ruleId: string,
    ruleName: string,
    sourceSegment: string,
    outputSegment: string,
    explanation: string,
  ) => {
    const key = `${ruleId}:${sourceSegment}->${outputSegment}`;
    if (!seenRules.has(key)) {
      seenRules.add(key);
      rulesApplied.push({ ruleId, ruleName, sourceSegment, outputSegment, explanation });
    }
  };

  const lines = sourceText.split('\n');
  const translatedLines = lines.map((line) => {
    if (!line.trim()) return '';
    const segments = line.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ\s]+|\s+/g) ?? [];
    let output = '';
    let clauseWords: string[] = [];

    const flush = () => {
      if (clauseWords.length === 0) return;
      const expanded = expandPtContractions(clauseWords);
      const lcOut: string[] = [];

      for (let i = 0; i < expanded.length; i++) {
        const w = expanded[i];
        const lower = w.toLowerCase();
        const wasCap = w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase();

        // Check oblique preposition + optional article + noun (+ optional adj)
        const prepToCase: Record<string, CaseType> = {
          de: 'gen',
          em: 'loc',
          para: 'all',
          com: 'ins',
        };
        if (prepToCase[lower] && expanded[i + 1]) {
          const cType = prepToCase[lower];
          const nextW = expanded[i + 1];
          const next2W = expanded[i + 2];
          const nextDet = ptDetLookup.get(nextW.toLowerCase());
          const directNoun = ptNounLookup.get(nextW.toLowerCase());
          const detNoun = nextDet && next2W ? ptNounLookup.get(next2W.toLowerCase()) : undefined;

          if (detNoun) {
            const nounLC = inflectLCNoun(detNoun.entry, detNoun.number, cType);
            const maybeAdj = expanded[i + 3] ? ptAdjLookup.get(expanded[i + 3].toLowerCase()) : undefined;
            if (maybeAdj) {
              lcOut.push(wasCap ? applyCapitalization(w, maybeAdj.lc) : maybeAdj.lc);
              lcOut.push(nounLC);
              pushRule(
                'CLO-R08',
                'Pre-Nominal LC Adjective Placement',
                `${next2W} ${expanded[i + 3]}`,
                `${maybeAdj.lc} ${nounLC}`,
                'Post-nominal PT-BR adjective moved pre-nominally per Lyric-Carnenian syntax.',
              );
              glosses.push({
                source: `${w} ${nextW} ${next2W} ${expanded[i + 3]}`,
                normalizedRoot: detNoun.entry.lc,
                pos: 'noun',
                morphology: `ADJ+N.${detNoun.number.toUpperCase()}.${caseLabel(cType)}`,
                target: `${maybeAdj.lc} ${nounLC}`,
                ipa: transcribeWordToIPA(nounLC),
              });
              i += 3;
            } else {
              lcOut.push(wasCap ? applyCapitalization(w, nounLC) : nounLC);
              pushRule(
                'CLO-R03',
                'Synthetic Oblique Case Synthesis',
                `${w} ${nextW} ${next2W}`,
                nounLC,
                `PT-BR preposition phrase synthesized into LC ${caseLabel(cType)} suffix.`,
              );
              glosses.push({
                source: `${w} ${nextW} ${next2W}`,
                normalizedRoot: detNoun.entry.lc,
                pos: 'noun',
                morphology: `N.${detNoun.number.toUpperCase()}.${caseLabel(cType)}`,
                target: nounLC,
                ipa: transcribeWordToIPA(nounLC),
              });
              i += 2;
            }
            continue;
          } else if (directNoun) {
            const nounLC = inflectLCNoun(directNoun.entry, directNoun.number, cType);
            lcOut.push(wasCap ? applyCapitalization(w, nounLC) : nounLC);
            pushRule(
              'CLO-R03',
              'Synthetic Oblique Case Synthesis',
              `${w} ${nextW}`,
              nounLC,
              `PT-BR preposition phrase synthesized into LC ${caseLabel(cType)} suffix.`,
            );
            glosses.push({
              source: `${w} ${nextW}`,
              normalizedRoot: directNoun.entry.lc,
              pos: 'noun',
              morphology: `N.${directNoun.number.toUpperCase()}.${caseLabel(cType)}`,
              target: nounLC,
              ipa: transcribeWordToIPA(nounLC),
            });
            i += 1;
            continue;
          }
        }

        // Check negation "não" + verb
        if (lower === 'não' && expanded[i + 1]) {
          const nextVerb = ptVerbLookup.get(expanded[i + 1].toLowerCase());
          if (nextVerb) {
            const lcVerb = inflectLCVerb(nextVerb.entry, nextVerb.tense, nextVerb.person, true);
            lcOut.push(wasCap ? applyCapitalization(w, lcVerb) : lcVerb);
            pushRule(
              'CLO-R05',
              'Verbal Negation Synthesis',
              `${w} ${expanded[i + 1]}`,
              lcVerb,
              `PT-BR negation fused with prefix "ne-" onto stem "${nextVerb.entry.stem}-".`,
            );
            glosses.push({
              source: `${w} ${expanded[i + 1]}`,
              normalizedRoot: nextVerb.entry.lcInf,
              pos: 'verb',
              morphology: `NEG+${tenseLabel(nextVerb.tense)}.${nextVerb.person.toUpperCase()}`,
              target: lcVerb,
              ipa: transcribeWordToIPA(lcVerb),
            });
            i += 1;
            continue;
          }
        }

        // Determiner
        const detHit = ptDetLookup.get(lower);
        if (detHit) {
          const rendered = wasCap ? applyCapitalization(w, detHit.lc) : detHit.lc;
          lcOut.push(rendered);
          glosses.push({
            source: w,
            normalizedRoot: detHit.lc,
            pos: 'determiner',
            morphology: 'DET',
            target: detHit.lc,
            ipa: transcribeWordToIPA(detHit.lc),
          });
          continue;
        }

        // If preceded by a subject pronoun, prefer verb lookup over ambiguous noun (e.g. "Eu canto")
        const prevWordLower = i > 0 ? expanded[i - 1].toLowerCase() : '';
        const afterSubjectPronoun = ['eu', 'tu', 'ele', 'ela', 'nós', 'eles', 'elas'].includes(
          prevWordLower,
        );
        if (afterSubjectPronoun) {
          const verbHitAfterPron = ptVerbLookup.get(lower);
          if (verbHitAfterPron) {
            const lcVerb = inflectLCVerb(
              verbHitAfterPron.entry,
              verbHitAfterPron.tense,
              verbHitAfterPron.person,
              false,
            );
            lcOut.push(wasCap ? applyCapitalization(w, lcVerb) : lcVerb);
            pushRule(
              'CLO-R06',
              'Verbal Agglutinative Synthesis',
              w,
              lcVerb,
              `PT-BR verb "${w}" after subject pronoun synthesized into LC "${lcVerb}".`,
            );
            glosses.push({
              source: w,
              normalizedRoot: verbHitAfterPron.entry.lcInf,
              pos: 'verb',
              morphology: `${tenseLabel(verbHitAfterPron.tense)}.${verbHitAfterPron.person.toUpperCase()}`,
              target: lcVerb,
              ipa: transcribeWordToIPA(lcVerb),
            });
            continue;
          }
        }

        // Noun + post-nominal Adjective -> LC Adj + Noun
        const nounHit = ptNounLookup.get(lower);
        if (nounHit) {
          const nounLC = inflectLCNoun(nounHit.entry, nounHit.number, 'nom');
          const nextAdj = expanded[i + 1] ? ptAdjLookup.get(expanded[i + 1].toLowerCase()) : undefined;
          if (nextAdj) {
            lcOut.push(wasCap ? applyCapitalization(w, nextAdj.lc) : nextAdj.lc);
            lcOut.push(nounLC);
            pushRule(
              'CLO-R08',
              'Pre-Nominal LC Adjective Placement',
              `${w} ${expanded[i + 1]}`,
              `${nextAdj.lc} ${nounLC}`,
              `Post-nominal PT-BR adjective "${expanded[i + 1]}" placed pre-nominally before "${nounLC}".`,
            );
            glosses.push(
              {
                source: expanded[i + 1],
                normalizedRoot: nextAdj.lc,
                pos: 'adjective',
                morphology: 'ADJ',
                target: nextAdj.lc,
                ipa: transcribeWordToIPA(nextAdj.lc),
              },
              {
                source: w,
                normalizedRoot: nounHit.entry.lc,
                pos: 'noun',
                morphology: `N.${nounHit.number.toUpperCase()}.NOM`,
                target: nounLC,
                ipa: transcribeWordToIPA(nounLC),
              },
            );
            i += 1;
            continue;
          }

          lcOut.push(wasCap ? applyCapitalization(w, nounLC) : nounLC);
          glosses.push({
            source: w,
            normalizedRoot: nounHit.entry.lc,
            pos: 'noun',
            morphology: `N.${nounHit.number.toUpperCase()}.NOM`,
            target: nounLC,
            ipa: transcribeWordToIPA(nounLC),
          });
          continue;
        }

        // Verb
        const verbHit = ptVerbLookup.get(lower);
        if (verbHit) {
          const lcVerb = inflectLCVerb(verbHit.entry, verbHit.tense, verbHit.person, false);
          lcOut.push(wasCap ? applyCapitalization(w, lcVerb) : lcVerb);
          pushRule(
            'CLO-R06',
            'Verbal Agglutinative Synthesis',
            w,
            lcVerb,
            `PT-BR verb "${w}" synthesized into LC "${lcVerb}".`,
          );
          glosses.push({
            source: w,
            normalizedRoot: verbHit.entry.lcInf,
            pos: 'verb',
            morphology: `${tenseLabel(verbHit.tense)}.${verbHit.person.toUpperCase()}`,
            target: lcVerb,
            ipa: transcribeWordToIPA(lcVerb),
          });
          continue;
        }

        // Adjective standalone
        const adjHit = ptAdjLookup.get(lower);
        if (adjHit) {
          lcOut.push(wasCap ? applyCapitalization(w, adjHit.lc) : adjHit.lc);
          glosses.push({
            source: w,
            normalizedRoot: adjHit.lc,
            pos: 'adjective',
            morphology: 'ADJ',
            target: adjHit.lc,
            ipa: transcribeWordToIPA(adjHit.lc),
          });
          continue;
        }

        // Function word
        const funcHit = ptFuncLookup.get(lower);
        if (funcHit) {
          lcOut.push(wasCap ? applyCapitalization(w, funcHit.lc) : funcHit.lc);
          glosses.push({
            source: w,
            normalizedRoot: funcHit.lc,
            pos: funcHit.pos,
            morphology: funcHit.pos.toUpperCase(),
            target: funcHit.lc,
            ipa: transcribeWordToIPA(funcHit.lc),
          });
          continue;
        }

        // Uncodified
        uncodifiedTokens.push(w);
        lcOut.push(`[${w}]`);
        pushRule(
          'CLO-R11',
          'Uncodified Lexical Flag',
          w,
          `[${w}]`,
          `Portuguese token "${w}" has no codified Lyric-Carnenian equivalent in CLO-STD-04.`,
        );
        glosses.push({
          source: w,
          normalizedRoot: '—',
          pos: 'unknown',
          morphology: 'UNCODIFIED',
          target: `[${w}]`,
          ipa: transcribeWordToIPA(w),
          isUncodified: true,
        });
      }

      output += lcOut.join(' ');
      clauseWords = [];
    };

    for (const seg of segments) {
      if (/^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(seg)) {
        clauseWords.push(seg);
      } else if (/^\s+$/.test(seg)) {
        if (clauseWords.length === 0 && output.length > 0 && !output.endsWith(' ')) {
          output += ' ';
        }
      } else {
        flush();
        output += seg;
      }
    }
    flush();
    return output.trim();
  });

  const lcOutput = translatedLines.join('\n');
  const tokenCount = glosses.length;
  const knownCount = tokenCount - uncodifiedTokens.length;
  const coveragePercent = tokenCount === 0 ? 100 : Math.round((knownCount / tokenCount) * 100);

  return {
    direction: 'pt-to-lc',
    sourceText,
    translatedText: lcOutput,
    lcText: lcOutput,
    ipaTranscription: transcribeToIPA(lcOutput.replace(/\[|\]/g, '')),
    glosses,
    rulesApplied,
    uncodifiedTokens,
    tokenCount,
    coveragePercent,
  };
}

export function translateText(
  text: string,
  direction: TranslationDirection = 'lc-to-pt',
): TranslationResult {
  if (direction === 'pt-to-lc') {
    return translatePTToLC(text);
  }
  return translateLCToPT(text);
}

export function getFullLexicon(): LexiconItem[] {
  const items: LexiconItem[] = [];

  for (const n of NOUNS) {
    items.push({
      id: `n-${n.lc}`,
      lc: n.lc,
      pt: `${n.ptSg} (pl. ${n.ptPl})`,
      pos: 'noun',
      ipa: `/${transcribeWordToIPA(n.lc)}/`,
      grammarNote: `Noun (${n.gender === 'f' ? 'fem.' : 'masc.'} in PT-BR)${n.notes ? ` — ${n.notes}` : ''}`,
      domain: n.domain,
    });
  }

  for (const v of VERBS) {
    items.push({
      id: `v-${v.lcInf}`,
      lc: v.lcInf,
      pt: v.pt.inf,
      pos: 'verb',
      ipa: `/${transcribeWordToIPA(v.lcInf)}/`,
      grammarNote: `Verb stem ${v.stem}- (${v.transitive ? 'transitive' : 'intransitive'})`,
      domain: v.domain,
    });
  }

  for (const a of ADJECTIVES) {
    items.push({
      id: `a-${a.lc}`,
      lc: a.lc,
      pt: a.ptMsg === a.ptFsg ? a.ptMsg : `${a.ptMsg} / ${a.ptFsg}`,
      pos: 'adjective',
      ipa: `/${transcribeWordToIPA(a.lc)}/`,
      grammarNote: 'Pre-nominal invariant LC adjective',
      domain: a.domain,
    });
  }

  for (const d of DETERMINERS) {
    items.push({
      id: `d-${d.lc}`,
      lc: d.lc,
      pt: `${d.ptMsg} / ${d.ptFsg}`,
      pos: 'determiner',
      ipa: `/${transcribeWordToIPA(d.lc)}/`,
      grammarNote: `Determiner (${d.kind}) agreeing with head noun`,
      domain: 'Grammar & Particles',
    });
  }

  for (const f of FUNCTION_WORDS) {
    items.push({
      id: `f-${f.lc}`,
      lc: f.lc,
      pt: f.pt,
      pos: f.pos,
      ipa: `/${transcribeWordToIPA(f.lc)}/`,
      grammarNote: f.notes ?? f.pos,
      domain: 'Grammar & Particles',
    });
  }

  return items.sort((a, b) => a.lc.localeCompare(b.lc));
}
