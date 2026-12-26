/**
 * Bright Sparks („Isteții”, D-196): the quiz's data. A question arrives already written for the round's language (its
 * words, its four answers in their dealt order, its one line of explanation, perhaps a picture as plain data); the
 * engine knows nothing of what it asks, only which answer is right. Pure data, no DOM.
 */
import type { Text } from '../../kit/types';

/** A drawn thing a picture may show: each has one common name in both languages (questions/words.ts). */
export type Thing = 'apple' | 'carrot' | 'star' | 'fish' | 'flower' | 'heart' | 'leaf' | 'egg' | 'sun' | 'moon' | 'cloud' | 'house' | 'key' | 'umbrella';
/** A flat shape; each has its own colour in a picture, so colour is never the only way to tell two apart. */
export type Shape = 'circle' | 'square' | 'triangle' | 'rectangle' | 'pentagon' | 'hexagon' | 'star' | 'heart' | 'diamond';

/** What a question's picture shows, as numbers and names: the screen draws it (ui/Picture.tsx). */
export type Picture =
  /** Rows of things; `gone` of a row's things are crossed out (a taking away). */
  | { kind: 'things'; rows: ReadonlyArray<{ thing: Thing; n: number; gone?: number }> }
  /** One thing, large. */
  | { kind: 'thing'; thing: Thing }
  /** A row of shapes that ends in an empty place. */
  | { kind: 'pattern'; shapes: readonly Shape[] }
  /** One shape, large. */
  | { kind: 'shape'; shape: Shape }
  /** Ribbons of different lengths, each with its mark at the left end. */
  | { kind: 'ribbons'; ribbons: ReadonlyArray<{ mark: Shape; length: number }> }
  /** A clock's face: the hour 1–12 and the minutes (0 or 30). */
  | { kind: 'clock'; hour: number; minute: number };

export interface Question {
  /** What makes it this question and no other: a fact's id, or a generated one's kind and numbers. */
  key: string;
  /** The idea it belongs to (a generator's name, or a subject of the bank). */
  idea: string;
  text: string;
  /** The four answers, in the order they are shown. */
  options: readonly string[];
  /** Which of them is right. */
  right: number;
  /** One plain sentence: the fact. */
  why: string;
  picture?: Picture;
  /** The picture in words: what is drawn, item by item, never the answer itself. */
  alt?: string;
}

/** The two helps of a round, each usable once. */
export type Lifeline = 'half' | 'friend';

export interface LevelDef {
  id: string;
  unit: number;
  /** 1-based within the unit. */
  index: number;
  boss?: boolean;
  title: Text;
  /** What is new in this round. */
  tip?: Text;
  /**
   * The ideas the round draws its questions from, each a list of sources: a generator's name (questions/gen.ts) or a
   * subject of the bank of facts (questions/bank.*.ts). And how hard the generated ones are asked (1–8).
   */
  ideas: ReadonlyArray<readonly string[]>;
  grade: number;
  /** The questions climb: the first is asked at grade 1, the last at the round's own, in that order. */
  climb?: boolean;
  /** How many questions, and how many right ones win. */
  questions: number;
  need: number;
  /** The helps on offer (the very first rounds show them one at a time). */
  lifelines: readonly Lifeline[];
  /** From the round that brings them in (D-254): the spark that right answers in a row give, and the golden question. */
  extras?: boolean;
}

export interface GameConfig {
  mode: 'adventure';
  levelId: string;
  seed: number;
  /** The round's questions in order. */
  questions: readonly Question[];
  /** Right answers needed to win. */
  need: number;
  lifelines: readonly Lifeline[];
  extras?: boolean;
}

/** What a player may ask of the round; taken at the next step. */
export type Action =
  | { type: 'answer'; option: number }
  | { type: 'lifeline'; which: Lifeline }
  | { type: 'next' };

/**
 * Where the round is: a question waits for its answer (`ask`), the answer is shown with its fact (`shown`), or all the
 * questions are done and the missed facts are read again (`review`).
 */
export type RoundPhase = 'ask' | 'shown' | 'review';

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  timeMs: number;
  /** Steps taken in all, and since the phase last changed (the bot reads at a child's pace by them). */
  steps: number;
  since: number;
  phase: RoundPhase;
  /** The question on the table. */
  index: number;
  /** The answer picked for it (-1: none yet). */
  picked: number;
  /** The answers „half” took away from it. */
  hidden: boolean[];
  /** The answer the friend points at (-1: nobody was asked), and the steps the friend still thinks. */
  hint: number;
  hintIn: number;
  /** Each question so far: the answer picked. */
  picks: number[];
  score: number;
  /** Right answers in a row now, the longest row, and right answers in all. */
  streak: number;
  maxStreak: number;
  right: number;
  /** The helps still unused, and how many were used. */
  left: Lifeline[];
  used: number;
  /** Wrong answers still forgiven (the help after a round was lost, kit/help.ts), and how many were. */
  spare: number;
  spared: number;
  /** A spark in hand: the next answer that is not right goes, and the question waits once more; how many were used so. */
  spark: boolean;
  sparked: number;
  /** The golden question: one of the facts just read again, asked once more at the end of a won round; and whether it was known. */
  golden: Question | null;
  known: boolean;
  /** The points the last right answer gave. */
  gained: number;
  /** What the player asked for, until the next step takes it. */
  input: Action | null;
  /** Raised by every change the screen shows. */
  rev: number;
}

export type GameEvent =
  | { type: 'answered'; right: boolean; option: number; points: number; streak: number }
  /** A wrong answer was forgiven: it goes from the table and the question waits. `spark`: the spark in hand did it. */
  | { type: 'spared'; option: number; spark?: true }
  /** Right answers in a row have given a spark. */
  | { type: 'spark' }
  /** The golden question is on the table; and its answer. */
  | { type: 'golden' }
  | { type: 'goldenAnswered'; right: boolean; points: number }
  | { type: 'half' }
  /** The friend was asked and thinks; then points. */
  | { type: 'asked' }
  | { type: 'hint'; option: number }
  | { type: 'question'; index: number }
  | { type: 'review'; missed: number }
  | { type: 'won'; perfect: boolean }
  | { type: 'lost' };
