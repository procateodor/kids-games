import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, starPath } from '../../kit/canvas';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { FIRM, LOG_SPOTS, WOBBLY, specOf } from '../engine/data';
import { canUse, endsBy, nudgeOf, showing, weary } from '../engine/game';
import type { Contestant, GameEvent, GameState, Who } from '../engine/types';
import { CONTACT, drawContestant, lily, newRig, setPose, theFine, wantFine, type PoseId, type Rig } from './art';
import type { Palette } from './palette';
import type * as Sig from './sig';
import type * as Own from '../own';
import { drawBackdrop, drawCrowd, drawLog, drawReferee, newFrame, spotX, type Frame } from './scene';

type Ctx = CanvasRenderingContext2D;
/** How far through its showing a nudge is as it lands (its sparks go off then). */
const HIT = 0.45;
/** How long the two take to come onto the log at a match's start, in ms of the match. */
const COME = 620;

/** The champions' own moves (render/sig.ts), a file apart: the first champion is met seven matches in. Until it has come theirs look like a plain move of the same kind. */
let sigs: typeof Sig | null = null;
export const wantSigs = (): Promise<void> => (sigs ? Promise.resolve() : import('./sig').then((m) => { sigs = m; }, () => {}));

/** The child's own move and its lily pad (own/), a file apart for the matches that have it. */
let owns: typeof Own | null = null;
export const wantOwn = (): Promise<typeof Own | null> => (owns ? Promise.resolve(owns) : import('../own').then((m) => (owns = m), () => null));

interface Ripple { on: boolean; x: number; born: number }

/**
 * The Tournament's picture (D-199): the league's place to the screen's edges, the padded log across the pond with its
 * nine spots, the two contestants large on it in what they wear, the crowd on the bank, and each one's balance and
 * breath in a corner. Every move is acted out from the match's last action and how far through its showing the
 * engine is, so a pause holds the picture and a replay of the same state draws the same thing. The move tray lies
 * over the picture's lower part (or its right side): the log is laid out clear of it (`setTray`).
 */
