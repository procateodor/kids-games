import { isVowel } from '../engine/lexicon';
import { JOKER } from '../engine/types';
import { drawLetter, drawStone, type G } from './art';
import type { Material, Palette, Tone } from './palette';

/** How a stone shows: as it lies, on the line, in its place on the board. */
export type Look = 'plain' | 'lit' | 'set';

/** Shapes a stone may have, and the room its picture needs round it. */
const SHAPES = 6;
const ROOM = 1.3;

/**
 * Stones and letters painted once each, off the screen, and copied into the frames: a crate holds nearly thirty. Where there
 * is no second canvas (a test) they are painted in place.
 */
export class Sprites {
  private readonly kept = new Map<string, HTMLCanvasElement | null>();
  private pal!: Palette;
  /** What the letters are written on here. */
  material: Material = 'stone';
  private font = '';
  private dpr = 1;
  /** How many were painted. */
  paints = 0;

  use(pal: Palette, font: string, dpr: number): void { this.pal = pal; this.font = font; this.dpr = dpr; this.forget(); }
  forget(): void { this.kept.clear(); }

  /** `paint` draws about (0, 0) with radius `r`; the copy is laid so on `g`. */
  private stamp(g: G, key: string, r: number, paint: (g: G) => void): void {
    const side = r * 2 * ROOM;
    let c = this.kept.get(key);
    if (c === undefined) {
      c = document.createElement('canvas');
      const px = Math.max(1, Math.ceil(side * this.dpr));
      c.width = px; c.height = px;
      const own = c.getContext('2d');
      if (own) { own.setTransform(px / side, 0, 0, px / side, px / 2, px / 2); paint(own); this.paints++; } else c = null;
      this.kept.set(key, c);
    }
    if (c) g.drawImage(c, -side / 2, -side / 2, side, side); else paint(g);
  }

  tone(ch: string, id: number): Tone { if (ch === JOKER) return this.pal.leaf; const list = isVowel(ch) ? this.pal.stones[this.material].vowel : this.pal.stones[this.material].other; return list[id % list.length]!; }

  /** What tells one stone's look from another's. */
  private bodyKey(size: number, ch: string, id: number, gold: boolean, look: Look): string {
    const v = isVowel(ch); const n = (v ? this.pal.stones[this.material].vowel : this.pal.stones[this.material].other).length;
    return `${this.material}|${size}|${look === 'lit' ? 'lit' : ch === JOKER ? 'joker' : `${v ? 'v' : 'c'}${id % n}`}|${id % SHAPES}|${gold ? 'g' : ''}${look}`;
  }
  private paintBody(g: G, size: number, ch: string, id: number, gold: boolean, look: Look): void {
    drawStone(g, size, (id % SHAPES) + 1, look === 'lit' ? this.pal.lit : this.tone(ch, id), { flat: look === 'set' ? 1 : 0, rim: gold ? this.pal.gold : undefined, ring: look === 'lit' ? this.pal.line : undefined, of: this.material });
  }
  body(g: G, r: number, ch: string, id: number, gold: boolean, look: Look): void {
    const size = Math.round(r * 2) / 2;
    this.stamp(g, this.bodyKey(size, ch, id, gold, look), size, (q) => { this.paintBody(q, size, ch, id, gold, look); });
  }
  /** A stone with its letter on it, in one copy: a full crate on a tablet lays half as many. */
  stone(g: G, r: number, ch: string, id: number, gold: boolean): void {
    const size = Math.round(r * 2) / 2;
    this.stamp(g, `${this.bodyKey(size, ch, id, gold, 'plain')}|${ch}`, size, (q) => { this.paintBody(q, size, ch, id, gold, 'plain'); drawLetter(q, ch, size, this.font, this.pal.letter); });
  }
  letter(g: G, r: number, ch: string, ink = this.pal.letter): void {
    const size = Math.round(r * 2) / 2;
    this.stamp(g, `${size}|${ch}|${ink}`, size, (q) => drawLetter(q, ch, size, this.font, ink));
  }
}
