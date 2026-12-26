import { AnimatePresence } from 'motion/react';
import { CircleX, Hand, Timer } from 'lucide-react';
import type { CharacterId } from '@poiana/ui';
import { ComboChip, Hud as GameHud, PowerChip, scoreChip, timeChip, type HudChip, type PowerLook } from '../../kit/Hud';
import { MAX_MULTIPLIER } from '../engine/game';
import type { PairsStrings } from '../strings';

export interface HudState {
  score: number;
  goal: { value: number; max: number; label: string } | null;
  mistakes: number;
  /** Calm endless: how many mistakes end the run (0: no such end). */
  budget: number;
  /** Pairs in a row with no mistake between them. */
  streak: number;
  /** Seconds left where a clock runs, tries left where they are counted; null otherwise. */
  timeLeft: number | null;
  /** The most the clock can hold, in seconds (endless: what the ring round the clock's sign is measured against). */
  timeMax: number;
  turnsLeft: number | null;
}

export const EMPTY_HUD: HudState = { score: 0, goal: null, mistakes: 0, budget: 0, streak: 0, timeLeft: null, timeMax: 0, turnsLeft: null };

export function sameHud(a: HudState, b: HudState): boolean {
  return a.score === b.score && a.mistakes === b.mistakes && a.budget === b.budget && a.streak === b.streak && a.timeLeft === b.timeLeft
    && a.timeMax === b.timeMax && a.turnsLeft === b.turnsLeft && (a.goal?.value ?? -1) === (b.goal?.value ?? -1) && (a.goal?.max ?? -1) === (b.goal?.max ?? -1);
}

interface HudProps {
  t: PairsStrings;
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
  /** Mimi beside the goal (she is the game's host): she hops for every pair found and celebrates a finished level. */
  buddy?: { cheers: number; won: boolean; who?: CharacterId };
  /** The message of the moment, shown at the end of the band under the bar. */
  callout?: React.ReactNode;
}

/** The pills of what ends an endless run: the clock in blue, the mistakes allowed in red (full class names, for Tailwind). */
const CLOCK_LOOK: PowerLook = { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' };
const MISTAKES_LOOK: PowerLook = { text: 'text-red-600 dark:text-red-500', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' };

/**
 * Pairs' bar over the table: the shared bar (kit/Hud.tsx, D-143) with the table's readings. A level shows in the bar
 * what its stars and its end depend on: the clock where one runs, the tries left where they are counted, and the
 * mistakes. Endless shows the score in the bar, as every game's endless does (D-163: a second chip there left a phone's
 * bar too narrow for its keys), and what ends the run in the band under it, as a pill whose ring empties: the clock,
 * or on calm the mistakes still allowed. The band keeps its height, so nothing under it moves. After it, the row of pairs.
 */
export function Hud({ t, hud, still, ...bar }: HudProps) {
  const level = hud.goal !== null;
  // a mistake's sign is red, so it is never taken for the bar's own X (leave) at the other end of the line
  const cross = <CircleX aria-hidden className="size-6! text-danger-text" />;
  const chips: HudChip[] = level ? [
    ...(hud.timeLeft !== null ? [timeChip(t, hud.timeLeft)] : []),
    ...(hud.turnsLeft !== null ? [{ id: 'turns', icon: <Hand aria-hidden className="size-5!" />, value: hud.turnsLeft, digits: 2, tone: hud.turnsLeft <= 3 ? 'alert' : 'plain', ariaLabel: t.hud.turnsLeft(hud.turnsLeft) } satisfies HudChip] : []),
    { id: 'mistakes', icon: cross, value: hud.mistakes, digits: 2, ariaLabel: t.hud.mistakes(hud.mistakes) },
  ] : [scoreChip(t, hud.score)];
  const step = Math.min(MAX_MULTIPLIER, hud.streak);
  return (
    <GameHud t={t} still={still} {...bar}
      progress={hud.goal}
      chips={chips}
      extrasLabel={t.hud.band}
      extras={(
        <AnimatePresence initial={false} mode="popLayout">
          {!level && hud.timeLeft !== null && (
            <PowerChip key="clock" icon={<Timer aria-hidden />} name={t.hud.clock(hud.timeLeft)} left={hud.timeMax ? Math.min(1, hud.timeLeft / hud.timeMax) : 1} still={still} look={CLOCK_LOOK} />
          )}
          {!level && hud.budget > 0 && (
            <PowerChip key="mistakes" icon={<CircleX aria-hidden />} word={t.hud.mistakesWord} name={t.hud.mistakesOf(hud.mistakes, hud.budget)} left={Math.max(0, (hud.budget - hud.mistakes) / hud.budget)} still={still} look={MISTAKES_LOOK} />
          )}
          {step > 1 && <ComboChip key={`row-${step}`} combo={step} label={t.streak(step)} still={still} />}
        </AnimatePresence>
      )} />
  );
}
