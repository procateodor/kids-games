import type { ReactNode } from 'react';
import { Ghost, Skull, Timer, Zap } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro, ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import { BoostIcon, type BoostOffer } from '../../kit/BoostShop';
import type { CrashCause, Difficulty, LevelDef, Locale, SnakeOutcome } from '../engine/types';
import type { SnakeStrings } from '../strings';

/*
 * Snake's start and result panels: the shared panels (kit/Overlays.tsx, D-143) with Snake's own content (the goal in
 * apples, gems or length, the three star rules, the four ways to crash). The pause menu, the countdown and the callout
 * are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that steer, as the start panel shows them. */
const KEY_CAPS = [{ up: '↑', left: '←', down: '↓', right: '→' }, { up: 'W', left: 'A', down: 'S', right: 'D' }] as const;

/* ---------------- before the start ---------------- */

interface IntroProps {
  /** How many bumps this try forgives. */
  chances: number;
  t: SnakeStrings;
  locale: Locale;
  level?: LevelDef;
  gems: number;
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
const starRules = (t: SnakeStrings, level: LevelDef) => [t.starFinish, t.starTime(level.par.timeSec), t.starScore(level.par.score)];

/** Before the start: the level with its goal, its time limit, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, chances, locale, level, gems, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(level.goal, gems) },
        ...(level.timeLimitSec ? [{ icon: <ClockIcon />, text: t.timeLimit(level.timeLimitSec) }] : []),
        { icon: <BoostIcon kind="chance" />, text: t.easier.start(chances) },
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
      ]}
      tip={level?.tip?.[locale]}
      stars={level && starRules(t, level)}
      coarse={coarse}
      controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
      boosts={boosts}
      onStart={onStart}
      onExit={onExit}
    />
  );
}

/* ---------------- the end of a run ---------------- */

const CAUSE_ICON: Record<CrashCause, ReactNode> = {
  wall: <Zap aria-hidden />,
  self: <Ghost aria-hidden />,
  hazard: <Skull aria-hidden />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: SnakeStrings;
  outcome: SnakeOutcome;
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
        extra={{ label: t.stats.length, value: outcome.maxLength, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause = outcome.cause ?? 'wall';
    const words = t.lost[cause];
    return (
      <ResultLost t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`snake.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
