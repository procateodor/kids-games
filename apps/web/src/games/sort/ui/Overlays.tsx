import type { ReactNode } from 'react';
import { Footprints, Timer } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import type { BoostOffer } from '../../kit/BoostShop';
import { Sign } from '../../kit/signs';
import type { GameOutcome } from '../../kit/types';
import type { Difficulty, LevelDef, Limits, Locale, LoseCause } from '../engine/types';
import type { SortStrings } from '../strings';

/*
 * The Baskets' start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the puzzle's own content (how
 * many baskets to fill, the count of moves and the clock where a level has them, the three star rules in moves, the
 * two ways a run ends). The pause menu, the countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that play, as the start panel shows them: the arrows pick a basket, Enter lifts and puts down. */
const KEY_CAPS = [['←', '→'], ['Enter']] as const;

interface IntroProps {
  t: SortStrings;
  locale: Locale;
  level?: LevelDef;
  difficulty?: Difficulty;
  /** How many baskets there are to fill, and the puzzle's limits (from its par). */
  baskets: number;
  limits: Limits;
  best?: number;
  coarse: boolean;
  /** Endless: the boosts on sale for the run (D-174). */
  boosts?: readonly BoostOffer[];
  onStart(): void;
  onExit(): void;
  title: string;
}

/** What each star asks: on the start panel, and on the result's card for the first one missed. */
const starRules = (t: SortStrings, limits: Limits) => [t.starFill, t.starMoves(limits.two), t.starBest(limits.three)];

/** Before the start: the puzzle with its goal, its limits, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, locale, level, difficulty, baskets, limits, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(baskets) },
        ...(limits.moveLimit ? [{ icon: <Sign icon={Footprints} of="moves" />, text: t.moveLimit(limits.moveLimit) }] : []),
        ...(limits.timeLimitMs ? [{ icon: <ClockIcon />, text: t.timeLimit(limits.timeLimitMs / 1000) }] : []),
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
      ]}
      tip={level?.tip?.[locale]}
      stars={level && starRules(t, limits)}
      coarse={coarse}
      who="oac"
      controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
      boosts={boosts}
      onStart={onStart}
      onExit={onExit}
    />
  );
}

const CAUSE_ICON: Record<LoseCause, ReactNode> = {
  time: <Timer aria-hidden />,
  moves: <Footprints aria-hidden />,
};

interface ResultProps {
  t: SortStrings;
  outcome: GameOutcome;
  level?: LevelDef;
  limits: Limits;
  title: string;
  best: number;
  still: boolean;
  goal: { value: number; max: number; label: string };
  moves: number;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

export function Result({ t, outcome, level, limits, title, best, still, goal, moves, hasNext, onNext, onRetry, onExit }: ResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return (
      <ResultWon t={t} title={title} boss={!!level?.boss} stars={outcome.stars} rules={level && starRules(t, limits)} kept={outcome.kept} score={outcome.score} xp={outcome.xp}
        extra={{ label: t.stats.moves, value: moves, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: LoseCause = outcome.cause === 'time' ? 'time' : 'moves';
    const words = t.lost[cause];
    return (
      <ResultLost who="oac" t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`sort.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless who="oac" t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
