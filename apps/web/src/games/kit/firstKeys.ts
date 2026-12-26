import { useEffect, useState } from 'react';
import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { selectAutoHints, useSettings } from '@/platform/settings/settingsStore';
import { TAU, clamp01, easeInOut, slab } from './canvas';
import { readPad } from './gamepad';

/** What is asked of the player; „both”: the two sides pressed together (on a keyboard the up arrow says that). */
export type Way = 'left' | 'right' | 'up' | 'down' | 'both';

/** A pointing hand in a box of 48, its fingertip at (18, 3): the one Cămara shows the way with. */
export const HAND = 'M14 5a4 4 0 0 1 8 0v15l10 2.5c3 .8 5 3.5 4.6 6.6l-1.3 9.6A8 8 0 0 1 27.4 46H17a8 8 0 0 1-6.6-3.5L4 33c-1.5-2.2-.8-5 1.4-6.2 1.7-.9 3.8-.6 5.1.8L14 31Z';
let hand: Path2D | null = null;

const TURN = { up: 0, right: 1, down: 2, left: 3, both: 0 } as const;
/** One press, or one stroke, from its start to the next. */
const CYCLE_MS = 1500;
/** How long the hint is up before play waits for it. */
const PATIENCE_MS = 1000;

/**
 * The first key (for a child who cannot read what to do): on a game's first level, until it is won, the arrow key to
 * press or a finger doing it is drawn on the board while the game needs that key, and goes for good once the child has
 * done it. It follows what was last played with, a finger or a key; a gamepad's keys have no picture here, so nothing
 * is shown. The game says each frame what it needs (`draw`) and where nothing that matters is covered.
 */
export class FirstKeys {
  /** What was last played with; before that, what this screen is played with. */
  by: 'touch' | 'keys' | 'pad' = 'keys';
  /** Whether there is anything to show in this run at all: a game looks no further when not. */
  on = false;
  private done = false;
  /** For the whole run, and play never stands still for it: the sign for a child who has lost here again and again (D-274). */
  private helping = false;
  private need: Way | null = null;
  private since = 0;
  private pressed = false;
  /**
   * Play stands still for a child who only looks: the hint has been up for a while and nothing was pressed yet in this
   * run. Any press ends it for the run. For the games that are lost within seconds with nobody at the keys; they ask
   * before each frame, and `draw` keeps it.
   */
  waits = false;
  /** Something was pressed since the hint came up. */
  private answered = false;

  /** `press`: a finger rests on the board (a pedal, a puff); otherwise it strokes the board the way it wants to go. */
  constructor(private readonly press: boolean) {}

  /** A new run: `on` when this is the first level and it has not been won; `helping`: a level lost again and again. */
  begin(on: boolean, helping = false): void { this.helping = helping && !(on && !this.done); this.on = this.helping || (on && !this.done); this.need = null; this.pressed = this.waits = false; }

  /** What the child plays with now (a gamepad's keys are read by the game, so the game says that one: `pad`). */
  with(by: 'touch' | 'keys' | 'pad'): void { this.by = by; }
  pad(): void { this.by = 'pad'; }

  /** The child did this: when it was what the game needed, the hint has done its work. */
  did(way: Way): void {
    this.pressed = this.answered = true;
    this.waits = false;
    if (this.on && !this.helping && way === this.need) { this.done = true; this.on = false; }
  }

