import { AnimatePresence } from 'motion/react';
import { Sprout } from 'lucide-react';
import type { CharacterId } from '@poiana/ui';
import { ComboChip, Hud as GameHud, scoreChip, type HudChip } from '../../kit/Hud';
import { SpareChip } from '../../kit/BoostShop';
import { Sign } from '../../kit/signs';
import type { BlocksStrings } from '../strings';

export interface HudState {
  score: number;
  beds: number;
  goal: { value: number; max: number; label: string } | null;
  /** The chain the run is on (0 or 1 = none). */
  chain: number;
  /** Patches still to come on a level that counts them, or null. */
  left: number | null;
  /** The rescues still held (D-174), in the order they come to help. */
  rescues: Readonly<Record<'seedling' | 'clearing', number>>;
}

export const EMPTY_HUD: HudState = { score: 0, beds: 0, goal: null, chain: 0, left: null, rescues: { seedling: 0, clearing: 0 } };

export function sameHud(a: HudState, b: HudState): boolean {
  return a.score === b.score && a.beds === b.beds && a.chain === b.chain && a.left === b.left && a.rescues.seedling === b.rescues.seedling && a.rescues.clearing === b.rescues.clearing
    && (a.goal?.value ?? -1) === (b.goal?.value ?? -1) && (a.goal?.max ?? -1) === (b.goal?.max ?? -1);
}

/** The patches left on a level that counts them: a sprout, then the number. */
const leftChip = (t: BlocksStrings, left: number): HudChip => ({
  id: 'left', icon: <Sign icon={Sprout} of="moves" />, value: left, digits: 2, tone: left <= 3 ? 'alert' : 'plain',
  ariaLabel: `${t.hud.patchesLeft}: ${left}`,
});

interface HudProps {
  t: BlocksStrings;
  hud: HudState;
  title: string;
  hearts?: number;
  best?: number;
  muted: boolean;
  still: boolean;
  canPause: boolean;
  onPause(): void;
  onExit(): void;
  onToggleSound(): void;
  pauseRef?: React.Ref<HTMLButtonElement>;
  /** Ilinca beside the goal (it is her garden): she hops each time `cheers` rises (every pick) and celebrates once the plot is won. */
  buddy?: { cheers: number; won: boolean; who?: CharacterId };
  callout?: React.ReactNode;
}

/**
 * Patches' bar over the plot (D-164): the shared bar (kit/Hud.tsx, D-143) with the garden's readings (the patches left
 * on a level that counts them, the score; in endless the beds beside the best) and, in the row under it, the chain.
 */
export function Hud({ t, hud, still, ...bar }: HudProps) {
  return (
    <GameHud t={t} still={still} {...bar}
      progress={hud.goal}
      detail={`${t.hud.beds} ${hud.beds}`}
      chips={[...(hud.left !== null ? [leftChip(t, hud.left)] : []), scoreChip(t, hud.score)]}
      extrasLabel={t.hud.chainLabel}
      extras={(
        <AnimatePresence initial={false} mode="popLayout">
          {hud.chain > 1 && <ComboChip key={`chain-${hud.chain}`} combo={Math.min(5, hud.chain)} label={t.chain(hud.chain)} still={still} />}
          {(['seedling', 'clearing'] as const).map((k) => hud.rescues[k] > 0 && <SpareChip key={k} kind={k} name={t.boost[k].name} count={hud.rescues[k]} still={still} />)}
        </AnimatePresence>
      )} />
  );
}
