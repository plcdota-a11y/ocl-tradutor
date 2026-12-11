import type { ArchivalTextEntry } from './types';

export interface SamplePreset {
  id: string;
  label: string;
  register: string;
  lcText: string;
}

export const TRANSLATOR_SAMPLES: SamplePreset[] = [
  {
    id: 'hymn-starlight',
    label: 'Canticle of the High Star',
    register: 'Lyric Verse',
    lcText: 'Ên el âlta sôlva mîri nôvaor.\nEl sûave lîra kâra el kárnen marêis.',
  },
  {
    id: 'civic-charter',
    label: 'Charter Opening Clause',
    register: 'Civic Decree',
    lcText: 'El kônsel prêsa el ântiga lîngva ê thêna el kôdex ârkivor.\nNôs pâlvan pêrmun fîrmam têmpuor.',
  },
  {
    id: 'epistolary-greeting',
    label: 'Epistolary Salutation',
    register: 'Formal Letter',
    lcText: 'Sâlve, fîel âmigu! Ên mêmi nôs kâlma sîda ê kakâri un nôvêl hîmnu âlvaor.',
  },
  {
    id: 'negation-proverb',
    label: 'Maxim on Memory',
    register: 'Proverb',
    lcText: 'El pûra vêrda nevâna sômbral; êla brîlha sêmpre kôraor.',
  },
];

