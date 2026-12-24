import type { ThingKind } from '../engine/types';
import type { Palette } from './palette';

/** What is seen when something gives, as the picture asks for it. */
type G = CanvasRenderingContext2D;

/** Crumbs that fall, bounce on the cloth and lie there a while; peas; dust. */
export interface Flakes {
  clear(): void;
  /** `n` crumbs from (x, y), each about `size` pixels, thrown at up to `speed`, more to where (`ax`, `ay`) points; they land between `far` and `near`. */
  burst(kind: ThingKind, x: number, y: number, n: number, size: number, speed: number, far: number, near: number, ax?: number, ay?: number): void;
  peas(kind: ThingKind, x: number, y: number, n: number, r: number, far: number, near: number): void;
  dust(kind: ThingKind, x: number, y: number, n: number, r: number): void;
  drawDust(g: G, dt: number): void;
  draw(g: G, dt: number): void;
  /** One that lies there: an uneven flake. */
  one(g: G, x: number, y: number, r: number, long: number, a: number, cut: number, color: string): void;
}
const none = (): void => {};

export const WORD_MS = 820;
/** … when a line gave and the next one waits: its sign comes where the word was. */
export const WORD_LINE_MS = 520;
/** The crumbs, the burst behind the break and its word („TROSC!”): nothing until they are here (cracks.ts), which is long before Start. */
export const BREAK: {
  crumbs(still: boolean): Flakes;
  burst(g: G, x: number, y: number, r: number, age: number, p: Palette, still: boolean): void;
  word(g: G, text: string, x: number, y: number, size: number, age: number, font: string, p: Palette, still: boolean, minX: number, maxX: number, rim: string, life: number): void;
} = { crumbs: () => ({ clear: none, burst: none, peas: none, dust: none, drawDust: none, draw: none, one: none }), burst: none, word: none };
