import { AnimatePresence } from 'motion/react';
import type { CharacterId } from '@poiana/ui';
import { ComboChip, Hud as GameHud, PowerChip, scoreChip, timeChip } from '../../kit/Hud';
import { SpareChip } from '../../kit/BoostShop';
import type { PowerKind } from '../engine/types';
import type { JetStrings } from '../strings';
import { POWER_UI } from './meta';

export interface HudState {
  score: number;
  berries: number;
  goal: { value: number; max: number; label: string } | null;
  /** The multiplier the run is on (0/1 = none). */
  combo: number;
  powers: Array<{ kind: PowerKind; left: number }>;
  /** Seconds left on a timed road, or null. */
  timeLeft: number | null;
  /** One more chance still held (D-174). */
  spare: number;
}

export const EMPTY_HUD: HudState = { score: 0, berries: 0, goal: null, combo: 0, powers: [], timeLeft: null, spare: 0 };

export function sameHud(a: HudState, b: HudState): boolean {
  if (a.score !== b.score || a.berries !== b.berries || a.combo !== b.combo || a.timeLeft !== b.timeLeft || a.spare !== b.spare) return false;
  if ((a.goal?.value ?? -1) !== (b.goal?.value ?? -1) || (a.goal?.max ?? -1) !== (b.goal?.max ?? -1)) return false;
  if (a.powers.length !== b.powers.length) return false;
  return a.powers.every((p, i) => p.kind === b.powers[i]!.kind && Math.abs(p.left - b.powers[i]!.left) < 0.01);
}

interface HudProps {
  t: JetStrings;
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
  /** Martinel beside the goal (it is his game): he hops each time `cheers` rises (every strawberry, every power-up) and celebrates once the road is won. */
  buddy?: { cheers: number; won: boolean; who?: CharacterId };
  /** The message of the moment, shown at the end of the band under the bar. */
  callout?: React.ReactNode;
}

/**
 * The Jet Car's bar over the road: the shared bar (kit/Hud.tsx, D-143) with the road's readings (the time on a timed
 * road, the score; in endless the berries beside the best) and, in the row under it, the combo and the powers in use.
 */
export function Hud({ t, hud, still, ...bar }: HudProps) {
  return (
    <GameHud t={t} still={still} {...bar}
      progress={hud.goal}
      detail={`${t.hud.berries} ${hud.berries}`}
      chips={[...(hud.timeLeft !== null ? [timeChip(t, hud.timeLeft)] : []), scoreChip(t, hud.score)]}
      extrasLabel={t.hud.powers}
      extras={(
        <AnimatePresence initial={false} mode="popLayout">
          {hud.combo > 1 && <ComboChip key={`combo-${hud.combo}`} combo={hud.combo} label={t.combo(hud.combo)} still={still} />}
          {hud.powers.map((p) => {
            const { Icon, ...look } = POWER_UI[p.kind];
            return <PowerChip key={p.kind} icon={Icon ? <Icon aria-hidden /> : 'x2'} name={t.power[p.kind].name} left={p.left} still={still} look={look} />;
          })}
          {hud.spare > 0 && <SpareChip key="spare" name={t.boost.chance.name} still={still} count={hud.spare} />}
        </AnimatePresence>
      )} />
  );
}
