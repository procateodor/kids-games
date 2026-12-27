import { TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp } from '../../kit/canvas';
import { CROSS_STEPS, HOP_STEPS, JOIN_STEPS, MOST_BALLS, ringSteps, STEP_MS, isMole, rollSteps } from '../engine/game';
import type { Ghost } from '../../kit/duel';
import type { GameState } from '../engine/types';
import type { Palette } from './palette';

/*
 * Laughter that catches (D-284), drawn: the ball of laughter (a mole that laughs so hard it rolls on its back), the barrow
 * it waits in, the small gold laughs that count towards the next one, and the marks of a laugh round a burrow. Flat shapes on
 * darker lips, as the rest of the garden; each is drawn about (0, 0).
 */

const oval = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0): void => {
  ctx.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn));
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
};

/** An open mouth, laughing: dark, two teeth above, a tongue below; `open` 0 to 1. */
export function laughingMouth(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, w: number, open: number): void {
  const h = w * (0.55 + 0.45 * open);
  ctx.fillStyle = pal.laugh.mouth;
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + w * 0.14, x + w, y); ctx.bezierCurveTo(x + w * 0.92, y + h * 1.25, x - w * 0.92, y + h * 1.25, x - w, y); ctx.fill();
  ctx.fillStyle = pal.nose;
  ctx.beginPath(); oval(ctx, x, y + h * 0.74, w * 0.46, h * 0.19); ctx.fill();
  ctx.fillStyle = pal.tooth;
  ctx.beginPath(); ctx.roundRect(x - w * 0.3, y + w * 0.02, w * 0.28, w * 0.36, w * 0.07); ctx.roundRect(x + w * 0.02, y + w * 0.02, w * 0.28, w * 0.36, w * 0.07); ctx.fill();
}

/** Eyes shut with laughing: two arcs. */
export function gladEyes(ctx: CanvasRenderingContext2D, color: string, y: number, apart: number, w: number, line: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = line;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let s = -1; s <= 1; s += 2) { ctx.moveTo(s * apart - w, y + w * 0.5); ctx.quadraticCurveTo(s * apart, y - w * 0.9, s * apart + w, y + w * 0.5); }
  ctx.stroke();
}

/** A mole rolled up in a ball with laughing, `r` its half-width: on its back, its feet up, its paws on its belly. `ha` (0 to 1): how wide it laughs. */
export function giggler(ctx: CanvasRenderingContext2D, pal: Palette, r: number, ha: number): void {
  const { mole } = pal;
  // the feet behind, their pink soles up
  for (let s = -1; s <= 1; s += 2) {
    ctx.fillStyle = mole.edge;
    ctx.beginPath(); oval(ctx, s * r * 0.62, r * 0.68, r * 0.36, r * 0.3, s * 0.5); ctx.fill();
  }
  ctx.fillStyle = mole.edge;
  ctx.beginPath(); ctx.arc(0, r * 0.1, r, 0, TAU); ctx.fill();
  ctx.fillStyle = mole.face;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  // the belly, with both paws held to it
  ctx.fillStyle = pal.belly;
  ctx.beginPath(); oval(ctx, 0, r * 0.62, r * 0.56, r * 0.34); ctx.fill();
  // a tuft of hair
  ctx.strokeStyle = mole.edge;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath();
  for (let n = -1; n <= 1; n++) { ctx.moveTo(n * r * 0.1, -r * 0.86); ctx.quadraticCurveTo(n * r * 0.14, -r * 1.04, n * r * 0.3, -r * (n ? 1.1 : 1.2)); }
  ctx.stroke();
  // the face: a pale muzzle, rosy cheeks, eyes shut, the nose up and the mouth open
  ctx.fillStyle = pal.belly;
  ctx.beginPath(); oval(ctx, 0, r * 0.02, r * 0.6, r * 0.44); ctx.fill();
  ctx.fillStyle = pal.nose;
  ctx.globalAlpha *= 0.6;
  ctx.beginPath(); oval(ctx, -r * 0.72, -r * 0.06, r * 0.17, r * 0.12); oval(ctx, r * 0.72, -r * 0.06, r * 0.17, r * 0.12); ctx.fill();
  ctx.globalAlpha /= 0.6;
  gladEyes(ctx, pal.eye, -r * 0.4, r * 0.38, r * 0.17, Math.max(1.5, r * 0.1));
  laughingMouth(ctx, pal, 0, r * 0.0, r * 0.4, ha);
  ctx.fillStyle = pal.nose;
  ctx.beginPath(); oval(ctx, 0, -r * 0.16, r * 0.22, r * 0.16); ctx.fill();
  ctx.fillStyle = pal.paw;
  ctx.beginPath(); oval(ctx, -r * 0.5, r * 0.62, r * 0.24, r * 0.16, 0.5); oval(ctx, r * 0.5, r * 0.62, r * 0.24, r * 0.16, -0.5); ctx.fill();
  ctx.beginPath(); oval(ctx, -r * 0.72, r * 0.86, r * 0.16, r * 0.12, 0.5); oval(ctx, r * 0.72, r * 0.86, r * 0.16, r * 0.12, -0.5); ctx.fill();
}

