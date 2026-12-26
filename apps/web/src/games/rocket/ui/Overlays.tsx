import type { ReactNode } from 'react';
import { Timer } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import type { GameOutcome } from '../../kit/types';
import type { BoostOffer } from '../../kit/BoostShop';
import type { CrashCause, Difficulty, LevelDef, Locale } from '../engine/types';
import type { RocketStrings } from '../strings';

/*
 * The Rocket's start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the flight's own content
 * (the goal in metres, fireflies, rings or points, the three star rules, the two ways a flight ends). The pause menu,
 * the countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that fire the thrusters, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D']] as const;

interface IntroProps {
  t: RocketStrings;
  locale: Locale;
  level?: LevelDef;
  /** The seconds this try has, where there is a clock: the level's, and what help adds to them. */
  seconds?: number;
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
const starRules = (t: RocketStrings, level: LevelDef) => [t.starFinish, level.par.seconds ? t.starTime(level.par.seconds) : t.starFireflies(level.par.fireflies), t.starClean];

/** Before the start: the flight with its goal, its time limit, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, locale, level, seconds, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(level.goal) },
        ...(seconds ? [{ icon: <ClockIcon />, text: t.timeLimit(seconds) }] : []),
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

/** A burr, as the sky draws it, small: the sign of a flight that met one. */
function BurrSign() {
  const spikes = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const d = i % 2 ? 7.4 : 11.4;
    return `${(12 + Math.cos(a) * d).toFixed(2)} ${(12 + Math.sin(a) * d).toFixed(2)}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <polygon points={spikes} fill="currentColor" />
    </svg>
  );
}

const CAUSE_ICON: Record<CrashCause, ReactNode> = {
  burr: <BurrSign />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: RocketStrings;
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
        extra={{ label: t.stats.fireflies, value: outcome.foodEaten ?? 0, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: CrashCause = outcome.cause === 'time' ? 'time' : 'burr';
    const words = t.lost[cause];
    return (
      <ResultLost t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`rocket.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