export const ARCHIVAL_CORPUS: ArchivalTextEntry[] = [
  {
    accessionId: 'CLO-ARC-001',
    title: 'Hymn of the Still Tide',
    subtitle: 'Canticle preserved from the Coastal Codex',
    category: 'Lyric Poetry',
    period: 'c. 1842 · Folio IV',
    sourceFolio: 'Codex Maritimus, Fol. 14r',
    lcText:
      'El sêrena marê kâra nôvaor.\nÊn el dôura sôlva mîri sêluor,\nê el sûave brîsa trâza pâz kôral.',
    editorialNote:
      'Canonical specimen illustrating pre-nominal attributive adjectives (sêrena marê, dôura sôlva), locative suffixes (-or), and poetic SOV verb placement in the second hemistich.',
    translatorCredit: 'Commission on Comparative Lusophone Translation, Rev. 2024',
  },
  {
    accessionId: 'CLO-ARC-002',
    title: 'Decree of the Archival Seal',
    subtitle: 'Founding Ordinance of the Normative Repository',
    category: 'Civic Decrees',
    period: '1928 · Founding Act',
    sourceFolio: 'Acta Fundationis CLO, Art. I–II',
    lcText:
      'El nôbel kônsel dêkla tê jûsta lêi:\nNôm prêsom el lîrîk lîngva ê vênrom kâda ântiga kôdex.\nEl sîgil thêna el vêrda pêr tôda ânun.',
    editorialNote:
      'Primary legal register establishing deterministic orthography for official Lusophone translations and preserving the distinction between kôdex (codex) and ârkiv (archive).',
    translatorCredit: 'Dr. Helena Vasconcelos, Senior Philologist',
  },
  {
    accessionId: 'CLO-ARC-003',
    title: 'Elegy of the Distant Valley',
    subtitle: 'Pastoral verse in imperfect and preterite aspects',
    category: 'Lyric Poetry',
    period: '1896 · Northern Anthology',
    sourceFolio: 'Anthologia Borealis, Fol. 62v',
    lcText:
      'Sûave nêvoa seflûa vâleor.\nMî kôra vamêma el klâra dîva,\nmâs el êtêrna vêla nekapârta tûa âlmaor.',
    editorialNote:
      'Demonstrates the tripartite agglutinative verbal prefix stack: imperfect se- (seflûa), preterite va- (vamêma), and negated future neka- (nekapârta).',
    translatorCredit: 'Prof. Mateus Alencar, Chair of Morphology',
  },
  {
    accessionId: 'CLO-ARC-004',
    title: 'Letter to the Keepers of the Tower',
    subtitle: 'Official correspondence between coastal chapters',
    category: 'Epistolary & Ceremonial',
    period: '1954 · Diplomatic Registry',
    sourceFolio: 'Epistulae Normativae, Vol. III, p. 19',
    lcText:
      'Sâlve, nôbel guârdan tôrreis!\nNôm vaskrîvom tê kârta kôm grâsa ê hônra.\nKândo el âlva nâska, nôm kanâvom ôrlal.',
    editorialNote:
      'Notable for the pluralized noun guârdan followed by the genitive tôrreis ("da torre"), resolving into Portuguese preposition-article contraction under rule CLO-R09.',
    translatorCredit: 'Secretariat for Lusophone Documentation',
  },
  {
    accessionId: 'CLO-ARC-005',
    title: 'Ordinance on Common Orthography',
    subtitle: 'Third Revision of the Lyric-Carnenian Standard',
    category: 'Civic Decrees',
    period: '1964 · Revised 2026',
    sourceFolio: 'Norma CLO-STD-04, Sec. 3',
    lcText:
      'Kâda pâlva hâva un klâra rêgra ê un fîel sônu.\nEl mêstre skrîva el têxtu fîrmam,\nê el pôvu lêra el nôrma klâram.',
    editorialNote:
      'Mandates strict one-to-one grapheme-to-phoneme mapping so that every codified word yields a single unambiguous IPA transcription and Lusophone rendering.',
    translatorCredit: 'Commission on Orthography & Phonology',
  },
  {
    accessionId: 'CLO-ARC-006',
    title: 'Three Maxims of the Stone Bridge',
    subtitle: 'Traditional aphorisms inscribed along the river crossing',
    category: 'Proverbs & Maxims',
    period: '1790 · Oral Tradition',
    sourceFolio: 'Proverbia Fluminis, Plate IX',
    lcText:
      'El âgua flûa sôb el pêdra, mâs el mêmor pêrma.\nUn sûave pâlva sîla el prôfun sâuda.\nKêm âma el vêrda nevîva sômbraor.',
    editorialNote:
      'Concise gnomic syntax frequently used in CLO introductory instruction to teach locative contractions (sômbraor → na sombra) and verbal negation (nevîva → não vive).',
    translatorCredit: 'Archive of Oral Lyric Heritage',
  },
  {
    accessionId: 'CLO-ARC-007',
    title: 'Invocation of the Evening Choir',
    subtitle: 'Ceremonial opening of the Biennial Linguistic Assembly',
    category: 'Epistolary & Ceremonial',
    period: '1988 · Ceremonial Protocol',
    sourceFolio: 'Protocolum Conventus, Fol. 3r',
    lcText:
      'Ô êtêrna lîngva, vêglo nôs kôran!\nNôm ûnom nôs lîran un kômum hîmnuor\nê gîrom el vîajan vêlal.',
    editorialNote:
      'Preserves the archaic imperative mood (-o in vêglo) and instrumental/allative phrasing characteristic of biennial opening convocations.',
    translatorCredit: 'Commission on Ceremonial Registers',
  },
  {
    accessionId: 'CLO-ARC-008',
    title: 'Nocturne of the Silver Island',
    subtitle: 'Late romantic lyric composed in bilingual manuscript',
    category: 'Lyric Poetry',
    period: '1912 · Recife-Carnen Edition',
    sourceFolio: 'Codex Australis, Fol. 88r',
    lcText:
      'Prâta lûna lûma el lônge îlha.\nEl vîajan êska el êku marêis\nê drêna sîlenzam âlêm el nêvoa.',
    editorialNote:
      'Composed during the first Lusophone-Carnenian literary exchange; note intentional editorial preservation of prâta lûna (lua prateada) and adverbial sîlenzam.',
    translatorCredit: 'Dr. Beatriz Montalvo, Literary Archivist',
  },
];

