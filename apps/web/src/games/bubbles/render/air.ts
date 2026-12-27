import { TAU, clamp01, easeInOut } from '../../kit/canvas';
import { LONG, SHOOT, STEP_MS, pathPoint } from '../engine/game';
import type { GameEvent, GameState, Kind } from '../engine/types';
import type { Palette } from './palette';

export type G = CanvasRenderingContext2D;
export type DrawBubble = (g: G, kind: Kind, x: number, y: number, r: number, now: number, id: number) => void;

/** The leaf it waits on, across from the bubble that waits. */
export const LEAF = { x: 2.65, y: 12.42, r: 0.45, apart: 0.44 } as const;
export const LOAD_MS = 230;
/** How large it is over his head (two joined hide him if drawn as wide as they fly). */
export const HELD = [0, LONG.r[1], 1] as const;

/** The bubble of air: see-through, a lip at its foot, a sheen, and the curl that says it is wind. */
export function drawAir(g: G, pal: Palette, x: number, y: number, r: number, lean: number, curl = 1, veil = 0.62, face = pal.air.face): void {
  if (r < 1.5) return;
  const lip = r * 0.13;
  const t = pal.air;
  const a = g.globalAlpha;
  g.globalAlpha = a * veil;
  g.fillStyle = face;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.globalAlpha = a;
  g.fillStyle = t.edge;
  g.beginPath(); g.arc(x, y, r, 0.12, Math.PI - 0.12); g.arc(x, y - lip * 1.6, r, Math.PI - 0.06, 0.06, true); g.closePath(); g.fill();
  g.strokeStyle = t.edge;
  g.lineWidth = Math.max(1.5, r * 0.09);
  g.beginPath(); g.arc(x, y, r - g.lineWidth / 2, 0, TAU); g.stroke();
  g.lineCap = g.lineJoin = 'round';
  if (curl > 0) {
    g.save();
    g.translate(x, y - r * 0.04);
    g.rotate(lean);
    g.scale(r * curl, r * curl);
    g.lineWidth = Math.max(0.13, 1.6 / r);
    g.beginPath();
    g.moveTo(-0.56, 0.22);
    g.bezierCurveTo(-0.2, 0.5, 0.5, 0.36, 0.44, -0.1);
    g.bezierCurveTo(0.38, -0.5, -0.2, -0.46, -0.17, -0.08);
    g.bezierCurveTo(-0.14, 0.14, 0.17, 0.12, 0.17, -0.06);
    g.stroke();
    g.restore();
  }
  g.strokeStyle = t.light;
  g.lineWidth = Math.max(1.2, r * 0.12);
  g.beginPath(); g.arc(x, y, r * 0.74, Math.PI * 1.08, Math.PI * 1.4); g.stroke();
}

/**
 * The long breath as plainly as it can be shown: a bubble of air on the leaf, over his head and on its way, and what it
 * comes to falls at once. So it is until its own drawings have come (come.ts, breath.ts), which are all that is said here and more.
 */
export class PlainBreaths {
  /** When the last one was blown, and when it burst. */
  blownAt = -1e9;
  sweptAt = -1e9;
  /** One lies in the middle of the leaf, two side by side: 0 to 1 between the two. */
  protected spread = 0;
  protected readonly pt = { x: 0, y: 0 };

  /** Where a kept breath lies on the leaf: alone in the middle, or two side by side. */
  protected slot(i: number): number { return LEAF.x + (i ? 1 : -1) * LEAF.apart * this.spread; }
  /** Where Oac's own bubble waits while he holds a long breath. */
  curX(): number { return this.slot(1); }

  /** How far the one last taken up (or put back) has come, 0 to 1. */
  loading(s: GameState, alpha: number, still: boolean): number {
    return still ? 1 : easeInOut(clamp01(((s.step - s.loadedAt + alpha) * STEP_MS) / LOAD_MS));
  }

  reset(): void { this.blownAt = this.sweptAt = -1e9; }
  hear(events: readonly GameEvent[], now: number, _still: boolean, letGo: (kind: Kind, x: number, y: number, vx: number, vy: number) => void): void {
    for (const e of events) {
      if (e.type === 'breathe') this.blownAt = now;
      else if (e.type === 'gather') letGo(e.kind, e.x, e.y, 0, -3);
    }
  }
  leaf(g: G, pal: Palette, s: GameState, u: number, _now: number, _alpha: number, _dt: number, _still: boolean, _keys: boolean, _low: number): void {
    this.spread = s.breaths > 1 ? 1 : 0;
    for (let i = 0; i < s.breaths - s.loaded; i++) drawAir(g, pal, this.slot(i) * u, LEAF.y * u, LEAF.r * u, 0, 1, 0.94, pal.air.kept);
  }
  ready(g: G, pal: Palette, s: GameState, u: number, _now: number, _alpha: number, _still: boolean, _bob: number): void {
    const r = HELD[s.loaded]!;
    if (r) drawAir(g, pal, SHOOT.x * u, (SHOOT.y - (r - 0.5) * 0.85) * u, r * u, 0);
  }
  flight(g: G, pal: Palette, s: GameState, at: number, u: number, _now: number, _dt: number, _still: boolean, _bubble: DrawBubble): void {
    pathPoint(s.shot.pts, s.shot.n, at, this.pt);
    drawAir(g, pal, this.pt.x * u, this.pt.y * u, LONG.r[s.shot.big]! * u, 0);
  }
  band(_g: G, _pal: Palette, _s: GameState, _u: number, _now: number, _still: boolean): void { /* breath.ts */ }
  rims(_g: G, _pal: Palette, _s: GameState, _u: number, _now: number, _still: boolean): void { /* breath.ts */ }
  lean(_s: GameState, _at: { x: number; y: number }, _x: number, _y: number, out: { x: number; y: number }): void { out.x = out.y = 0; }
  cheeks(_g: G, _y: number, _f: number, _k: number, _now: number): void { /* breath.ts */ }
  hic(_now: number): number { return 0; }
  hiccup(_g: G, _pal: Palette, _u: number, _now: number, _x: number, _y: number): void { /* breath.ts */ }
  burst(_g: G, _pal: Palette, _u: number, _now: number, _still: boolean): void { /* breath.ts */ }
}
