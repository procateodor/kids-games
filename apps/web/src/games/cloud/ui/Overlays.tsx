import type { ReactNode } from 'react';
import { Timer, TriangleAlert } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { SPACE, ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import type { GameOutcome } from '../../kit/types';
import { BoostIcon, type BoostOffer } from '../../kit/BoostShop';
import type { CrashCause, Difficulty, LevelDef, Locale } from '../engine/types';
import type { CloudStrings } from '../strings';

/*
 * The Little Cloud's start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the road's own content (the
 * goal in metres, raindrops, trees or points, the three star rules, the two ways a run ends). The pause menu, the
 * countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that puff, as the start panel shows them. */
const KEY_CAPS = [[SPACE], ['↑']] as const;

interface IntroProps {
  /** How many bumps this try forgives. */
  chances: number;
  t: CloudStrings;
  locale: Locale;
  level?: LevelDef;
  difficulty?: Difficulty;
  best?: number;
  coarse: boolean;
  /** Endless: the boosts on sale for the run (D-174). */
  boosts?: readonly BoostOffer[];
  onStart(): void;
  onExit(): void;
  title: string;
}

/** What each star asks: on the start panel, and on the result's card for the first one missed. */
const starRules = (t: CloudStrings, level: LevelDef) => [t.starFinish, level.par.seconds ? t.starTime(level.par.seconds) : t.starDrops(level.par.drops), t.starScore(level.par.score)];

/** Before the start: the road with its goal, its time limit, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, chances, locale, level, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(level.goal) },
        ...(level.timeLimitSec ? [{ icon: <ClockIcon />, text: t.timeLimit(level.timeLimitSec) }] : []),
        { icon: <BoostIcon kind="chance" />, text: t.easier.start(chances) },
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        ...(chances ? [{ icon: <BoostIcon kind="chance" />, text: t.easier.start(chances) }] : []),
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
      ]}
      tip={level?.tip?.[locale]}
      stars={level && starRules(t, level)}
      coarse={coarse}
      who="nori"
      controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
      boosts={boosts}
      onStart={onStart}
      onExit={onExit}
    />
  );
}

const CAUSE_ICON: Record<CrashCause, ReactNode> = {
  obstacle: <TriangleAlert aria-hidden />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: CloudStrings;
  outcome: GameOutcome;
  level?: LevelDef;
  title: string;
  best: number;
  still: boolean;
  goal: { value: number; max: number; label: string } | null;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

export function Result({ t, outcome, level, title, best, still, goal, hasNext, onNext, onRetry, onExit }: ResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return (
      <ResultWon t={t} title={title} boss={!!level?.boss} stars={outcome.stars} rules={level && starRules(t, level)} kept={outcome.kept} score={outcome.score} xp={outcome.xp} ms={outcome.durationMs}
        extra={{ label: t.stats.drops, value: outcome.foodEaten ?? 0, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: CrashCause = outcome.cause === 'time' ? 'time' : 'obstacle';
    const words = t.lost[cause];
    return (
      <ResultLost who="nori" t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`cloud.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless who="nori" t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
