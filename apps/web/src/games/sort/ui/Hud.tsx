import { Footprints } from 'lucide-react';
import { StarIcon, cn, wholeCount, type CharacterId } from '@poiana/ui';
import { Hud as GameHud, timeChip, type HudChip } from '../../kit/Hud';
import { Sign } from '../../kit/signs';
import type { SortStrings } from '../strings';

export interface HudState {
  score: number;
  /** Baskets done of the baskets to fill. */
  goal: { value: number; max: number; label: string };
  moves: number;
  /** Moves left under the limit, or null when the puzzle is not counted. */
  movesLeft: number | null;
  /** Seconds left on the clock, or null. */
  timeLeft: number | null;
  /** The moves left for three stars and for two (null: out of reach by now), in the adventure; or null. */
  targets: { three: number | null; two: number | null } | null;
  /** Endless: which puzzle of the run. */
  puzzle: number;
}

export const EMPTY_HUD: HudState = { score: 0, goal: { value: 0, max: 0, label: '' }, moves: 0, movesLeft: null, timeLeft: null, targets: null, puzzle: 1 };

export function sameHud(a: HudState, b: HudState): boolean {
  return a.score === b.score && a.moves === b.moves && a.movesLeft === b.movesLeft && a.timeLeft === b.timeLeft && a.puzzle === b.puzzle
    && a.goal.value === b.goal.value && a.goal.max === b.goal.max && a.targets?.three === b.targets?.three && a.targets?.two === b.targets?.two;
}

interface HudProps {
  t: SortStrings;
  hud: HudState;
  title: string;
  endless: boolean;
  hearts?: number;
  best?: number;
  muted: boolean;
  still: boolean;
  canPause: boolean;
  onPause(): void;
  onExit(): void;
  onToggleSound(): void;
  pauseRef?: React.Ref<HTMLButtonElement>;
  /** Oac beside the goal (he is the game's host): he hops for every basket done and celebrates once the puzzle is sorted. */
  buddy?: { cheers: number; won: boolean; who?: CharacterId };
  callout?: React.ReactNode;
}

/**
 * So many stars, in the band under the bar, and the steps left for them: the feet of the moves' own reading, one fewer
 * with every move („≤ 8” is a sign for the grown-ups). Out of reach, the stars are empty and pale, with nothing beside them.
 */
function Target({ stars, left, label }: { stars: number; left: number | null; label: string }) {
  const missed = left === null;
  return (
    <span role="img" aria-label={label} data-target={stars} data-left={left ?? 'none'} className={cn('inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-muted px-2.5 text-small font-black text-heading tabular-nums short:gap-0.5 short:px-1.5 max-[19rem]:h-[36px] max-[19rem]:gap-[4px] max-[19rem]:px-[10px] max-[19rem]:text-[18px]', missed && 'opacity-70')}>
      <span className="flex" aria-hidden>{Array.from({ length: stars }, (_, i) => <StarIcon key={i} empty={missed} className="size-3.5 short:size-3 max-[19rem]:size-[14px]" />)}</span>
      {!missed && stars > 1 && <><Footprints aria-hidden className="ml-0.5 size-4 short:ml-0 short:size-3.5 max-[19rem]:size-[16px]" /><span aria-hidden>{left}</span></>}
    </span>
  );
}

/** A reading in the band under the bar (endless: the score, the round): its word, then the number. */
function Reading({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-small font-black text-heading tabular-nums">
      <span className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase group-data-signs/band:sr-only">{label}</span>{wholeCount(value)}
    </span>
  );
}

/**
 * The Baskets' bar over the board: the shared bar (kit/Hud.tsx, D-143) with the puzzle's readings (the clock on a
 * clocked puzzle, the moves made or the moves left) and, in the band under it, what the stars ask for in moves, so a
 * child sees what can still be won while playing; in endless the score and the round stand there.
 */
export function Hud({ t, hud, endless, still, ...bar }: HudProps) {
  const low = hud.movesLeft !== null && hud.movesLeft <= 3;
  const moves: HudChip = hud.movesLeft === null
    ? { id: 'moves', icon: <Sign icon={Footprints} of="moves" />, value: hud.moves, digits: 2, ariaLabel: `${t.hud.moves}: ${hud.moves}` }
    : { id: 'moves', icon: <Sign icon={Footprints} of="moves" />, value: hud.movesLeft, digits: 2, tone: low ? 'alert' : 'plain', ariaLabel: `${t.hud.movesLeft}: ${hud.movesLeft}` };
  return (
    <GameHud t={t} still={still} {...bar}
      // (the score is no reading of the bar here, so the record is taken along from this side)
      best={bar.best && Math.max(bar.best, hud.score)}
      progress={endless ? null : hud.goal}
      // endless: the score and the round stand in the band under the bar (a third chip would push the bar's keys off a phone)
      chips={[...(hud.timeLeft !== null ? [timeChip(t, hud.timeLeft)] : []), moves]}
      extrasLabel={endless ? t.hud.score : t.hud.targets}
      extras={hud.targets ? (
        <>
          <Target stars={3} left={hud.targets.three} label={t.hud.target(3, hud.targets.three)} />
          <Target stars={2} left={hud.targets.two} label={t.hud.target(2, hud.targets.two)} />
          {/* (with both gone, the one that is always there for whoever finishes) */}
          {hud.targets.two === null && <Target stars={1} left={0} label={t.hud.target(1, 0)} />}
        </>
      ) : (
        <>
          <Reading label={t.hud.score} value={hud.score} />
          <Reading label={t.hud.round} value={hud.puzzle} />
        </>
      )} />
  );
}
