import type { Item } from '../schema';

export type { Item };
export type Place = 'left' | 'right' | 'tray';
export type Pan = 'left' | 'right';

export interface BalanceState {
  placement: Record<string, Place>;
  order: { left: string[]; right: string[] };
  found: string[];
  lastWeigh: null | { d: number };
  status: 'playing' | 'won';
}

export type BalanceAction =
  | { type: 'place'; itemId: string; to: Place }
  | { type: 'poke'; itemId: string }
  | { type: 'weigh' };

export type BalanceEvent =
  | { type: 'bal/move'; itemId: string; from: Place; to: Place }
  | { type: 'bal/rejected'; itemId: string; to: Place; reason: 'not-a-target' | 'full' }
  | { type: 'bal/poke'; itemId: string }
  | { type: 'bal/release' }
  | { type: 'bal/tilt'; from: number; to: number; left: number; right: number; flipped: boolean }
  | { type: 'bal/balanced'; total: number }
  /** A `heavier` / `lighter` goal met (D-120): `heavier` is the pan that went down. */
  | { type: 'bal/compared'; heavier: Pan; left: number; right: number }
  | { type: 'bal/solution-found'; index: number; of: number; label: string }
  | { type: 'bal/return-free'; itemIds: string[] }
  | { type: 'bal/hold' }
  | { type: 'bal/reveal'; itemId: string; value: number };