export interface GrammarRuleSummary {
  code: string;
  title: string;
  pattern: string;
  lcExample: string;
  ptExample: string;
  notes: string;
}

export const NOMINAL_CASES_TABLE: GrammarRuleSummary[] = [
  {
    code: 'CLO-R02',
    title: 'Plural Inflection',
    pattern: 'Root + -n (after vowel) / -en (after consonant)',
    lcExample: 'sôlvan · kôdexen',
    ptExample: 'estrelas · códices',
    notes: 'Triggers plural agreement across preceding determiners and adjectives.',
  },
  {
    code: 'CLO-R03a',
    title: 'Genitive Case',
    pattern: 'Noun + -is',
    lcExample: 'marêis · tôrreis',
    ptExample: 'do mar · da torre',
    notes: 'Marks possession or origin; contracts automatically with PT-BR articles (de + o → do).',
  },
  {
    code: 'CLO-R03b',
    title: 'Locative Case',
    pattern: 'Noun + -or',
    lcExample: 'nôvaor · ârkivor',
    ptExample: 'na noite · no arquivo',
    notes: 'Denotes spatial or temporal containment; contracts in PT-BR (em + a → na).',
  },
  {
    code: 'CLO-R03c',
    title: 'Allative Case',
    pattern: 'Noun + -al',
    lcExample: 'vêlal · kôral',
    ptExample: 'para a luz · para o coração',
    notes: 'Marks motion, orientation, or dedication toward a referent.',
  },
  {
    code: 'CLO-R03d',
    title: 'Instrumental Case',
    pattern: 'Noun + -um',
    lcExample: 'lîrum · vêntum',
    ptExample: 'com a voz · com o vento',
    notes: 'Indicates means, instrument, or poetic accompaniment.',
  },
];

export const VERBAL_MORPHOLOGY_TABLE: GrammarRuleSummary[] = [
  {
    code: 'CLO-R04a',
    title: 'Present (Unmarked)',
    pattern: 'Ø- + stem + person (-i, -es, -a, -om, -un)',
    lcExample: 'kâri · kâra · kârom',
    ptExample: 'canto · canta · cantamos',
    notes: 'Default aspect for general truths, statutory declarations, and lyric present.',
  },
  {
    code: 'CLO-R04b',
    title: 'Preterite Aspect',
    pattern: 'va- + stem + person',
    lcExample: 'vamêma · vaskrîvom',
    ptExample: 'recordou · escrevemos',
    notes: 'Completed past action mapped to Brazilian Portuguese pretérito perfeito.',
  },
  {
    code: 'CLO-R04c',
    title: 'Imperfect / Poetic Continuous',
    pattern: 'se- + stem + person',
    lcExample: 'seflûa · sekâra',
    ptExample: 'fluía · cantava',
    notes: 'Habitual or descriptive past mapped to pretérito imperfeito.',
  },
  {
    code: 'CLO-R04d',
    title: 'Future Aspect',
    pattern: 'ka- + stem + person',
    lcExample: 'kakâri · kanâvom',
    ptExample: 'cantarei · navegaremos',
    notes: 'Prospective action mapped to futuro do presente.',
  },
  {
    code: 'CLO-R05',
    title: 'Agglutinative Negation',
    pattern: 'ne- + [tense-] + stem + person',
    lcExample: 'nevîva · nekapârta',
    ptExample: 'não vive · não partirá',
    notes: 'Outermost verbal prefix; unpacked pre-verbally as "não" in Brazilian Portuguese.',
  },
];

