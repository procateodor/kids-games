/**
 * The words of „Cuvintele Ilincăi” (games plan §2.B): everyday words a child of 3–10 knows, each with its spelling in
 * capitals, its syllables and its picture (view/pictures.tsx). Syllabification follows the standard rules (consonant
 * groups split: MOR-COV, FÂN-TÂ-NĂ; the diphthong IE kept together: IE-PU-RAȘ) and is checked by a rule-based
 * syllabifier in __tests__/words.test.ts; a language reviewer should still read it (known issue K11).
 * Spellings use Ș and Ț with the comma below (U+0218, U+021A), never the cedilla. The words after the well (D-120)
 * feed the word chains (MA-SĂ → SĂ-PUN, PI-SI-CĂ → CĂ-ȚEL, LA-LEA → LEA-GĂN, PEȘ-TE → TE-LE-FON, PI-JA-MA → MA-SĂ) and
 * the four-syllable words (BU-BU-RU-ZĂ, MA-ȘI-NU-ȚĂ); none ends in a consonant and a short I, whose syllables a child
 * would clap differently from the written rule.
 */
export const PICTURES = [
  'mere', 'pere', 'morcov', 'fluture', 'iepuras', 'urs', 'ursulet', 'sac', 'nor', 'copac', 'casa', 'cub', 'balanta', 'fantana',
  'masa', 'sapun', 'pisica', 'catel', 'lalea', 'leagan', 'peste', 'telefon', 'pijama', 'buburuza', 'masinuta',
] as const;
export type PictureId = (typeof PICTURES)[number];

export interface WordEntry {
  spelling: string;
  syllables: readonly string[];
  /** The word as a sentence names it (describe, labels). */
  ro: string;
  en: string;
}

export const WORDS: Record<PictureId, WordEntry> = {
  mere: { spelling: 'MERE', syllables: ['ME', 'RE'], ro: 'mere', en: 'apples' },
  pere: { spelling: 'PERE', syllables: ['PE', 'RE'], ro: 'pere', en: 'pears' },
  morcov: { spelling: 'MORCOV', syllables: ['MOR', 'COV'], ro: 'morcov', en: 'carrot' },
  fluture: { spelling: 'FLUTURE', syllables: ['FLU', 'TU', 'RE'], ro: 'fluture', en: 'butterfly' },
  iepuras: { spelling: 'IEPURAȘ', syllables: ['IE', 'PU', 'RAȘ'], ro: 'iepuraș', en: 'bunny' },
  urs: { spelling: 'URS', syllables: ['URS'], ro: 'urs', en: 'bear' },
  ursulet: { spelling: 'URSULEȚ', syllables: ['UR', 'SU', 'LEȚ'], ro: 'ursuleț', en: 'bear cub' },
  sac: { spelling: 'SAC', syllables: ['SAC'], ro: 'sac', en: 'sack' },
  nor: { spelling: 'NOR', syllables: ['NOR'], ro: 'nor', en: 'cloud' },
  copac: { spelling: 'COPAC', syllables: ['CO', 'PAC'], ro: 'copac', en: 'tree' },
  casa: { spelling: 'CASĂ', syllables: ['CA', 'SĂ'], ro: 'casă', en: 'house' },
  cub: { spelling: 'CUB', syllables: ['CUB'], ro: 'cub', en: 'cube' },
  balanta: { spelling: 'BALANȚĂ', syllables: ['BA', 'LAN', 'ȚĂ'], ro: 'balanță', en: 'scales' },
  fantana: { spelling: 'FÂNTÂNĂ', syllables: ['FÂN', 'TÂ', 'NĂ'], ro: 'fântână', en: 'well' },
  masa: { spelling: 'MASĂ', syllables: ['MA', 'SĂ'], ro: 'masă', en: 'table' },
  sapun: { spelling: 'SĂPUN', syllables: ['SĂ', 'PUN'], ro: 'săpun', en: 'soap' },
  pisica: { spelling: 'PISICĂ', syllables: ['PI', 'SI', 'CĂ'], ro: 'pisică', en: 'cat' },
  catel: { spelling: 'CĂȚEL', syllables: ['CĂ', 'ȚEL'], ro: 'cățel', en: 'puppy' },
  lalea: { spelling: 'LALEA', syllables: ['LA', 'LEA'], ro: 'lalea', en: 'tulip' },
  leagan: { spelling: 'LEAGĂN', syllables: ['LEA', 'GĂN'], ro: 'leagăn', en: 'swing' },
  peste: { spelling: 'PEȘTE', syllables: ['PEȘ', 'TE'], ro: 'pește', en: 'fish' },
  telefon: { spelling: 'TELEFON', syllables: ['TE', 'LE', 'FON'], ro: 'telefon', en: 'telephone' },
  pijama: { spelling: 'PIJAMA', syllables: ['PI', 'JA', 'MA'], ro: 'pijama', en: 'pyjamas' },
  buburuza: { spelling: 'BUBURUZĂ', syllables: ['BU', 'BU', 'RU', 'ZĂ'], ro: 'buburuză', en: 'ladybird' },
  masinuta: { spelling: 'MAȘINUȚĂ', syllables: ['MA', 'ȘI', 'NU', 'ȚĂ'], ro: 'mașinuță', en: 'toy car' },
};

const ASCII: Record<string, string> = { Ă: 'a1', Â: 'a2', Î: 'i2', Ș: 's1', Ț: 't1' };
/** A syllable's voice id with ASCII letters (games plan §2.B): ȚĂ → `sil.syl.t1a1`, ME → `sil.syl.me`. */
export const syllableVoice = (syl: string) => `sil.syl.${[...syl].map((c) => ASCII[c] ?? c.toLowerCase()).join('')}`;
/** A word's voice id: `sil.word.mere`. */
export const wordVoice = (id: string) => `sil.word.${id}`;
/** The spelling of a word given as syllables: ['ME', 'RE'] → MERE. */
export const spell = (syllables: readonly string[]) => syllables.join('');
/** A word written with its syllables shown: ME-RE. */
export const hyphenate = (syllables: readonly string[]) => syllables.join('-');
