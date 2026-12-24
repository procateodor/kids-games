import type { PointerEvent } from 'react';

/** A finger that wanders less than this has not moved: it taps, or it only rests (pixels). */
export const SLOP = 10;

/** A press longer than this is no tap: something rests there. */
const TAP_MS = 350;

/** A finger (or the mouse, pressed) on the board: where it came down on the page, and whether it has moved since. */
export interface Finger { type: string; x: number; y: number; moved: boolean; at: number }

/**
 * Which finger has the game, in a game played with one (D-210). The one that began keeps it: a palm that lands beside
 * it neither steers, fires nor ends its drag. A finger that never moved is only resting there, though (a hand on the
 * tablet's edge), so another one that slides takes the game from it, and so does one still down when the first has
 * lifted. Taking over is always by sliding, never by landing.
 */
export class Fingers {
  private down = new Map<number, Finger>();
  private lead: number | null = null;

  /** A press on the board. True: this finger has the game. */
  press(e: PointerEvent): boolean {
    // the first finger of its kind on the glass: any other of that kind is one whose lifting was never heard
    if (e.isPrimary) for (const [id, f] of this.down) if (f.type === e.pointerType) this.forget(id);
    this.down.set(e.pointerId, { type: e.pointerType, x: e.clientX, y: e.clientY, moved: false, at: e.timeStamp });
    this.lead ??= e.pointerId;
    return this.lead === e.pointerId;
  }

  /** A move: the finger when it has the game (from now on, perhaps), null for any other. */
  move(e: PointerEvent): Finger | null {
    const f = this.down.get(e.pointerId);
    if (!f) return null;
    if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLOP) f.moved = true;
    if (this.lead !== e.pointerId) {
      if (!f.moved || (this.lead !== null && this.down.get(this.lead)?.moved)) return null;
      this.lead = e.pointerId;
    }
    return f;
  }

  /** A finger lifted or taken away: the finger when it had the game, null for any other. */
  lift(e: PointerEvent): Finger | null {
    const f = this.lead === e.pointerId ? this.down.get(e.pointerId) ?? null : null;
    this.forget(e.pointerId);
    return f;
  }

  /** Whether a finger about to lift made a short tap of its own beside the one that has the game, which has not moved: the other hand's. */
  tapped(e: PointerEvent): boolean {
    const f = this.down.get(e.pointerId);
    return !!f && this.lead !== null && this.lead !== e.pointerId && !f.moved && e.timeStamp - f.at < TAP_MS && !this.down.get(this.lead)?.moved;
  }

  /** Whether a finger has the game now. */
  get busy(): boolean { return this.lead !== null; }

  /** Nothing is down any more, as far as the game goes (a pause). */
  clear(): void { this.down.clear(); this.lead = null; }

  private forget(id: number): void {
    this.down.delete(id);
    if (this.lead === id) this.lead = null;
  }
}

/**
 * A tap on a key while another finger is down: a hand that rests on the tablet, or a thumb that holds. The browser
 * sends no click for it, so nothing happened, however often the child pressed. It is sent here, as the browser would
 * (`detail` 1: a key that acts as the finger lands takes no notice), unless the browser did after all.
 */
export function tapsBeside(root: HTMLElement): () => void {
  const down = new Map<number, { key: Element | null; x: number; y: number; at: number; beside: boolean }>();
  let clicked: EventTarget | null = null;
  const on = (e: globalThis.PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) down.clear();
    for (const f of down.values()) f.beside = true;
    down.set(e.pointerId, { key: (e.target as Element).closest('button'), x: e.clientX, y: e.clientY, at: e.timeStamp, beside: down.size > 0 });
  };
  const off = (e: globalThis.PointerEvent) => {
    const f = down.get(e.pointerId);
    down.delete(e.pointerId);
    const { clientX, clientY } = e;
    if (e.type !== 'pointerup' || !f?.beside || !f.key || e.timeStamp - f.at > TAP_MS || Math.hypot(clientX - f.x, clientY - f.y) > SLOP) return;
    const key = f.key;
    clicked = null;
    window.setTimeout(() => {
      if (clicked !== key) key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY }));
    }, 40);
  };
  const click = (e: Event) => { clicked = (e.target as Element).closest('button'); };
  root.addEventListener('pointerdown', on, true);
  root.addEventListener('pointerup', off, true);
  root.addEventListener('pointercancel', off, true);
  root.addEventListener('click', click, true);
  return () => {
    root.removeEventListener('pointerdown', on, true);
    root.removeEventListener('pointerup', off, true);
    root.removeEventListener('pointercancel', off, true);
    root.removeEventListener('click', click, true);
  };
}