export const SYNTACTIC_RULES_TABLE: GrammarRuleSummary[] = [
  {
    code: 'CLO-R07',
    title: 'Determiner Agreement',
    pattern: 'LC invariant determiner (el, un, nôs) → PT-BR gender/number',
    lcExample: 'el sôlva · el marê',
    ptExample: 'a estrela · o mar',
    notes: 'Lyric-Carnenian has no grammatical gender; PT-BR gender is assigned deterministically from the lexicon.',
  },
  {
    code: 'CLO-R08',
    title: 'Adjective Reordering',
    pattern: 'LC [Adj + Noun] → PT-BR [Noun + Adj(g,n)]',
    lcExample: 'âlta sôlvan · sêrena marê',
    ptExample: 'estrelas altas · mar sereno',
    notes: 'Shifts pre-nominal LC modifiers to canonical post-nominal Lusophone syntax with full inflection.',
  },
  {
    code: 'CLO-R09',
    title: 'Preposition Contraction',
    pattern: 'de/em/por + o/a/os/as → do/da/no/na/pelo/pela',
    lcExample: 'de el marê · em el nôva',
    ptExample: 'do mar · na noite',
    notes: 'Enforces mandatory orthographic contractions of standard Brazilian Portuguese.',
  },
  {
    code: 'CLO-R10',
    title: 'Poetic SOV → SVO Alignment',
    pattern: '[Pronoun] [Object NP] [Verb] → [Pronoun] [Verb] [Object NP]',
    lcExample: 'ên el âlta sôlva mîri',
    ptExample: 'eu contemplo a estrela alta',
    notes: 'Restores canonical Brazilian Portuguese word order when lyric verse places the verb clause-finally.',
  },
];

export interface CouncilMember {
  name: string;
  role: string;
  commission: string;
  tenure: string;
  bio: string;
}

export const COUNCIL_MEMBERS: CouncilMember[] = [
  {
    name: 'Dr. Helena Vasconcelos',
    role: 'President of the Organization',
    commission: 'Commission on Comparative Lusophone Translation',
    tenure: 'Chair since 2019 · Recife & Valência',
    bio: 'Leads the harmonization of Normative Standard CLO-STD-04 with contemporary Brazilian Portuguese orthography and oversees bilingual corpus editions.',
  },
  {
    name: 'Prof. Mateus Alencar',
    role: 'Director of Normative Grammar',
    commission: 'Commission on Morphology & Syntax',
    tenure: 'Fellow since 2014 · São Paulo',
    bio: 'Architect of the deterministic 11-rule morphological transfer grammar and editor of the Compendium of Carnenian Verbal Aspect.',
  },
  {
    name: 'Dr. Beatriz Montalvo',
    role: 'Chief Archivist & Curator',
    commission: 'Archival Preservation Board',
    tenure: 'Curator since 2017 · Salvador',
    bio: 'Custodian of the Coastal Codex and Northern Anthology folios; directs diplomatic paleography and accession cataloging for the digital repository.',
  },
  {
    name: 'Henrique Saldanha',
    role: 'Secretary of Orthographic Standards',
    commission: 'Commission on Orthography & Phonology',
    tenure: 'Secretary since 2021 · Porto Alegre',
    bio: 'Maintains the canonical IPA transcription specification and certifies public institutional translations for academic and civic publication.',
  },
];

export const INSTITUTIONAL_MILESTONES = [
  {
    year: '1928',
    title: 'Founding Charter Signed',
    description:
      'Established as an independent philological body dedicated to codifying the Lyric-Carnenian literary heritage and publishing unified glossaries.',
  },
  {
    year: '1964',
    title: 'First Lusophone Comparative Standard',
    description:
      'Ratified the foundational rule tables aligning Carnenian nominal cases and agglutinative verb aspects with Brazilian Portuguese grammar.',
  },
  {
    year: '1998',
    title: 'Consolidation of the Archival Corpus',
    description:
      'Cataloged coastal manuscripts, civic ordinances, and oral proverbs under unified accession identifiers (CLO-ARC series).',
  },
  {
    year: '2026',
    title: 'Normative Standard CLO-STD-04 Digital Portal',
    description:
      'Released the open deterministic rule-based translation workbench, allowing scholars and readers to verify every translation step without statistical ambiguity.',
  },
];
