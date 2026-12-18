export interface SilState {
  status: 'playing' | 'won';
  /** `build`, `chain`: per segment of Ilinca, the index (in `task.tray`) of the leaf on it, or null. Empty for other
   *  modes. In `chain` its length is the current word's syllable count. */
  placed: Array<number | null>;
  /** `build` with two words: the words already made (indices in `task.words`), in the order found; `chain`: the words
   *  made so far (always 0, 1, …), so the word being made is the next one. */
  found: number[];
  /** On-request checking: the segment (`build`) or the gap (`split`) the last „Citește!” stopped at. */
  mark: number | null;
  /** `split`: the gaps cut, ascending; gap g lies between letters g and g + 1. */
  cuts: number[];
  /** `count` / `first` / `odd`: the choice that won (the caterpillar, or the picture Ilinca nibbles). */
  chosen: number | null;
}

export type SilAction =
  /** `count`: a caterpillar; `first`, `odd`: a picture. */
  | { type: 'choose'; index: number }
  | { type: 'place'; tile: number; at: number }
  /** A tap on a full segment: its leaf goes back to the tray. */
  | { type: 'clear'; at: number }
  /** „Citește!”: Ilinca reads her segments (on-request `build`, and `split`). */
  | { type: 'read' }
  /** `split`: a tap between two letters cuts the word there, or joins it again. */
  | { type: 'cut'; gap: number };

export type SilEvent =
  /** A caterpillar or a picture was chosen: it hops (`ok`) or wobbles. */
  | { type: 'sil/choose'; index: number; ok: boolean }
  /** Ilinca claps a word, one clap per syllable (slowly after a wrong choice); a clap mark appears for each. With
   *  `card` (`odd`), the picture card of that word lifts while she claps it. */
  | { type: 'sil/clap'; syllables: string[]; slow: boolean; card?: number }
  /** `count` / `first` solved: Ilinca grows one segment per syllable, each with its syllable. */
  | { type: 'sil/grow'; syllables: string[] }
  /** `ok` is said only with live checking; on request nothing tells right from wrong before „Citește!”. */
  | { type: 'sil/place'; tile: number; at: number; ok: boolean | null }
  /** A leaf leaves a segment for the tray: sent back by the child, or after a live check (`wrong`). */
  | { type: 'sil/slide-back'; tile: number; at: number; wrong: boolean }
  /** Every leaf on Ilinca flies back to the tray at once (after a word is made, or made again). */
  | { type: 'sil/return'; tiles: number[] }
  /** „Citește!” with empty segments. */
  | { type: 'sil/empty'; slots: number[] }
  /** Ilinca reads pieces 0…`upto`, lighting each while her feet clap; `ok` when every piece read is right. */
  | { type: 'sil/read'; syllables: string[]; upto: number; ok: boolean }
  /** A frown and a wiggle; segment `at` glows (`build`). */
  | { type: 'sil/wiggle'; at: number }
  /** `split`: the gap `gap` is where the reading went wrong. */
  | { type: 'sil/gap-miss'; gap: number }
  /** Ilinca says the whole word (`word`: its id in logic/words.ts). */
  | { type: 'sil/word'; word: string }
  /** One of two words is made: its picture gets its badge; the leaves fly back to the tray. */
  | { type: 'sil/found'; word: number }
  | { type: 'sil/cut'; gap: number; on: boolean }
  /** `chain`: word `word` is made; its last leaf (`tile`) moves from the last segment to the first, where word
   *  `word + 1` starts, and Ilinca's row takes that word's length. */
  | { type: 'sil/chain'; word: number; tile: number }
  /** The ending: Ilinca curls round picture `picture` and nibbles it (and, on the last level, becomes a butterfly). */
  | { type: 'sil/nibble'; picture: number };
