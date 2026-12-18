import type { Item } from '../logic/types';

export interface Placed { id: string; x: number; y: number; w: number; h: number; kind: Item['kind'] | 'ghost' }

/** Sizes on a pan (doc 07 §5.3). */
export const panBlockH = (v: number) => Math.min(132, 84 + 3 * v);
/** Tray height `96 + 4·value` (doc 07 §5.3), never below the 112 of a primary child control (doc 05 §7, D-041). */
export const trayBlockH = (v: number) => Math.max(112, Math.min(160, 96 + 4 * v));

/**
 * Lays out one pan in its local coordinates: x relative to the pan centre, y up from the surface (negative).
 * Pumpkins first (D-120), then sacks, then blocks in arrival order, one centred row with 8-unit gaps, bottom-aligned; apples alone form
 * rows of up to five, stacked; sharing the pan they are 74 and continue the row. Ghost slots come last.
 * It positions only: what may stand on a pan is decided by `fits` in the logic.
 */
export function layoutPan(items: Item[], ghosts = 0): Placed[] {
  const pumpkins = items.filter((i) => i.kind === 'pumpkin');
  const sacks = items.filter((i) => i.kind === 'mystery');
  const blocks = items.filter((i) => i.kind === 'block');
  const apples = items.filter((i) => i.kind === 'unit');
  const out: Placed[] = [];
  if (pumpkins.length + sacks.length + blocks.length === 0 && apples.length > 0 && ghosts === 0) {
    const n = apples.length;
    const cols = Math.min(n, 5);
    const s = n <= 3 ? 104 : n === 4 ? 95 : 74;
    apples.forEach((a, i) => {
      const row = Math.floor(i / 5);
      const inRow = Math.min(5, n - row * 5);
      const col = i % 5;
      const rowW = inRow * s + (inRow - 1) * 8;
      out.push({ id: a.id, kind: 'unit', w: s, h: s, x: -rowW / 2 + col * (s + 8), y: -(row + 1) * s - row * 0 });
    });
    void cols;
    return out;
  }
  const row: Array<{ id: string; kind: Placed['kind']; w: number; h: number }> = [
    ...pumpkins.map((i) => ({ id: i.id, kind: 'pumpkin' as const, w: 196, h: 150 })),
    ...sacks.map((i) => ({ id: i.id, kind: 'mystery' as const, w: 124, h: 140 })),
    ...blocks.map((i) => ({ id: i.id, kind: 'block' as const, w: 96, h: panBlockH(i.value) })),
    ...apples.map((i) => ({ id: i.id, kind: 'unit' as const, w: 74, h: 74 })),
    ...Array.from({ length: ghosts }, (_, k) => ({ id: `ghost:${k}`, kind: 'ghost' as const, w: 96, h: 100 })),
  ];
  const width = row.reduce((a, r) => a + r.w, 0) + 8 * Math.max(0, row.length - 1);
  let x = -width / 2;
  for (const r of row) { out.push({ ...r, x, y: -r.h }); x += r.w + 8; }
  return out;
}
