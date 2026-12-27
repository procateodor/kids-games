import { AnimatePresence } from 'motion/react';
import { Clover } from 'lucide-react';
import type { CharacterId } from '@poiana/ui';
import { cn } from '@poiana/ui';
import { ComboChip, Hud as GameHud, PowerChip, scoreChip, timeChip } from '../../kit/Hud';
import type { Fruit, PowerKind } from '../engine/types';
import type { RunnerStrings } from '../strings';
import { POWER_UI } from './meta';

export interface HudState {
  score: number;
  fruits: number;
  /** Stumbles the run still forgives, and how many it began with. */
  lives: number;
  maxLives: number;
  goal: { value: number; max: number; label: string } | null;
  /** The multiplier the run is on (0/1 = none). */
  combo: number;
  powers: Array<{ kind: PowerKind; left: number }>;
  /** Seconds left on a timed path, or null. */
  timeLeft: number | null;
}

export const EMPTY_HUD: HudState = { score: 0, fruits: 0, lives: 3, maxLives: 3, goal: null, combo: 0, powers: [], timeLeft: null };

export function sameHud(a: HudState, b: HudState): boolean {
  if (a.score !== b.score || a.fruits !== b.fruits || a.lives !== b.lives || a.combo !== b.combo || a.timeLeft !== b.timeLeft) return false;
  if ((a.goal?.value ?? -1) !== (b.goal?.value ?? -1) || (a.goal?.max ?? -1) !== (b.goal?.max ?? -1)) return false;
  if (a.powers.length !== b.powers.length) return false;
  return a.powers.every((p, i) => p.kind === b.powers[i]!.kind && Math.abs(p.left - b.powers[i]!.left) < 0.01);
}

interface HudProps {
  t: RunnerStrings;
  hud: HudState;
  fruit: Fruit;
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
  /** The friend who runs, beside the goal: it hops each time `cheers` rises and celebrates once the path is won. */
  buddy?: { cheers: number; won: boolean; who?: CharacterId };
  /** The message of the moment, shown at the end of the band under the bar. */
  callout?: React.ReactNode;
}

/**
 * The stumbles the run still forgives, as clovers in the band under the bar (D-165): one for each chance, the ones
 * used up pale, red when one is left. In the band rather than as a chip of the bar, so the bar keeps its keys in view
 * on a phone. Where the band has no room left (a phone on its side, with the combo and powers), one clover and its number.
 */
function Chances({ t, lives, max }: { t: RunnerStrings; lives: number; max: number }) {
  if (max <= 1) return null;
  return (
    <span role="img" aria-label={t.hud.chances(lives)} data-chances={lives}
      className={cn('inline-flex h-10 shrink-0 items-center gap-0.5 rounded-full px-2.5 [&_svg]:size-5 [&_svg]:stroke-[2.5]', lives <= 1 ? 'bg-danger-soft text-danger-text' : 'bg-muted text-green-600 dark:text-green-400')}>
      {Array.from({ length: max }, (_, i) => <Clover key={i} aria-hidden className={cn(i >= lives && 'opacity-30', i > 0 && 'group-data-stack/band:hidden')} />)}
      <span aria-hidden className="hidden text-body font-black tabular-nums group-data-stack/band:inline">{lives}</span>
    </span>
  );
}

/**
 * The Dash's bar over the path: the shared bar (kit/Hud.tsx, D-143) with the path's readings (the time on a timed
 * path, the score; in endless what was gathered beside the best) and, in the row under it, the chances left, the
 * combo and the powers in use.
 */
export function Hud({ t, hud, fruit, still, ...bar }: HudProps) {
  return (
    <GameHud t={t} still={still} {...bar}
      progress={hud.goal}
      detail={`${t.fruit[fruit]} ${hud.fruits}`}
      chips={[...(hud.timeLeft !== null ? [timeChip(t, hud.timeLeft)] : []), scoreChip(t, hud.score)]}
      extrasLabel={t.hud.powers}
      extras={(
        <>
        {hud.maxLives > 0 && <Chances t={t} lives={hud.lives} max={hud.maxLives} />}
        <AnimatePresence initial={false} mode="popLayout">
          {hud.combo > 1 && <ComboChip key={`combo-${hud.combo}`} combo={hud.combo} label={t.combo(hud.combo)} still={still} />}
          {hud.powers.map((p) => <PowerChip key={p.kind} {...POWER_UI[p.kind]} name={t.power[p.kind].name} left={p.left} still={still} />)}
        </AnimatePresence>
        </>
      )} />
  );
}