  /**
   * `need` now (null: nothing), about (x, y); two fingers stand `apart` to each side of it. `now or never`: the moment
   * asked for is this one alone, so play stands still with the hint, every time, until something is pressed.
   */
  draw(ctx: CanvasRenderingContext2D, need: Way | null, x: number, y: number, size: number, now: number, still: boolean, apart = size, nowOrNever = false): void {
    if (!this.on) return;
    if (need !== this.need) { this.need = need; this.since = now; this.answered = false; }
    this.waits = false;
    if (!need || this.by === 'pad') return;
    const age = now - this.since;
    this.waits = this.helping ? false : nowOrNever ? !this.answered : !this.pressed && age >= PATIENCE_MS;
    const k = still ? 0.5 : (age % CYCLE_MS) / CYCLE_MS;
    ctx.save();
    ctx.globalAlpha = still ? 1 : clamp01(age / 200);
    if (this.by === 'keys') {
      const lip = size * 0.12;
      const down = !still && k > 0.4 && k < 0.75 ? lip * 0.8 : 0;
      const at = y - size / 2 + down;
      slab(ctx, x - size / 2 - 2, at - 2, size + 4, size + 4, size * 0.26, '#fff', '#8fa3b5', lip - down);
      arrow(ctx, need, x, at + size / 2, size * 0.24, '#1568a0');
    } else if (this.press) {
      const down = k > 0.4 && k < 0.85;
      for (let side = need === 'both' ? -1 : 0; side < 2; side += 2) this.finger(ctx, x + side * apart, y, size, down);
    } else {
      const go = still ? 0 : easeInOut(clamp01((k - 0.15) / 0.55)) - 0.5;
      const t = TURN[need];
      const dx = t === 1 ? 1 : t === 3 ? -1 : 0;
      const dy = t === 2 ? 1 : t === 0 ? -1 : 0;
      arrow(ctx, need, x + dx * size * 0.95, y + dy * size * 0.95, size * 0.2, '#ffb900', '#fff');
      if (!still) ctx.globalAlpha *= clamp01((1 - k) / 0.15);
      this.finger(ctx, x + dx * go * size, y + dy * go * size, size, false);
    }
    ctx.restore();
  }

  private finger(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, down: boolean): void {
    hand ??= new Path2D(HAND);
    const s = size / 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    if (down) { ctx.beginPath(); ctx.arc(0, -20, 11, 0, TAU); ctx.stroke(); }
    ctx.translate(-18, down ? -23 : -17);
    ctx.stroke(hand);
    ctx.fillStyle = '#c98f00';
    ctx.translate(0, 2); ctx.fill(hand); ctx.translate(0, -2);
    ctx.fillStyle = '#ffb900';
    ctx.fill(hand);
    ctx.restore();
  }
}

function arrow(ctx: CanvasRenderingContext2D, way: Way, x: number, y: number, r: number, color: string, edge?: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((TURN[way] * Math.PI) / 2);
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.75); ctx.lineTo(-r, r * 0.75); ctx.closePath();
  ctx.lineJoin = 'round';
  if (edge) { ctx.lineWidth = r * 0.9; ctx.strokeStyle = edge; ctx.stroke(); }
  ctx.lineWidth = r * 0.35; ctx.strokeStyle = ctx.fillStyle = color; ctx.stroke(); ctx.fill();
  ctx.restore();
}

/** The signs come back after two losses at a level, or after four where little help is asked for („Ajutor în joc”). */
const signsAfter = (tries: number): boolean => tries >= (selectAutoHints(useSettings.getState()) ? 2 : 4);

/** A game's first key, listening for what the child plays with. Call `start` for each run, and `keys.pad()` where a gamepad steers. */
export function useFirstKeys(gameId: string, levelId: string | undefined, coarse: boolean, autopilot: boolean, press = false): { keys: FirstKeys; start(): void } {
  const [keys] = useState(() => new FirstKeys(press));
  useEffect(() => {
    keys.with(readPad() ? 'pad' : coarse ? 'touch' : 'keys');
    const finger = (e: PointerEvent) => { if (e.pointerType !== 'mouse') keys.with('touch'); };
    const key = () => { keys.with('keys'); };
    window.addEventListener('pointerdown', finger, true);
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('pointerdown', finger, true); window.removeEventListener('keydown', key, true); };
  }, [keys, coarse]);
  const start = () => {
    const level = levelId && !autopilot ? selectLevelRecord(useGamificationStore.getState().data, gameId, levelId) : null;
    keys.begin(levelId === 'u1-1' && !autopilot && !level?.completed, !!level && !level.completed && signsAfter(level.tries ?? 0));
  };
  return { keys, start };
}