/** The outline of a laughing mouth, `r` half its width: a line that sags a little, and a full curve under it. */
function lips(ctx: CanvasRenderingContext2D, r: number, y: number): void {
  ctx.beginPath();
  ctx.moveTo(-r, y - r * 0.5);
  ctx.quadraticCurveTo(0, y - r * 0.3, r, y - r * 0.5);
  ctx.bezierCurveTo(r * 1.12, y + r * 1.02, -r * 1.12, y + r * 1.02, -r, y - r * 0.5);
  ctx.closePath();
}

/** One laugh, as a small gold mouth with a mole's two teeth: what a tickled mole sends to the barrow. `lit` false: its empty place on the barrow's side. */
export function laughLet(ctx: CanvasRenderingContext2D, pal: Palette, r: number, lit: boolean): void {
  // (lip and mouth are one shape twice: a thick line round it is the lip)
  const lip = r * 0.34;
  ctx.lineJoin = 'round';
  const shape = (tone: string, y: number, w: number) => { ctx.fillStyle = ctx.strokeStyle = tone; ctx.lineWidth = w; lips(ctx, r - lip / 2, y); ctx.fill(); ctx.stroke(); };
  if (!lit) { shape(pal.laugh.hollow, 0, lip); return; }
  shape(pal.gold.edge, r * 0.16, lip);
  shape(pal.gold.face, 0, lip);
  ctx.fillStyle = pal.laugh.mouth;
  lips(ctx, r - lip, r * 0.02); ctx.fill();
  ctx.fillStyle = pal.nose;
  ctx.beginPath(); oval(ctx, 0, r * 0.44, r * 0.32, r * 0.13); ctx.fill();
  ctx.fillStyle = pal.tooth;
  ctx.beginPath(); ctx.roundRect(-r * 0.33, -r * 0.38, r * 0.31, r * 0.52, r * 0.08); ctx.roundRect(r * 0.02, -r * 0.38, r * 0.31, r * 0.52, r * 0.08); ctx.fill();
}

