/** The engines' „check” controls (Leagă!, Sari!/Verifică, Citește!, Pornește, Cântărește), by anchor. */
export const CHECK_ANCHORS = ['tie', 'check', 'read', 'run', 'weigh'] as const;

/**
 * Where a hint points (review round 2). When the scene's slot row (engine-kit/input/SlotRow: `data-testid="slot-N"`
 * with a `data-state`) has no empty slot left and the level checks on request (its check control is on the stage),
 * there is nothing left to place, only to check: any hint, whatever it is about (a slot, a stone, a picture, a tile),
 * points at the check control instead. Otherwise the hint keeps its own target.
 */
export function hintTarget(highlight: string, root: ParentNode | null | undefined, lookup: ((id: string) => HTMLElement | null) | null): string {
  const check = CHECK_ANCHORS.find((id) => lookup?.(id)?.isConnected);
  if (!check || highlight === check) return highlight;
  const slots = [...(root?.querySelectorAll('[data-testid^="slot-"][data-state]') ?? [])];
  if (!slots.length || slots.some((el) => el.getAttribute('data-state') === 'empty')) return highlight;
  return check;
}