export class ArenaRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private barFont = '';
  private barSize = 0;
  private readonly sparks = new Particles(200);
  private readonly pops = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly f: Frame = newFrame();
  private readonly rigs: [Rig, Rig] = [newRig(), newRig()];
  private readonly ripples: Ripple[] = Array.from({ length: 5 }, () => ({ on: false, x: 0, born: 0 }));
  /** The two contestants as they are drawn this frame: where (in spots), how high (0 on the log, 1 in the pond), their pose and how far through it. */
  private readonly at: [number, number] = [0, 0];
  private readonly deep: [number, number] = [0, 0];
  /** The same in pixels, from side to side (`place`). */
  private readonly x: [number, number] = [0, 0];
  private readonly pose: [PoseId, PoseId] = ['idle', 'idle'];
  private readonly prog: [number, number] = [0, 0];
  /** The bars' fill, following the real numbers smoothly. */
  private readonly shown: [number, number, number, number] = [1, 1, 1, 1];
  private trayB = 0;
  private trayR = 0;
  private roof = 0;
  private u = 10;
  /** How far outward of the middle of its spot each of the two is drawn, in pixels. */
  private wide = 6;
  /** A champion's own move is being shown: which of the twelve (-1: none), and whose. */
  private sig = -1;
  /** The child's own move is being shown (its animal; -1: none), and the lily pad where the next one grows. */
  private own = -1;
  private pad: Own.OwnPad | null = null;
  /** The crowd was cheered on as the own move began: a wave runs along it. */
  private lifted = false;
  private padAt: readonly [number, number, number, number] = [0, 0, 0, 0];
  private barW = 100;
  private barH = 14;
  private fw = 1;
  private lastDraw = 0;
  private fxN = -1;
  private fxStage = 0;
  /** The balance the bars tell: a nudge takes its share as it lands, not as it is chosen. */
  private readonly told: [number, number] = [-1, -1];
  /** The action being shown has reached its mark (a fall in the pond: the splash). The screen tells its outcome from here on. */
  struck = true;
  private cheer = 0;
  private gasp = 0;
  private confetti = 0;
  private confettiAt = 0;

  /** The place's still picture, kept for a league, a size and a theme (render/fine.ts). */
  private back: HTMLCanvasElement | null = null;
  private backFor = -1;
  private canCache = true;
  /** The rigs as last drawn: a pose flows into the next one. */
  private readonly was: [Rig, Rig] = [newRig(), newRig()];
  private settled = false;
  private landed = false;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    wantFine();
    void wantSigs();
  }

  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.barSize = 0; this.backFor = -1; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.layout();
  }

  /** The room the move tray takes at the box's bottom or at its right side, in CSS pixels: the log keeps clear of it. */
  setTray(bottom: number, right: number): void {
    if (bottom === this.trayB && right === this.trayR) return;
    this.trayB = bottom;
    this.trayR = right;
    this.layout();
  }

  /** The strip above the box that the bars may stand in, in CSS pixels (a small phone held upright has no other room for them). */
  setRoof(roof: number): void {
    if (roof === this.roof) return;
    this.roof = roof;
    this.layout();
  }

  /** The place kept for the child's own move, in the box's pixels (nothing: none). */
  setPad(x: number, y: number, w: number, h: number): void {
    if (y !== this.padAt[1] || h !== this.padAt[3]) { this.padAt = [x, y, w, h]; this.layout(); } else this.padAt = [x, y, w, h];
  }
  /** The own move's medal lies on its pad: its key may show. */
  get medal(): boolean { return !this.pad || this.pad.shown; }

  /** The log's frame and the contestants' unit as laid out now (for the tests, and for anything that lines up with the log). */
  get frame(): Readonly<Frame> { return this.f; }
  get unit(): number { return this.u; }
  /** Where the two were drawn last, from side to side. */
  get stand(): readonly [number, number] { return this.x; }

  private layout(): void {
    this.backFor = -1;
    const sf = this.surface;
    const f = this.f;
    const fw = Math.max(120, sf.w - this.trayR);
    let fh = Math.max(120, sf.h - this.trayB);
    this.fw = fw;
    this.barH = clamp(Math.min(fw, fh) * 0.034, 10, 18);
    // (between the two there is room for the star of a champion's own move)
    this.barW = Math.min((fw - 32) / 2 - this.barH, 250);
    const top = this.barH * 2 + 22 - this.roof;
    // the log runs from side to side: nine spots and a little of its ends (on a narrow screen, less of them)
    const wideS = fw / (fw < 480 ? 9.5 : 10.2);
    // (over the tray stands the lily pad of the child's own move: the log keeps clear of it too)
    if (this.trayB > 0 && this.padAt[3] > 0) fh = Math.max(96, Math.min(sf.h - this.trayB, this.padAt[1] + Math.min(wideS, (fh - top) / 4.1) * 0.4));
    const S = clamp(Math.min(wideS, (fh - top) / 4.1), 6, 132);
    // the contestants are what the eye is on: as large as the height has room for, up to a spot to a unit (three tall),
    // and on a narrow screen a quarter more; each a little outward of its spot, so two who stand side by side are both seen whole
    this.u = Math.min(S * (fw < 480 ? 1.25 : 1), (fh - top - S * 1.1) / 3.4);
    this.wide = Math.max(S * 0.16, (this.u * 1.6 - S) / 2);
    f.S = S;
    f.cx = fw / 2;
    f.l = sf.left; f.t = sf.top; f.r = sf.right; f.b = sf.bottom;
    f.logY = Math.round(Math.min(fh - S * (this.roof ? 1 : 1.25), Math.max(top + this.u * 3.5, fh * 0.72)));
    f.waterY = f.logY + S * 0.95;
    f.bankY = f.logY - S * 0.8;
    f.horizon = Math.max(f.t + S * 0.6, f.bankY - S * 1.6);
  }

  /** A new match: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    for (const r of this.ripples) r.on = false;
    this.pad?.reset();
    this.fxN = -1; this.fxStage = 0; this.told[0] = this.told[1] = -1; this.struck = true; this.cheer = 0; this.gasp = 0; this.confetti = 0;
    this.shown[0] = this.shown[1] = this.shown[2] = this.shown[3] = 1;
    this.settled = false; this.landed = false;
  }

  /** The place behind the log: its kept picture with what moves over it, or the plain drawing until that has come. */
  private place0(ctx: Ctx, league: number, now: number): void {
    const { f, pal, surface: sf } = this;
    const fine = theFine();
    if (fine && this.canCache && this.backFor !== league) {
      try {
        const cv = this.back ?? document.createElement('canvas');
        cv.width = Math.round(sf.fullW * sf.dpr); cv.height = Math.round(sf.fullH * sf.dpr);
        const c = cv.getContext('2d');
        if (!c) throw new Error('no second canvas');
        c.setTransform(sf.dpr, 0, 0, sf.dpr, -sf.left * sf.dpr, -sf.top * sf.dpr);
        fine.place(c, league, f, pal);
        this.back = cv; this.backFor = league;
      } catch { this.canCache = false; this.back = null; }
    }
    if (!fine || !this.back || this.backFor !== league) { drawBackdrop(ctx, league, f, pal, now, this.reducedMotion); return; }
    // (a shake moves the picture a few pixels: its edges are drawn out under it)
    if (this.shake.x || this.shake.y) ctx.drawImage(this.back, sf.left - 8, sf.top - 8, sf.fullW + 16, sf.fullH + 16);
    ctx.drawImage(this.back, sf.left, sf.top, sf.fullW, sf.fullH);
    fine.live(ctx, league, f, pal, now, this.reducedMotion);
  }

  /** A pose flows into the next one instead of jumping to it: what the hands and the body do is drawn a little behind (still: at once). */
  private flow(i: Who, r: Rig, dt: number): void {
    const w = this.was[i];
    if (this.settled && !this.reducedMotion && r.wet === w.wet && r.ball === w.ball && r.flip === w.flip) {
      const k = 1 - Math.exp(-dt * 26);
      r.arm = w.arm + (r.arm - w.arm) * (Math.abs(r.arm - w.arm) > 3 ? 1 : k);
      r.reach = w.reach + (r.reach - w.reach) * k; r.up = w.up + (r.up - w.up) * k; r.lean = w.lean + (r.lean - w.lean) * k;
      r.squash = w.squash + (r.squash - w.squash) * k; r.sit = w.sit + (r.sit - w.sit) * k;
    }
    w.arm = r.arm; w.reach = r.reach; w.up = r.up; w.lean = r.lean; w.squash = r.squash; w.sit = r.sit; w.wet = r.wet; w.ball = r.ball; w.flip = r.flip;
  }

  /** What a step reported: the crowd's mood at a signature move and at the end. */
  onEvents(events: readonly GameEvent[], now: number): void {
    for (const e of events) {
      if (e.type === 'sig') this.gasp = 1;
      else if (e.type === 'call') this.cheer = Math.max(this.cheer, 0.7);
      else if (e.type === 'won') { this.cheer = 1; this.confetti = this.reducedMotion ? 1 : 4; this.confettiAt = now; }
    }
  }

  /**
   * Where the two are drawn, from side to side: each a little outward of its spot (`wide`), the same at every distance,
   * so one spot apart always looks nearer than two, which is what decides whether a nudge can reach. At the ends of
   * the log nobody leaves the picture: there the other one keeps the distance.
   */
  private place(): void {
    const { f, u, at, x, wide } = this;
    const l = f.cx - this.fw / 2 + u * 0.85;
    const r = f.cx + this.fw / 2 - u * 0.85;
    const last = LOG_SPOTS - 1;
    const apart = Math.min(r - l, Math.abs(clamp(at[1], 0, last) - clamp(at[0], 0, last)) * f.S + wide * 2);
    x[0] = Math.max(l, spotX(f, at[0]) - wide);
    x[1] = Math.min(r, spotX(f, at[1]) + wide);
    if (x[1] - x[0] < apart) { if (x[0] <= l + 1) x[1] = Math.min(r, x[0] + apart); else x[0] = Math.max(l, x[1] - apart); }
  }

  private ripple(x: number, now: number): void {
    let slot = this.ripples[0]!;
    for (const r of this.ripples) { if (!r.on) { slot = r; break; } if (r.born < slot.born) slot = r; }
    slot.on = true; slot.x = x; slot.born = now;
  }

  /** Where the two are and how they hold themselves, from the last action and how far its showing has come. */
  private stage(s: GameState, alpha: number): number {
    const a = s.last;
    const acting = s.phase === 'act' && a.n > 0;
    let p = acting ? clamp01((showing(s) - s.wait + alpha) / Math.max(1, showing(s))) : 1;
    // (a nudge that lands is held for a few frames: it is felt, not only seen)
    if (a.ok && p > HIT && p < 1 && specOf(a.move, s.cfg.rival.sig, s.cfg.player.look.animal).kind === 'nudge') p = p < HIT + 0.05 ? HIT : HIT + ((p - HIT - 0.05) / (0.95 - HIT)) * (1 - HIT);
    const over = s.out !== null && !acting;
    this.sig = acting && a.move === 'sig' && sigs ? s.cfg.rival.sig : -1;
    this.own = acting && a.move === 'own' && owns ? s.cfg.player.look.animal : -1;
    for (let i = 0; i < 2; i++) {
      const c = s.side[i as Who];
      this.at[i] = clamp(c.pos, -1.2, LOG_SPOTS + 0.2);
      this.deep[i] = 0;
      this.pose[i] = c.braced ? 'brace' : 'idle';
      this.prog[i] = 1;
    }
    if (over) {
      const out = s.out!;
      const w: Who = out.who === 0 ? 1 : 0;
      this.pose[w] = 'win';
      // (at the referee's call the other one is not out of anything: it catches its breath while the winner cheers)
      this.pose[out.who] = out.cause === 'pond' ? 'plop' : out.cause === 'call' ? 'rest' : 'sit';
      this.deep[out.who] = out.cause === 'pond' ? 1 : 0;
      return 1;
    }
    if (!acting) return 1;
    const m = a.who;
    const o: Who = m === 0 ? 1 : 0;
    const spec = specOf(a.move, s.cfg.rival.sig, s.cfg.player.look.animal);
    const end = (i: Who): number => clamp(a.to[i], -1.2, LOG_SPOTS + 0.2);
    if (spec.kind === 'walk') {
      this.at[m] = lerp(a.from[m], a.to[m], easeInOut(p));
      this.pose[m] = Math.abs(a.to[m] - a.from[m]) > 1 ? 'hop' : 'step';
      this.prog[m] = p;
    } else if (this.sig >= 0 || this.own >= 0) this.stageSig(s, p, end(o));
    else if (spec.kind === 'rest') { this.pose[m] = 'rest'; this.prog[m] = p; }
    else if (spec.kind === 'brace') { this.pose[m] = 'brace'; this.prog[m] = p; }
    else if (spec.kind === 'cheer') { this.pose[m] = a.ok || p < 0.7 ? 'cheer' : 'idle'; this.prog[m] = p; }
    else {
      const adj = a.from[o] - (m === 0 ? 1 : -1);
      const strike: PoseId = (spec.shift ?? 0) >= 2 ? 'shove' : (spec.force ?? 0) <= 2 ? 'tap' : 'push';
      if (p < 0.3) {
        this.at[m] = lerp(a.from[m], adj, easeInOut(p / 0.3));
        this.pose[m] = a.from[m] === adj ? 'windup' : 'step';
        this.prog[m] = p / 0.3;
      } else if (p < 0.56) { this.at[m] = adj; this.pose[m] = strike; this.prog[m] = (p - 0.3) / 0.26; }
      else if (a.ok) { this.at[m] = lerp(adj, a.to[m], easeOutCubic((p - 0.56) / 0.36)); this.pose[m] = a.to[m] === adj ? (a.out ? 'win' : 'idle') : 'step'; this.prog[m] = clamp01((p - 0.56) / 0.36); }
      else { this.at[m] = adj; this.pose[m] = a.slip > 0 ? 'stumble' : 'idle'; this.prog[m] = clamp01((p - 0.56) / 0.44); }
      this.at[o] = a.from[o];
      if (p >= 0.42) {
        if (!a.ok) { if (p < 0.8) { this.pose[o] = 'dodge'; this.prog[o] = (p - 0.42) / 0.38; } }
        else {
          const q = clamp01((p - 0.42) / 0.46);
          this.at[o] = lerp(a.from[o], end(o), easeOutCubic(q));
          this.prog[o] = q;
          if (a.out === 'flag') this.pose[o] = 'sit';
          else if (a.out === 'pond' && q > 0.72) { this.pose[o] = 'fall'; this.prog[o] = (q - 0.72) / 0.28; }
          else this.pose[o] = 'wobble';
        }
      }
    }
    return p;
  }

  /** A champion's own move (render/sig.ts): where its maker is, and what comes of it for the other. */
  private stageSig(s: GameState, p: number, end: number): void {
    const a = s.last;
    const m = a.who;
    const o: Who = m === 0 ? 1 : 0;
    this.prog[m] = p;
    this.at[o] = a.from[o];
    // (a move that keeps its maker where it is: the curl, the wise look)
    if (this.own < 0 && specOf('sig', this.sig).kind !== 'nudge') return;
    const beside = a.from[o] - (m === 0 ? 1 : -1);
    this.at[m] = this.own >= 0 ? owns!.ownAt(this.own, p, a.from[m], beside, a.to[m]) : sigs!.sigAt(this.sig, p, a.from[m], beside, a.to[m]);
    if (p < CONTACT) return;
    if (!a.ok) { if (p < 0.82) { this.pose[o] = 'dodge'; this.prog[o] = (p - CONTACT) / 0.32; } return; }
    const q = clamp01((p - CONTACT) / 0.42);
    this.at[o] = lerp(a.from[o], end, easeOutCubic(q));
    this.prog[o] = q;
    if (a.out === 'flag') this.pose[o] = 'sit';
    else if (a.out === 'pond' && q > 0.72) { this.pose[o] = 'fall'; this.prog[o] = (q - 0.72) / 0.28; }
    else this.pose[o] = 'wobble';
  }

  /** The height of the numbers that rise off the one nudged. */
  private pop(): number { return clamp(this.u * 0.62, 16, 34); }

  /** The sparks, numbers and splashes of the action being shown, each let off once as its moment comes. */
  private effects(s: GameState, p: number, now: number): void {
    const a = s.last;
    if (a.n !== this.fxN) { this.fxN = a.n; this.fxStage = 0; }
    if (s.phase !== 'act' || a.n === 0) return;
    const { f, pal, sparks, u } = this;
    const m = a.who;
    const o: Who = m === 0 ? 1 : 0;
    const spec = specOf(a.move, s.cfg.rival.sig, s.cfg.player.look.animal);
    const mx = this.x[m];
    const ox = this.x[o];
    const chest = f.logY - u * 1.3;
    if (this.fxStage === 0 && p >= (this.sig >= 0 || this.own >= 0 ? CONTACT : spec.kind === 'nudge' ? HIT : 0.25)) {
      this.fxStage = 1;
      if (spec.kind === 'nudge') {
        if (a.ok) {
          sparks.burst(ox, chest, a.blocked ? pal.pad.face : pal.star, a.blocked ? 6 : 10, u * 5, u * 0.09, { life: 420, square: a.blocked });
          if (a.force > 0) this.pops.say(this.own < 0 ? ox : Math.min(f.cx + this.fw / 2 - u * 0.7, ox + u * 1.25), Math.max(this.barH * 2 + 21 - this.roof + this.pop() * 2.2, f.logY - u * 3.3), `-${a.force}`, m === 0 ? pal.good : pal.bad, now);
          this.shake.kick(this.own < 0 && ((spec.shift ?? 0) >= 2 || this.sig === 4) ? 6 : this.own === 0 || this.own === 1 || this.own === 8 ? 5 : 2.5);
          if (m === 0) this.cheer = Math.max(this.cheer, 0.8); else this.gasp = 1;
          // the crowd throws petals for the child's own move, and more when it was cheered on
          if (this.own >= 0) for (let i = 0; i < (this.lifted ? 7 : 4); i++) sparks.burst(f.cx + (i - (this.lifted ? 3 : 1.5)) * f.S * (this.lifted ? 1.4 : 2), f.bankY - f.S * 0.7, i % 2 ? pal.flower : pal.petal, 4, f.S * 5, f.S * 0.1, { gravity: f.S * 7, life: 1300, angle: -Math.PI / 2, fan: 0.7 });
          // (what a champion's own move leaves on the other: flour, or water)
          if (this.sig === 1 || this.sig === 7 || this.own === 5) sparks.burst(ox, f.logY - u * 2.2, this.sig === 1 ? pal.puff : pal.splash, 14, u * 5, u * 0.15, { life: 700, gravity: u * 9 });
        } else {
          sparks.burst((mx + ox) / 2, chest, pal.puff, 4, u * 2.5, u * 0.1, { life: 360 });
        }
      } else if (spec.kind === 'rest') {
        for (let i = 0; i < 3; i++) sparks.emit(mx + (m === 0 ? 1 : -1) * u * 0.6, f.logY - u * 1.9, (m === 0 ? 1 : -1) * u * (0.4 + i * 0.3), -u * (0.9 + i * 0.3), pal.puff, u * (0.12 + i * 0.03), 800 + i * 150);
      } else if (spec.kind === 'brace') {
        sparks.burst(mx, chest, pal.pad.face, 8, u * 3.5, u * 0.09, { life: 420, square: true });
      } else if (spec.kind === 'cheer' && a.ok) {
        sparks.burst(mx, f.logY - u * 3.2, pal.star, 12, u * 5, u * 0.1, { life: 600 });
        this.cheer = 1;
      }
    }
    if (this.fxStage === 1 && a.out === 'pond' && p >= 0.84) {
      this.fxStage = 2;
      const x = ox;
      sparks.burst(x, f.waterY, pal.splash, 22, u * 9, u * 0.13, { gravity: u * 22, life: 900, angle: -Math.PI / 2, fan: 0.9 });
      this.ripple(x, now);
      this.shake.kick(5);
      if (o === 1) this.cheer = 1; else this.gasp = 1;
    }
  }

  private bars(ctx: Ctx, c: Contestant, i: number, x: number, y: number, dt: number, now: number, spentMark: boolean): void {
    const { pal, barW: w, barH: h } = this;
    const k = Math.min(1, dt * 7);
    if (this.told[i]! < 0 || this.fxStage > 0 || this.struck) this.told[i] = c.balance;
    const has = this.told[i]!;
    const bal = this.shown[i * 2]! + (has / c.maxBalance - this.shown[i * 2]!) * k;
    const br = this.shown[i * 2 + 1]! + (c.breath / Math.max(1, c.maxBreath) - this.shown[i * 2 + 1]!) * k;
    this.shown[i * 2] = bal; this.shown[i * 2 + 1] = br;
    const right = i === 1;
    ctx.fillStyle = pal.bar.frame;
    ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h * 2 + 13, 8); ctx.fill();
    // whose bars they are: the colour of its spot on the log
    ctx.fillStyle = i === 0 ? pal.padMine : pal.padTheirs;
    ctx.beginPath(); ctx.roundRect(right ? x + w - 5 : x, y, 5, h * 2 + 5, 2.5); ctx.fill();
    const bx = right ? x : x + 9;
    const bw = w - 9;
    // the balance: its number, the bar and the two marks at a third and at two thirds
    const numW = Math.round(h * (c.maxBalance >= 100 ? 2.6 : 2.1));
    const tx = right ? bx + bw - numW : bx;
    const fx = right ? bx : bx + numW;
    const fwid = bw - numW;
    ctx.fillStyle = pal.bar.back; ctx.beginPath(); ctx.roundRect(fx, y, fwid, h, h / 2); ctx.fill();
    ctx.fillStyle = bal >= FIRM ? pal.bar.firm : bal >= WOBBLY ? pal.bar.mid : pal.bar.low;
    const fill = Math.max(bal > 0 ? h : 0, fwid * clamp01(bal));
    if (fill > 0) { ctx.beginPath(); ctx.roundRect(right ? fx + fwid - fill : fx, y, fill, h, h / 2); ctx.fill(); }
    ctx.fillStyle = pal.bar.tick;
    ctx.fillRect(fx + (right ? fwid * (1 - WOBBLY) : fwid * WOBBLY) - 1, y, 2, h);
    ctx.fillRect(fx + (right ? fwid * (1 - FIRM) : fwid * FIRM) - 1, y, 2, h);
    const size = Math.round(h * 1.05);
    if (size !== this.barSize) { this.barSize = size; this.barFont = `900 ${size}px ${this.font}`; }
    ctx.font = this.barFont; ctx.textBaseline = 'middle'; ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = pal.text;
    ctx.fillText(String(Math.max(0, Math.round(has))), right ? tx + numW - 2 : tx + 2, y + h / 2 + 1);
    // the breath: a pip for each
    const n = Math.max(1, c.maxBreath);
    const gap = n > 18 ? 1 : 2;
    // (never under a pixel: while a phone turns, the tray at the side leaves the bars almost no room for a frame)
    const pw = Math.max(1, (bw - gap * (n - 1)) / n);
    const y2 = y + h + 5;
    for (let j = 0; j < n; j++) {
      const idx = right ? n - 1 - j : j;
      ctx.fillStyle = idx < c.breath ? pal.bar.breath : pal.bar.back;
      ctx.beginPath(); ctx.roundRect(bx + j * (pw + gap), y2, pw, h * 0.8, Math.min(3, pw / 2)); ctx.fill();
    }
    // what holds for now: braced (a pad), cheered on (a star), flustered (a swirl), about to give up (a small flag)
    let ix = right ? x + w - h : x + h;
    const iy = y + h * 2 + 13 + h * 0.8;
    const step = right ? -h * 2 : h * 2;
    if (c.braced) { ctx.fillStyle = pal.pad.edge; ctx.beginPath(); ctx.roundRect(ix - h * 0.7, iy - h * 0.7, h * 1.4, h * 1.4, h * 0.4); ctx.fill(); ctx.fillStyle = pal.pad.face; ctx.beginPath(); ctx.roundRect(ix - h * 0.45, iy - h * 0.45, h * 0.9, h * 0.9, h * 0.25); ctx.fill(); ix += step; }
    if (c.pumped) { ctx.fillStyle = pal.star; ctx.beginPath(); starPath(ctx, ix, iy, h * 0.8, this.reducedMotion ? 0 : Math.sin(now / 300) * 0.2); ctx.fill(); ix += step; }
    if (c.flustered) { ctx.strokeStyle = pal.padTheirs; ctx.lineWidth = Math.max(2, h * 0.2); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ix, iy, h * 0.6, 0, Math.PI * 1.5); ctx.arc(ix + h * 0.14, iy, h * 0.28, Math.PI * 1.5, Math.PI * 0.4); ctx.stroke(); ix += step; }
    if (spentMark) { ctx.strokeStyle = pal.pole; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix - h * 0.4, iy + h * 0.7); ctx.lineTo(ix - h * 0.4, iy - h * 0.8); ctx.stroke(); ctx.fillStyle = pal.flag; ctx.fillRect(ix - h * 0.4, iy - h * 0.8, h * 1.1, h * 0.8); }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const sf = this.surface;
    const ctx = sf.begin();
    const { f, pal, u } = this;
    const still = this.reducedMotion;
    const dt = this.lastDraw ? Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000)) : 0;
    this.lastDraw = now;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);
    this.cheer = Math.max(s.status === 'won' ? 0.7 : 0, this.cheer - dt * 0.7);
    this.gasp = Math.max(0, this.gasp - dt * 1.2);
    const league = s.cfg.league - 1;
    const p = this.stage(s, alpha);
    this.place();
    this.effects(s, p, now);
    this.struck = s.phase !== 'act' || s.last.n === 0 || this.fxStage >= (s.last.out === 'pond' ? 2 : 1);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.place0(ctx, league, now);
    // (the crowd's wave: for an own move it was cheered on to, and for one that ends the match)
    const ends = s.phase === 'choose' && s.turn === 0 && s.status === 'playing' && canUse(s, 0, 'own') ? endsBy(s, 0, 'own') : null;
    if (s.phase === 'choose' && s.turn === 0) this.lifted = s.side[0].pumped || ends !== null;
    drawCrowd(ctx, league, f, pal, now, this.cheer, this.gasp, still, this.own >= 0 && this.lifted ? p : 0);
    if (s.out?.cause === 'call') {
      // the final whistle: the referee comes up where the two leave the bank clear, its pennant toward the winner
      const winner: Who = s.out.who === 0 ? 1 : 0;
      let spot = 4;
      let room = -1;
      for (let k = 0; k < LOG_SPOTS; k++) {
        const d = Math.min(Math.abs(k - this.at[0]), Math.abs(k - this.at[1])) - Math.abs(k - 4) * 0.01;
        if (d > room) { room = d; spot = k; }
      }
      const whole = s.cfg.pace.end + s.cfg.pace.act;
      const rise = s.status === 'playing' ? clamp01(((whole - s.wait + alpha) / whole) * 3) : 1;
      drawReferee(ctx, f, pal, spot, this.at[winner] >= spot ? 1 : -1, winner === 0, still ? 1 : easeOutCubic(rise), now, still);
    }
    // a few lily pads on the pond, clear of where one might fall in
    for (let i = 0; i < 3; i++) lily(ctx, spotX(f, 1.6 + i * 2.6), f.waterY + f.S * (0.5 + (i % 2) * 0.5), f.S * 0.7, pal);
    const a0 = Math.round(this.at[0]);
    const a1 = Math.round(this.at[1]);
    drawLog(ctx, f, pal, a0, a1, s.cfg.twists?.includes('wet'));

    const my = s.status === 'playing' && s.phase === 'choose' && s.turn === 0 && !s.pick;
    // the child's own move, ready: where it would send the other
    if (this.pad?.shown && my && canUse(s, 0, 'own')) {
      const spot = s.side[1].pos + nudgeOf(s, 0, 'own').shift;
      owns!.reach(ctx, this.x[1], Math.min(f.cx + this.fw / 2 - u * (spot < LOG_SPOTS ? 0.78 : 0.95), spotX(f, spot) + (spot < LOG_SPOTS ? this.wide : 0)), f.logY, u, spot < LOG_SPOTS ? null : f.waterY + f.S * 0.1, ends, pal, now, still);
    }

    // the two contestants: the one who is not moving first, so the mover is in front
    const first: Who = (s.last.who === 0) === !(this.own >= 0 && owns!.ownBehind(this.own, p)) ? 1 : 0;
    for (let k = 0; k < 2; k++) {
      const i: Who = k === 0 ? first : first === 0 ? 1 : 0;
      const c = s.side[i];
      const own = (this.sig >= 0 || this.own >= 0) && i === s.last.who;
      const rig = own ? (this.own >= 0 ? owns!.setOwn(this.rigs[i], this.own, p, still ? 0 : now) : sigs!.setSig(this.rigs[i], this.sig, this.prog[i], still ? 0 : now)) : setPose(this.rigs[i], this.pose[i], this.prog[i], still ? 0 : now + i * 700);
      // (how the other takes the child's own move: each animal's in its own way)
      const took = this.own >= 0 && i === 1 && this.pose[i] !== 'fall' && this.pose[i] !== 'sit' && owns!.react(rig, this.own, p, still ? 0 : now);
      if (still && this.pose[i] !== 'hop' && this.pose[i] !== 'fall') rig.dy = 0;
      if (!own && !took && this.pose[i] === 'idle' && c.balance < c.maxBalance * WOBBLY) { rig.eyes = 2; rig.lean = still ? 0.06 : 0.07 * Math.sin(now / 210 + i); rig.mouth = 1; }
      if (i === 1 && this.pad && this.pose[i] === 'idle') {
        // the medal is being made: the other bends down to look; and where it would be the end of the match, it glances behind
        if (s.bloom && s.turn === 1 && s.phase === 'choose') { rig.lean = 0.2; rig.eyes = 3; rig.mouth = 1; rig.squash = 0.96; }
        else if (my && ends && this.pad.shown) { rig.eyes = 2; rig.mouth = 1; rig.lean = -0.06; if (!still && now % 1900 < 760) rig.flip = 1; }
      }
      let x = own && this.own >= 0 && !still ? owns!.ownX(this.own, p, this.x[0], this.x[1], u, 1) : this.x[i];
      if (own) this.x[i] = x;
      if (!own) this.flow(i, rig, dt);
      const look = i === 0 ? s.cfg.player.look : s.cfg.rival.look;
      // the match begins: each hops onto its spot from its own side; a champion drops in from above, and the crowd is glad
      if (s.last.n === 0 && s.timeMs < COME && s.status === 'playing' && !still) {
        const k = clamp01(s.timeMs / COME);
        const big = i === 1 && s.cfg.rival.sig >= 0;
        if (big) { const q = Math.min(1, k / 0.62); rig.dy = -(1 - q * q) * 4.2; rig.squash = q < 1 ? 1.12 : 1 - 0.24 * (1 - easeOutBack((k - 0.62) / 0.38)); rig.eyes = 1; if (q === 1 && !this.landed) { this.struck = true; this.cheer = 1; this.shake.kick(4); this.sparks.burst(x, f.logY, pal.puff, 12, u * 5, u * 0.14, { life: 520 }); } }
        else { x += (i === 0 ? -1 : 1) * (1 - easeInOut(k)) * f.S * 1.7; rig.dy = -Math.abs(Math.sin(k * TAU)) * 0.55; rig.eyes = 1; }
      }
      if (this.deep[i] === 0 && this.pose[i] !== 'fall') { ctx.fillStyle = pal.shade; ctx.beginPath(); ctx.ellipse(x, f.logY, u * 0.6, u * 0.1, 0, 0, TAU); ctx.fill(); }
      drawContestant(ctx, look, rig, x, this.deep[i] ? f.waterY + f.S * 0.25 : f.logY, u, i === 0 ? 1 : -1, pal, still ? 0 : now, i * 1.3);
      // the water about one who bobs in it
      if (this.deep[i]) { ctx.strokeStyle = pal.splash; ctx.lineCap = 'round'; for (let q = 0; q < 2; q++) { ctx.globalAlpha = q ? 0.45 : 0.9; ctx.lineWidth = Math.max(1.5, u * (q ? 0.05 : 0.08)); ctx.beginPath(); ctx.ellipse(x, f.waterY + f.S * 0.25, u * (0.92 + q * 0.34 + (still ? 0 : 0.04 * Math.sin(now / 300))), u * (0.2 + q * 0.08), 0, -0.35, Math.PI + 0.35); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
    this.settled = true;

    if (this.own >= 0) owns!.drawOwn(ctx, this.own, p, this.rigs[0], this.x[0], this.x[1], f.logY, u, 1, pal, still);
    if (this.sig >= 0) {
      const m = s.last.who;
      const o: Who = m === 0 ? 1 : 0;
      sigs!.drawSig(ctx, this.sig, p, this.rigs[m], this.x[m], this.x[o], f.logY, u, m === 0 ? 1 : -1, pal, still);
    }

    // rings on the water where someone went in
    for (const r of this.ripples) {
      if (!r.on) continue;
      const age = (now - r.born) / 1400;
      if (age >= 1 || age < 0) { r.on = false; continue; }
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = pal.splash; ctx.lineWidth = Math.max(1.5, f.S * 0.06);
      for (let k = 0; k < 2; k++) { const rr = f.S * (0.4 + (still ? 0.8 : age * 1.8) + k * 0.5); ctx.beginPath(); ctx.ellipse(r.x, f.waterY + f.S * 0.3, rr, rr * 0.26, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    // confetti for a match won, a few handfuls one after the other
    if (this.confetti > 0 && now >= this.confettiAt) {
      this.confetti--;
      this.confettiAt = now + 330;
      for (let i = 0; i < 6; i++) this.sparks.burst(f.cx + (i - 2.5) * f.S * 1.7, f.t + 4, pal.confetti[i]!, 5, f.S * 4, f.S * 0.1, { gravity: f.S * 9, life: 1700, angle: Math.PI / 2, fan: 1.1, square: true });
    }
    // the lily pad where the child's own move grows
    if (s.cfg.own !== undefined) {
      if (!owns) void wantOwn();
      else {
        this.pad ??= new owns.OwnPad();
        [this.pad.x, this.pad.y, this.pad.w, this.pad.h] = this.padAt;
        if (s.status === 'playing') this.pad.draw(ctx, s, now, this.struck, this.x[1], f.logY - u * 1.3, this.x[0], f.logY - u * 1.4, my && canUse(s, 0, 'own'), ends !== null, pal, still);
      }
    }
    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, this.pop(), this.font, pal.white, still, 0, this.fw);

    // whose turn it is: a small arrow over its head
    if (s.status === 'playing' && s.phase === 'choose') {
      const x = this.x[s.turn];
      // (under the bars, however little room there is)
      const y = Math.max(f.logY - u * 3.5, this.barH * 2 + 21 - this.roof + u * 0.48) + (still ? 0 : Math.sin(now / 240) * u * 0.1);
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.moveTo(x - u * 0.3, y - u * 0.36); ctx.lineTo(x + u * 0.3, y - u * 0.36); ctx.lineTo(x, y + u * 0.08); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.turn === 0 ? pal.padMine : pal.padTheirs; ctx.beginPath(); ctx.moveTo(x - u * 0.2, y - u * 0.3); ctx.lineTo(x + u * 0.2, y - u * 0.3); ctx.lineTo(x, y - u * 0.02); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // each one's balance and breath, in its corner
    this.bars(ctx, s.side[0], 0, 10, 8 - this.roof, dt, now, weary(s.side[0]));
    this.bars(ctx, s.side[1], 1, this.fw - 10 - this.barW, 8 - this.roof, dt, now, weary(s.side[1]));
    // a champion's signature move, ready: a gold star by its bars
    if (s.cfg.rival.sig >= 0 && s.sigWait <= 0 && s.status === 'playing') {
      const k = still ? 1 : 1 + 0.12 * Math.sin(now / 160);
      ctx.fillStyle = pal.star; ctx.beginPath(); starPath(ctx, this.fw - 16 - this.barW - this.barH, 8 - this.roof + this.barH, this.barH * 0.9 * k); ctx.fill();
    }
  }
}
