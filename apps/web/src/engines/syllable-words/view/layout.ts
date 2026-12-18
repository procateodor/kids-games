/**
 * Where everything sits on the 1600 × 900 stage (games plan §2: slots and tray at y ≥ 380). Ilinca lies on a big
 * leaf across the middle: her tail on the left, her segments (the syllables) in a row, her head on the right next to
 * the picture she will nibble. The garden bed below holds the tray of syllable leaves (or the caterpillars and the
 * pictures to choose from), with „Citește!” on its right. The clap button and the clap row sit top left, clear of
 * the instruction banner.
 */
export interface Rect { x: number; y: number; w: number; h: number }

/** A segment's diameter, the distance between two segments' centres, and the row's centre line. */
export const SEG = 150;
export const STEP = 150;
export const BODY_Y = 500;
/** The head is Ilinca's own drawing (box 200 × 160) at this scale; its point (130, 113) sits just right of the last
 *  segment's centre, so the head overlaps that segment's shoulder and never its leaf. */
export const HEAD_K = 2.5;
export const HEAD_AT = { x: 130, y: 113 } as const;
const NECK = 64;

export type Kind = 'count' | 'first' | 'odd' | 'build' | 'build2' | 'chain' | 'split';

/** The centre x of the segment next to the head. */
export const lastX = (kind: Kind) => (kind === 'build2' ? 980 : kind === 'build' || kind === 'chain' ? 1024 : 1004);

/** Segment centres for `n` segments ending at the head. */
export const segmentXs = (n: number, kind: Kind) => Array.from({ length: n }, (_, i) => lastX(kind) - (n - 1 - i) * STEP);
export const segmentRects = (n: number, kind: Kind): Rect[] =>
  segmentXs(n, kind).map((x) => ({ x: x - SEG / 2, y: BODY_Y - SEG / 2, w: SEG, h: SEG }));

/** The tail's centre: before the first segment, or under the head's neck while Ilinca has none. */
export const tailX = (firstLeft: number | null, kind: Kind) => (firstLeft === null ? lastX(kind) + 10 : firstLeft - 40);

/** The head's box (the whole drawing; only its head shows): its art point HEAD_AT on the last segment's centre. */
export const headBox = (kind: Kind): Rect => ({
  x: lastX(kind) + NECK - HEAD_AT.x * HEAD_K, y: BODY_Y - HEAD_AT.y * HEAD_K, w: 200 * HEAD_K, h: 160 * HEAD_K,
});

/** The picture cards: the word's picture by Ilinca's mouth; two words share the corner, one above the other. */
export function pictureRects(kind: Kind): Rect[] {
  if (kind === 'build2') return [{ x: 1226, y: 262, w: 196, h: 196 }, { x: 1374, y: 448, w: 196, h: 196 }];
  if (kind === 'count') return [{ x: 1250, y: 300, w: 280, h: 280 }];
  return [{ x: 1268, y: 316, w: 256, h: 256 }];
}

/** `chain`: the words already made, small cards in a row above the picture (decorative; at most two, below the banner). */
export const chainRects = (n: number): Rect[] => Array.from({ length: n }, (_, i) => ({ x: 1268 + i * 132, y: 196, w: 112, h: 104 }));

// ------------------------------------------------------------------ split: letters on one long body
export const LETTER = 92;
export const CUT = 44;
/** Each letter's box, right-aligned to the head; a cut opens a gap of CUT units. */
export function letterRects(n: number, cuts: readonly number[], kind: Kind = 'split'): Rect[] {
  const right = lastX(kind) + SEG / 2;
  const x0 = right - n * LETTER - cuts.length * CUT;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * LETTER + cuts.filter((g) => g < i).length * CUT, y: BODY_Y - SEG / 2, w: LETTER, h: SEG }));
}
/** The gap buttons between letters g and g + 1. */
export function gapRects(letters: readonly Rect[], cuts: readonly number[]): Rect[] {
  return letters.slice(0, -1).map((r, g) => {
    const cx = r.x + r.w + (cuts.includes(g) ? CUT / 2 : 0);
    return { x: cx - 32, y: BODY_Y - SEG / 2 - 6, w: 64, h: SEG + 12 };
  });
}

// ------------------------------------------------------------------ the garden bed: tray, choices, „Citește!”
export const BED: Rect = { x: 40, y: 652, w: 1296, h: 212 };
export const READ: Rect = { x: 1358, y: 694, w: 214, h: 128 };
export const CLAP: Rect = { x: 40, y: 270, w: 168, h: 132 };
/** The clap row (count, first): one bubble per syllable, left of Ilinca. */
export const clapRects = (n: number): Rect[] => Array.from({ length: n }, (_, i) => ({ x: 640 - (n * 150 - 20) / 2 + i * 150, y: 276, w: 130, h: 92 }));

/** Tray leaves: 150 × 130 (hit area 174 × 154); their homes stay put while others come and go. */
export const TILE = { w: 150, h: 130 } as const;
export function trayHomes(n: number): Array<{ x: number; y: number }> {
  const gap = n > 5 ? 22 : 40;
  const x0 = BED.x + (BED.w - (n * TILE.w + (n - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (TILE.w + gap), y: BED.y + (BED.h - TILE.h) / 2 }));
}

/** The caterpillars to choose from (count): a head and k small segments each. */
export const MINI = { seg: 70, step: 58, head: 92 } as const;
export const miniWidth = (k: number) => MINI.seg + (k - 1) * MINI.step + MINI.head - 14;
export function choiceRects(counts: readonly number[]): Rect[] {
  const gap = 70;
  const ws = counts.map((k) => miniWidth(k) + 36);
  let x = 800 - (ws.reduce((a, b) => a + b, 0) + gap * (counts.length - 1)) / 2;
  return ws.map((w) => { const r = { x, y: BED.y + 14, w, h: 184 }; x += w + gap; return r; });
}
/** The pictures to choose from (first): cards with the word written under the picture. */
export function optionRects(n: number): Rect[] {
  const w = 224, gap = 64;
  const x0 = 800 - (n * w + (n - 1) * gap) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y: 636, w, h: 248 }));
}
