/**
 * Where everything sits on the 1600 × 900 stage (games plan §2: slots and tray at y ≥ 380). The cord hangs between
 * two branches with a gentle sag; beads are centred on it, picture cards hang below it on pegs. The stall's top
 * holds the tray between Martinel (left) and „Leagă!” (right).
 */
export interface Rect { x: number; y: number; w: number; h: number }

export const CORD = { x0: 28, x1: 1572, y: 432, sag: 22 } as const;
/** The cord's height at x: a shallow parabola, lowest in the middle. */
export const cordY = (x: number) => {
  const t = (x - 800) / ((CORD.x1 - CORD.x0) / 2);
  return CORD.y + CORD.sag * (1 - t * t);
};
/** The cord as an SVG path in stage units. */
export const cordPath = () => `M${CORD.x0} ${CORD.y} Q800 ${CORD.y + 2 * CORD.sag} ${CORD.x1} ${CORD.y}`;

export type CordKind = 'bead' | 'pic';

/** The places on the cord: beads 114–144 units, at least 112 (games plan §2); picture cards 188. */
export function slotRects(n: number, kind: CordKind): Rect[] {
  if (kind === 'pic') {
    const size = 188;
    const gap = n > 3 ? 44 : 64;
    const x0 = 800 - (n * size + (n - 1) * gap) / 2;
    return Array.from({ length: n }, (_, i) => {
      const x = x0 + i * (size + gap);
      return { x, y: cordY(x + size / 2) - 10, w: size, h: size };
    });
  }
  const gap = n > 9 ? 8 : 12;
  const size = Math.min(144, Math.floor((1480 - (n - 1) * gap) / n));
  const x0 = 800 - (n * size + (n - 1) * gap) / 2;
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + i * (size + gap);
    return { x, y: cordY(x + size / 2) - size / 2, w: size, h: size };
  });
}

/** The stall (its left end and top edge), the felt mat that holds the tray, Martinel and the buttons. */
export const STALL = { x: 236, top: 640 } as const;
export const MAT: Rect = { x: 292, y: 668, w: 1040, h: 196 };
/** Martinel stands in front of the stall's left end, below the cord. */
export const MARTINEL: Rect = { x: 4, y: 584, w: 246, h: 290 };
export const TIE: Rect = { x: 1356, y: 704, w: 216, h: 128 };
export const LISTEN: Rect = { x: 1400, y: 548, w: 140, h: 112 };

/** Tray tiles: beads 120 (hit area 144), pictures 150; their homes stay put while others come and go. */
export function trayLayout(n: number, kind: CordKind): { size: number; homes: Array<{ x: number; y: number }> } {
  const size = kind === 'pic' ? 150 : 120;
  const gap = kind === 'pic' ? 40 : n > 5 ? 22 : 34;
  const x0 = MAT.x + (MAT.w - (n * size + (n - 1) * gap)) / 2;
  const y = MAT.y + (MAT.h - size) / 2 - 4;
  return { size, homes: Array.from({ length: n }, (_, i) => ({ x: x0 + i * (size + gap), y })) };
}

/** The broken necklace's counter (D-120): one chip per wrong bead, on the counter above „Leagă!”. */
export const COUNTER = { x: 1380, y: 642, chip: 50, gap: 12 } as const;

/** A frame around the first `k` places, `pad` units outside them (the unit, the `layers` frames). */
export function frameOf(rects: Rect[], k: number, pad: number): Rect {
  const a = rects[0]!; const b = rects[k - 1]!;
  const top = Math.min(...rects.slice(0, k).map((r) => r.y)) - pad;
  const bottom = Math.max(...rects.slice(0, k).map((r) => r.y + r.h)) + pad;
  return { x: a.x - pad + 2, y: top, w: b.x + b.w - a.x + 2 * pad - 4, h: bottom - top };
}

/** The mirror line of a `mirror` cord (D-120): through the middle bead, or between the two middle ones. */
export function mirrorAxis(rects: Rect[]): { x: number; top: number; bottom: number } {
  const n = rects.length;
  const l = rects[Math.floor((n - 1) / 2)]!; const r = rects[Math.ceil((n - 1) / 2)]!;
  const x = n % 2 ? l.x + l.w / 2 : (l.x + l.w + r.x) / 2;
  return { x, top: Math.min(l.y, r.y) - 64, bottom: Math.max(l.y + l.h, r.y + r.h) + 30 };
}
