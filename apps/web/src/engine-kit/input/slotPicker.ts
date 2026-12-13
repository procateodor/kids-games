/**
 * The pure part of the slot-and-tray interaction shared by the sequence games (games plan §2, „Shared by all
 * three”): which slot is active, and where the arrow keys move it. No React; `useSlotPicker` builds on it.
 *
 * A slot holds a tile id or `null`. `editable[i] === false` marks a given slot (a visible stone, a printed bead) that
 * the child never changes; it is skipped by the active slot and by the arrow keys.
 */
export type Filled = ReadonlyArray<string | null>;

const canEdit = (editable: ReadonlyArray<boolean> | undefined, i: number) => editable?.[i] !== false;

/** The first empty slot the child may fill, or null when every editable slot is full. */
export function firstEmpty(filled: Filled, editable?: ReadonlyArray<boolean>): number | null {
  for (let i = 0; i < filled.length; i++) if (filled[i] === null && canEdit(editable, i)) return i;
  return null;
}

/**
 * The active slot: the one the child chose (by tapping it or with the arrow keys) while it is still editable,
 * otherwise the first empty one.
 */
export function activeSlot(chosen: number | null, filled: Filled, editable?: ReadonlyArray<boolean>): number | null {
  if (chosen !== null && chosen >= 0 && chosen < filled.length && canEdit(editable, chosen)) return chosen;
  return firstEmpty(filled, editable);
}

/** The next editable slot from `from` in direction `dir` (-1 left, +1 right); stays put at either end. */
export function stepSlot(from: number | null, dir: -1 | 1, count: number, editable?: ReadonlyArray<boolean>): number | null {
  const start = from ?? (dir === 1 ? -1 : count);
  for (let i = start + dir; i >= 0 && i < count; i += dir) if (canEdit(editable, i)) return i;
  return from;
}

/** The slot rects of one centred row (stage units): `count` boxes of `size`, `gap` apart, centred in `area`. */
export function rowRects(count: number, area: { x: number; y: number; w: number; h: number }, size: { w: number; h: number }, gap: number) {
  const width = count * size.w + Math.max(0, count - 1) * gap;
  const x0 = area.x + (area.w - width) / 2;
  const y = area.y + (area.h - size.h) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (size.w + gap), y, w: size.w, h: size.h }));
}
