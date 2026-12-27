import type { Friend } from '../kit/friend/types';
import type { GameState, BlocksEvent } from './engine/types';
import { fitsSomewhere } from './engine/game';
import { WEED } from './engine/types';
import { canHint, searchHint, type Hint } from './engine/hint';
import { FULL, N, bits, taken } from './engine/plot';
import { CAN, shapeAt } from './engine/shapes';
import { fingerFor, layoutFor, trayCellFor, type Layout } from './render/layout';

/** What a friend knows of Peticele (D-275). Being stuck here is a plot that fills up: many patches down, and no row picked. */
const CROWDED = 34;
/** A few hundredths of a second at a time, and no longer than this: then what has been found so far is shown. */
const SLICE_MS = 12;
const LOOK_MS = 900;

/** The fullest row or column that is not full: what is still free in it, and where it is. */
function nearlyFull(s: GameState): { free: number; row: number; col: number } {
  let best = { free: N + 1, row: -1, col: -1 };
  for (let i = 0; i < N; i++) {
    let down = 0;
    for (let y = 0; y < N; y++) if (!(s.rows[y]! & (1 << i))) down++;
    const over = bits(~s.rows[i]! & FULL);
    if (over && over < best.free) best = { free: over, row: i, col: -1 };
    if (down && down < best.free) best = { free: down, row: -1, col: i };
  }
  return best;
}

const byFinger = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const cell = (l: Layout, x: number, y: number) => ({ x: l.plotX + (x + 0.5) * l.cell, y: l.plotY + (y + 0.5) * l.cell, r: l.cell / 2 });
const layoutOf = (box: HTMLElement) => layoutFor(box.clientWidth, box.clientHeight);

/** The hint for the plot as it is, looked for a slice at a time so that no frame waits for it. */
async function look(s: GameState): Promise<Hint | null> {
  const search = searchHint(s);
  const till = performance.now() + LOOK_MS;
  let hint: Hint | null = null;
  for (;;) {
    const from = performance.now();
    while (performance.now() - from < SLICE_MS) {
      const r = search.next();
      hint = r.value;
      if (r.done || performance.now() > till) return hint;
    }
    await new Promise((go) => { setTimeout(go, 0); });
  }
}

export const FRIEND: Friend<GameState, BlocksEvent> = {
  waits: (s) => s.status === 'playing',
  hear(events, s, feed) {
    for (const e of events) {
      if (e.type === 'pick' || e.type === 'water') feed.near();
      else if (e.type === 'rescue') feed.did();
      else if (e.type === 'plant') { 
        feed.busy();
        if (s.idle > 3 && taken(s.rows) >= CROWDED) feed.wrong('crowded');
        // (a good row takes three or four patches; so many without one is wandering, on a level that counts them above all)
        else if (s.idle > 4) feed.wrong(`${s.idle}`);
      }
    }
  },
  sign(s, box) {
    const { free, row, col } = nearlyFull(s);
    const l = layoutOf(box);
    // no row is near: the patch to begin with, the largest that still fits
    if (free > 3) {
      let slot = -1;
      s.tray.forEach((p, i) => { if (p && fitsSomewhere(s, i) && (slot < 0 || shapeAt(p.shape).size > shapeAt(s.tray[slot]!.shape).size)) slot = i; });
      const t = l.slots[slot];
      return t ? [{ x: t.x + t.w / 2, y: t.y + t.h / 2, r: Math.min(t.w, t.h) / 2 - 8 }] : null;
    }
    const out = [];
    for (let i = 0; i < N; i++) { const x = col < 0 ? i : col; const y = row < 0 ? i : row; if (!(s.rows[y]! & (1 << x))) out.push(cell(l, x, y)); }
    return out;
  },
  tip(s) {
    if (s.cfg.goal?.kind === 'weeds' && s.weedsLeft && nearlyFull(s).free > 3) return 'blocks.weeds';
    const left = s.tray.filter((p) => p && p.shape !== CAN).map((p) => shapeAt(p!.shape).size);
    if (left.length > 1 && Math.max(...left) >= 5 && Math.max(...left) > Math.min(...left)) return 'blocks.big';
    return nearlyFull(s).free <= 3 ? 'blocks.row' : s.cells.includes(WEED) && s.cfg.goal?.kind === 'weeds' ? 'blocks.weeds' : 'blocks.close';
  },
  can: canHint,
  async show(s, box) {
    const hint = await look(s);
    if (!hint || !s.tray[hint.slot]) return null;
    const l = layoutOf(box);
    const shape = shapeAt(s.tray[hint.slot]!.shape);
    const tray = l.slots[hint.slot]!;
    return {
      gestures: [{
        do: 'drag', from: { x: tray.x + tray.w / 2, y: tray.y + tray.h / 2, r: trayCellFor(l, shape) },
        // (a finger ends under the lit places: the patch is carried above it, and a child who did as the hand did let it go two rows too high)
        to: byFinger() ? fingerFor(l, shape, hint.x, hint.y)
          : { x: l.plotX + (hint.x + shape.w / 2) * l.cell, y: l.plotY + (hint.y + shape.h / 2) * l.cell },
      }],
      lit: shape.cells.map(([x, y]) => cell(l, hint.x + x, hint.y + y)),
    };
  },
};
