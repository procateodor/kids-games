import type { Bud, Bug, Burrow, CrawlConfig, Direction, Surprise } from '../schema';

export type { Bud, Bug, Burrow, CrawlConfig, Direction, Surprise };
export interface Cell { col: number; row: number }
export type Leaf = Cell & { label: string };
export type Item = Cell & { kind: 'heart' | 'snail' | 'scissors' | 'gift'; gift?: Surprise };
export type Power = Surprise;
export type BumpInto = 'wall' | 'rock' | 'self' | 'decoy' | 'bug' | 'bud';

export interface CrawlState {
  /** Head first. */
  body: Cell[];
  dir: Direction;
  /** `ready`: waits for the first arrow; `stopped`: after a bump, waits for an arrow; `won`: every leaf eaten. */
  status: 'ready' | 'moving' | 'stopped' | 'won';
  /** Index of the next leaf to eat. */
  next: number;
  /** Power-ups already taken, by index in `config.items`. */
  taken: boolean[];
  /** Shields (0–3). */
  hearts: number;
  /** Steps of slow motion left (the snail). */
  slow: number;
  /** Steps of rainbow skin left (a surprise). */
  rainbow: number;
  /** Segments still to grow. */
  grow: number;
  /** The endless garden: the leaf on the board now, the power-ups it has grown, and the generator's state. */
  leaf: Leaf | null;
  extra: Item[];
  rng: number;
  /** Where each ladybug is on its walk: a step count along her route, there and back (or round, for a loop). */
  bugs: number[];
}

/** One step of the garden's clock. `dir` is the last arrow pressed since the previous step; an arrow also starts her. */
export type CrawlAction = { type: 'tick'; dir?: Direction } | { type: 'finish' };

export type CrawlEvent =
  | { type: 'crawl/start'; dir: Direction }
  | { type: 'crawl/step'; head: Cell; dir: Direction; turned: boolean }
  | { type: 'crawl/eat'; index: number; label: string; at: Cell; remaining: number }
  | { type: 'crawl/power'; kind: Power; at: Cell; index: number; fromGift: boolean }
  | { type: 'crawl/gift'; index: number; at: Cell; reveal: Power }
  | { type: 'crawl/bump'; at: Cell; into: BumpInto; shielded: boolean }
  | { type: 'crawl/curl' }
  | { type: 'crawl/milestone'; count: number; label: string; at: Cell }
  | { type: 'crawl/burrow'; index: number; from: Cell; to: Cell }
  | { type: 'crawl/bloom'; index: number; at: Cell }
  | { type: 'crawl/finish' };

export const DIRS: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
export const SLOW_STEPS = 16;
export const RAINBOW_STEPS = 24;
export const MAX_HEARTS = 3;
export const same = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;
export const key = (c: Cell) => `${c.col},${c.row}`;
/** Every this many leaves the endless garden celebrates. */
export const MILESTONE = 10;
export const stepMs: Record<CrawlConfig['speed'], number> = { slow: 700, normal: 520, brisk: 400 };