/** The barrow, `u` half its tray's width, standing on y = 0: what is behind the ones who sit in it, and what is before them. */
export function barrowBack(ctx: CanvasRenderingContext2D, pal: Palette, u: number): void {
  const { wood } = pal.laugh;
  // the far handle, the leg, and the hay
  ctx.strokeStyle = wood.edge;
  ctx.lineCap = 'round';
  ctx.lineWidth = u * 0.13;
  ctx.beginPath(); ctx.moveTo(u * 0.4, -u * 0.62); ctx.lineTo(u * 1.3, -u * 0.98); ctx.moveTo(u * 0.42, -u * 0.5); ctx.lineTo(u * 0.56, -u * 0.07); ctx.stroke();
  ctx.fillStyle = pal.straw.edge;
  ctx.beginPath(); oval(ctx, 0, -u * 1.08, u * 0.82, u * 0.16); ctx.fill();
}
export function barrowFront(ctx: CanvasRenderingContext2D, pal: Palette, u: number): void {
  const { tray: metal, wood } = pal.laugh;
  const top = -u * 1.1;
  // hay over the rim
  ctx.strokeStyle = pal.straw.face;
  ctx.lineCap = 'round';
  ctx.lineWidth = u * 0.07;
  ctx.beginPath();
  for (let n = 0; n < 8; n++) { const x = (n < 4 ? n - 5.2 : n - 1.8) * u * 0.17; ctx.moveTo(x, top + u * 0.06); ctx.lineTo(x + ((n % 3) - 1) * u * 0.1, top - u * (0.1 + (n % 2) * 0.07)); }
  ctx.stroke();
  // the tray
  const tray = (d: number) => {
    ctx.beginPath();
    ctx.moveTo(-u * 0.96, top + d); ctx.lineTo(u * 0.96, top + d);
    ctx.lineTo(u * 0.66, -u * 0.46 + d); ctx.quadraticCurveTo(u * 0.6, -u * 0.36 + d, u * 0.46, -u * 0.36 + d);
    ctx.lineTo(-u * 0.52, -u * 0.36 + d); ctx.quadraticCurveTo(-u * 0.66, -u * 0.36 + d, -u * 0.72, -u * 0.48 + d);
    ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = metal.edge; tray(u * 0.08);
  ctx.fillStyle = metal.face; tray(0);
  // its rim, and the near handle
  ctx.fillStyle = metal.edge;
  ctx.beginPath(); ctx.roundRect(-u * 1.06, top - u * 0.03, u * 2.12, u * 0.18, u * 0.09); ctx.fill();
  ctx.fillStyle = metal.light;
  ctx.beginPath(); ctx.roundRect(-u * 1.06, top - u * 0.08, u * 2.12, u * 0.17, u * 0.085); ctx.fill();
  // the wheel
  const wx = -u * 0.6; const wy = -u * 0.3;
  ctx.fillStyle = wood.edge;
  ctx.beginPath(); ctx.arc(wx, wy, u * 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.scarf;
  ctx.beginPath(); ctx.arc(wx, wy, u * 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = wood.light;
  ctx.beginPath(); ctx.arc(wx, wy, u * 0.08, 0, TAU); ctx.fill();
}

/** The marks of a laugh to both sides of a burrow: two short arcs each, that beat as it laughs. `k` (1 to 0): how long it still rings. */
export function haha(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, rx: number, k: number, beat: number): void {
  const w = Math.max(1.4, rx * 0.085);
  const line = Math.min(3, rx * 0.08);
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? pal.gold.face : pal.laugh.mouth;
    ctx.lineWidth = pass ? w : w + line;
    ctx.beginPath();
    for (let n = 0; n < 2; n++) {
      // the outer pair goes first as the laugh dies away
      const on = clamp01((k - (n ? 0.45 : 0.05)) * 5);
      if (on <= 0) continue;
      const r = rx * (0.74 + n * 0.2 + 0.05 * beat);
      const half = 0.42 * easeOutBack(on);
      for (let s = -1; s <= 1; s += 2) {
        const mid = s < 0 ? Math.PI + 0.42 : -0.42;
        ctx.moveTo(x + Math.cos(mid - half) * r, y + Math.sin(mid - half) * r);
        ctx.arc(x, y, r, mid - half, mid + half);
      }
    }
    ctx.stroke();
  }
}

/** A mole laughing in its burrow, whose hole's middle is (0, 0) and which is `rx` to each side: for the small pictures of the start card. */
export function laugher(ctx: CanvasRenderingContext2D, pal: Palette, rx: number): void {
  const R = rx * 0.7;
  const top = -R * 1.95;
  ctx.fillStyle = pal.mound.edge;
  ctx.beginPath(); oval(ctx, 0, rx * 0.15, rx, rx * 0.42); ctx.fill();
  ctx.fillStyle = pal.mound.face;
  ctx.beginPath(); oval(ctx, 0, rx * 0.06, rx, rx * 0.42); ctx.fill();
  ctx.fillStyle = pal.hole;
  ctx.beginPath(); oval(ctx, 0, 0, rx * 0.76, rx * 0.28); ctx.fill();
  ctx.fillStyle = pal.mole.face;
  ctx.beginPath(); ctx.roundRect(-R, top, R * 2, R * 2.15, [R, R, R * 0.4, R * 0.4]); ctx.fill();
  ctx.fillStyle = pal.belly;
  ctx.beginPath(); oval(ctx, 0, top + R * 1.04, R * 0.5, R * 0.4); ctx.fill();
  gladEyes(ctx, pal.eye, top + R * 0.62, R * 0.38, R * 0.15, Math.max(1.2, R * 0.1));
  laughingMouth(ctx, pal, 0, top + R * 1.0, R * 0.36, 0.8);
  ctx.fillStyle = pal.nose;
  ctx.beginPath(); oval(ctx, 0, top + R * 0.92, R * 0.22, R * 0.16); ctx.fill();
  ctx.fillStyle = pal.paw;
  ctx.beginPath(); oval(ctx, -R * 0.82, 0, R * 0.26, R * 0.17, -0.3); oval(ctx, R * 0.82, 0, R * 0.26, R * 0.17, 0.3); ctx.fill();
}

/* ---------------- the show ---------------- */

/** A laugh's flight from a burrow to its place on the barrow, then (once all the places are taken) up into the ball. */
const FLY_MS = 260;
const GATHER_MS = 170;
const BORN_MS = 260;
const HOME_MS = 640;
/** The laughs of a chain that died away drop off the barrow. */
const DROP_MS = 300;
/** A single ball goes once through the garden. */
const ROLL_MS = 860;

interface Flyer { on: boolean; x: number; y: number; to: number; of: number; born: number }

/** What the picture remembers of the laughter: where the barrow stands, and what flies, is born, drops off or rolls. The rules know nothing of it. */
export class LaughShow {
  still = false;
  /** The barrow's foot, and half its tray. */
  x = 0;
  y = 0;
  u = 30;
  private readonly flyers: Flyer[] = Array.from({ length: 8 }, () => ({ on: false, x: 0, y: 0, to: 0, of: 1, born: 0 }));
  private born = -1e9;
  private bornOf = 0;
  private lit = 0;
  private need = 0;
  private dropAt = -1e9;
  private dropped = 0;
  /** Where the first ball sits: it moves over for the second. */
  private seat = 0;
  private rollAt = -1e9;
  private nudgeAt = -1e9;
  private homeAt = -1e9;
  private seen = 0;
  private big = false;
  private rollLen = 1;
  private readonly at = { x: 0, y: 0 };

  place(x: number, y: number, u: number): void { this.x = x; this.y = y; this.u = u; }

  reset(): void {
    for (const f of this.flyers) f.on = false;
    this.born = this.dropAt = this.rollAt = this.nudgeAt = this.homeAt = -1e9;
    this.lit = this.seat = 0;
  }

  /** A burrow at (x, y) laughs, the `n`th of `need`. */
  caught(x: number, y: number, n: number, need: number, now: number): void {
    let f = this.flyers[0]!;
    for (const o of this.flyers) { if (!o.on) { f = o; break; } if (o.born < f.born) f = o; }
    f.on = true; f.x = x; f.y = y; f.to = n - 1; f.of = need; f.born = now;
  }
  made(need: number, now: number): void { this.born = now + (this.still ? 0 : FLY_MS); this.bornOf = need; }
  /** Tapped with nobody in it: it rocks. */
  nudge(): void { this.nudgeAt = this.seen; }
  /** It met nobody: it comes rolling along the carrots, and hops in again. */
  home(now: number): void { this.homeAt = now; }
  /** Whether the last ball made has come out and sits. */
  sits(now: number): boolean { return now - this.born > GATHER_MS + BORN_MS && now - this.homeAt > HOME_MS; }
  roll(big: boolean, now: number): void {
    this.rollAt = now; this.big = big; this.born = -1e9;
    this.rollLen = big ? rollSteps(true) * STEP_MS : ROLL_MS;
    for (const f of this.flyers) f.on = false;
  }

  /** The places on its side: up to four in a row, more in two. */
  private pipX(i: number, n: number): number {
    const row = n > 4 ? Math.ceil(n / 2) : n;
    const own = i < row ? row : n - row;
    return this.x + this.u * (0.12 + ((i % row) - (own - 1) / 2) * Math.min(0.44, 1.3 / row));
  }
  private pipY(i: number, n: number): number { return this.y - this.u * (n > 4 ? (i < Math.ceil(n / 2) ? 0.88 : 0.58) : 0.74); }
  private pipR(n: number): number { return this.u * (n > 4 ? 0.145 : n > 3 ? 0.155 : 0.19); }

  /** The barrow with who waits in it, and the gold laughs on its side. `out`: how many moles are out (the more, the less it can sit still). */
  barrow(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, now: number, out: number): void {
    const { u, still } = this;
    this.seen = now;
    // what the rules have now, against what was drawn last
    const n = s.laugh.at.length;
    const birth = now - this.born;
    const hatching = birth < GATHER_MS + BORN_MS && birth > -FLY_MS - 1;
    if (hatching) { this.need = this.bornOf; this.lit = 0; } else {
      if (n === 0 && this.lit > 0 && !still) { this.dropAt = now; this.dropped = this.lit; }
      this.need = s.laugh.need;
      this.lit = n;
    }
    const homing = !still && now - this.homeAt < HOME_MS;
    const showing = homing ? 0 : hatching && birth < GATHER_MS ? Math.max(0, s.balls - 1) : s.balls;
    const push = hatching && birth >= GATHER_MS ? Math.sin(clamp01((birth - GATHER_MS) / BORN_MS) * Math.PI) : 0;
    const hit = now - Math.max(this.rollAt, this.nudgeAt);
    const kick = !still && hit >= 0 && hit < 260 ? Math.sin((hit / 260) * Math.PI) : 0;

    ctx.save();
    ctx.translate(this.x, this.y);
    if (push || kick) { ctx.scale(1 + 0.06 * push, 1 - 0.09 * push); ctx.rotate(0.07 * kick); }
    barrowBack(ctx, pal, u);
    this.seat += ((showing > 1 ? 1 : 0) - this.seat) * (still ? 1 : 0.2);
    for (let i = 0; i < Math.min(MOST_BALLS, showing); i++) {
      const last = i === showing - 1;
      const grow = last && hatching ? clamp01((birth - GATHER_MS) / BORN_MS) : 1;
      if (grow <= 0) continue;
      const r = u * 0.5 * (still ? 1 : Math.max(0.05, easeOutBack(grow)));
      // it laughs in breaths, and bounces when there are moles out to go to
      const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 95 + i * 2.1);
      const eager = still ? 0 : Math.abs(Math.sin(now / 150 + i * 1.4)) * u * (out > 1 ? 0.1 + 0.05 * Math.min(4, out) : 0);
      ctx.save();
      ctx.translate((showing > 1 ? (i ? 0.5 : -0.5) * this.seat : 0) * u, -u * 1.56 - eager + r * 0.04 * beat);
      ctx.rotate(still ? 0 : Math.sin(now / 260 + i * 2) * 0.09);
      ctx.scale(1 + 0.03 * beat, 1 - 0.04 * beat);
      giggler(ctx, pal, r, beat);
      ctx.restore();
    }
    barrowFront(ctx, pal, u);
    ctx.restore();
    this.pips(ctx, pal, s, now, birth, hatching);
  }

  private pips(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, now: number, birth: number, hatching: boolean): void {
    if (s.balls >= MOST_BALLS && !hatching) return;
    const { need, still } = this;
    const r = this.pipR(need);
    const drop = (now - this.dropAt) / DROP_MS;
    for (let i = 0; i < need; i++) {
      const x = this.pipX(i, need);
      const y = this.pipY(i, need);
      const flying = this.flyers.find((f) => f.on && f.to === i && f.of === need);
      const age = flying ? now - flying.born : FLY_MS + 400;
      const lit = hatching ? true : i < this.lit;
      ctx.save();
      ctx.translate(x, y);
      if (!hatching || birth < 0) laughLet(ctx, pal, r, false);
      if (hatching && birth >= GATHER_MS) { ctx.restore(); continue; }
      if (lit && (still || age >= FLY_MS)) {
        // it lands with a small bounce; all of them rise into the ball
        const land = still ? 1 : 1 + 0.45 * Math.max(0, 1 - (age - FLY_MS) / 160);
        const up = hatching && birth > 0 ? easeInOut(clamp01(birth / GATHER_MS)) : 0;
        ctx.translate((this.x - x) * up, (this.y - this.u * 1.52 - y) * up);
        ctx.scale(land, land);
        laughLet(ctx, pal, r, true);
      } else if (!lit && drop >= 0 && drop < 1 && i < this.dropped) {
        ctx.globalAlpha = 1 - drop;
        ctx.translate(0, this.u * 0.6 * drop * drop);
        laughLet(ctx, pal, r * (1 - 0.3 * drop), true);
      }
      ctx.restore();
    }
  }

  /** The laughs on their way from the burrows. */
  flying(ctx: CanvasRenderingContext2D, pal: Palette, now: number): void {
    for (const f of this.flyers) {
      if (!f.on) continue;
      const t = (now - f.born) / FLY_MS;
      if (t >= 1.8 || t < 0) { f.on = false; continue; }
      if (t >= 1 || this.still) continue;
      const k = easeInOut(t);
      const x = lerp(f.x, this.pipX(f.to, f.of), k);
      const y = lerp(f.y, this.pipY(f.to, f.of), k) - Math.sin(t * Math.PI) * this.u * 1.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((t - 0.5) * 0.9);
      laughLet(ctx, pal, lerp(this.u * 0.42, this.pipR(f.of), k) * easeOutBack(clamp01(t * 6)), true);
      ctx.restore();
    }
  }

  /** The laughter on its way: rings of dots that go out from it, and the ball itself, rolling. `box`: the garden it crosses. */
  rolling(ctx: CanvasRenderingContext2D, pal: Palette, now: number, box: { l: number; t: number; r: number; b: number; w: number; rows: number; cell: number }): void {
    const back = (now - this.homeAt) / HOME_MS;
    if (back >= 0 && back < 1 && !this.still) {
      const r = this.u * 0.55;
      const edge = this.x - this.u * 1.7;
      const from = Math.min(box.l - r, edge - this.u * 4);
      const hop = clamp01((back - 0.68) / 0.32);
      const x = hop ? lerp(edge, this.x, hop) : lerp(from, edge, back / 0.68);
      this.ball(ctx, pal, x, this.y - r - hop * (this.u * 1.56 - r) - Math.sin(hop * Math.PI) * this.u * 0.9, r, (x - this.x) / r, now);
    }
    const age = now - this.rollAt;
    if (age < 0 || age >= this.rollLen + 200) return;
    const from = (this.big ? JOIN_STEPS : HOP_STEPS) * STEP_MS;
    const far = Math.hypot(this.x - box.l, this.y - box.t);
    // the front of the laughter, from the barrow over the whole garden
    const front = (age - from) / (CROSS_STEPS * STEP_MS);
    if (front > 0 && front < 1.25) for (let n = 0; n < 3; n++) this.ring(ctx, pal, this.x, this.y - this.u, far * (front - n * 0.11) + this.u, clamp01((1.25 - front) * 3) * (1 - n * 0.25));
    if (this.still) return;
    const r = this.u * (this.big ? 0.7 : 0.64);
    if (!this.big) {
      const t = age / ROLL_MS;
      if (t >= 1) return;
      const p = this.across(clamp01((t - 0.06) / 0.94), box, r);
      this.ball(ctx, pal, p.x, p.y, r, (-t * far) / r * 0.62, now);
      return;
    }
    // two: they jump up, bump bellies and hold on to each other; then all the way round the garden
    const join = clamp01(age / from);
    if (join < 1) {
      const y = this.y - this.u * 1.5 - Math.sin(join * Math.PI * 0.6) * this.u * 1.5;
      const apart = this.u * (0.62 - 0.12 * easeOutCubic(join));
      for (let i = -1; i <= 1; i += 2) this.ball(ctx, pal, this.x + i * apart, y, r, i * -0.25 * join, now);
      return;
    }
    const t = clamp01((age - from) / (this.rollLen - from));
    const p = this.round(t, box, r);
    // rings from wherever the two are
    for (let n = 0; n < 2; n++) { const q = ((age - from) / 620 + n * 0.5) % 1; this.ring(ctx, pal, p.x, p.y, r * 1.4 + q * box.w * 0.34, (1 - q) * 0.9); }
    ctx.save();
    ctx.translate(p.x, p.y - Math.abs(Math.sin(age / 130)) * r * 0.35);
    ctx.rotate(-t * (box.w + far) * 2 / r * 0.32);
    for (let i = -1; i <= 1; i += 2) this.ball(ctx, pal, i * r * 0.78, 0, r, i * -0.3, now);
    ctx.restore();
  }

  /** The way of a single ball: from the barrow over the rows, in hops, and out past the far corner of the fence. */
  private across(k: number, b: { l: number; t: number; rows: number; cell: number }, r: number): { x: number; y: number } {
    const { at } = this;
    at.x = lerp(this.x, b.l - r * 3, k);
    at.y = lerp(this.y - this.u * 1.5, b.t - r * 1.2, k) - Math.abs(Math.sin(k * Math.PI * (b.rows + 0.5))) * b.cell * 0.3;
    return at;
  }

  /** Two at once: the other child has let theirs go, `t` steps ago (0: no). It rolls by as a faint shape, and makes nobody laugh here. */
  other(ctx: CanvasRenderingContext2D, pal: Palette, g: Ghost, t: number, big: boolean, box: { l: number; t: number; rows: number; cell: number }): void {
    const k = (t * STEP_MS) / (ROLL_MS * (big ? 1.5 : 1));
    if (t <= 0 || k >= 1 || this.still) return;
    const r = this.u * 0.64;
    const p = this.across(k, box, r);
    const turn = Math.floor(k * 24) % 8;
    g.figure(ctx, p.x, p.y, r * (big ? 1.9 : 1.35), `ball ${turn} ${big}`, (c) => { c.rotate((-turn / 8) * TAU); if (big) { c.translate(-r * 0.7, 0); giggler(c, pal, r, 0.7); c.translate(r * 1.4, 0); } giggler(c, pal, r, 0.7); });
  }

  /** The way round the garden: up its right side, along the fence, down its left side, and out along the carrots. */
  private round(t: number, b: { l: number; t: number; r: number; b: number; w: number }, r: number): { x: number; y: number } {
    const { at } = this;
    const x0 = b.l + r * 0.5; const x1 = b.r - r * 0.5; const y0 = b.t + r * 0.4; const y1 = b.b;
    const up = y1 - y0; const across = x1 - x0; const out = b.w - x0 + r * 3;
    let d = t * (up * 2 + across + out);
    // (from the barrow to the garden's side)
    const lead = clamp01(d / (up * 0.3));
    if (d < up) { at.x = lerp(this.x, x1, easeOutCubic(lead)); at.y = lerp(this.y - this.u * 2.9, y0, d / up); return at; }
    d -= up;
    if (d < across) { at.x = x1 - d; at.y = y0; return at; }
    d -= across;
    if (d < up) { at.x = x0; at.y = y0 + d; return at; }
    d -= up;
    at.x = x0 + d; at.y = y1;
    return at;
  }

  private ball(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, r: number, turn: number, now: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    giggler(ctx, pal, r, 0.5 + 0.5 * Math.sin(now / 80));
    ctx.restore();
  }

  private ring(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, r: number, k: number): void {
    if (r <= 0 || k <= 0) return;
    // (so many dots go round it that they stay the same way apart as it grows)
    const w = clamp(this.u * 0.2, 6, 13);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k);
    ctx.lineCap = 'round';
    ctx.setLineDash([0.1, w * 2.6]);
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? pal.gold.face : pal.gold.edge;
      ctx.lineWidth = pass ? w * 0.72 : w;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  /** The marks round burrow `i`, whose hole is `rx` wide at (x, y): while its laugh rings, while the ball makes it laugh, and faintly all over while two balls are in the garden. */
  marks(ctx: CanvasRenderingContext2D, pal: Palette, s: GameState, i: number, x: number, y: number, rx: number, now: number): void {
    const beat = this.still ? 0 : Math.sin(now / 62);
    const h = s.holes[i]!;
    const w = s.roll;
    if (w && w.turn[i]! > 0 && (w.big || h.kind === 'friend' || (h.phase === 'down' && isMole(h.kind)))) { haha(ctx, pal, x, y - rx * 0.35, rx, h.kind === null ? 0.4 : 1, beat); return; }
    if (h.phase === 'down' && h.how === 'tickled' && h.len > 40 && h.t < h.len) { haha(ctx, pal, x, y - rx * 0.35, rx, 1 - h.t / h.len, beat); return; }
    if (s.laugh.at.includes(i)) haha(ctx, pal, x, y - rx * 0.35, rx, Math.min(1, (s.laugh.left / ringSteps(s)) * 1.2), beat);
  }
}
