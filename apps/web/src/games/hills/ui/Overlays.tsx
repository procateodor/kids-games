import type { ReactNode } from 'react';
import { Timer } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import type { GameOutcome } from '../../kit/types';
import { BoostIcon, type BoostOffer } from '../../kit/BoostShop';
import { hasSprings } from '../engine/config';
import type { CrashCause, Difficulty, LevelDef, Locale } from '../engine/types';
import { HowSprings, SpringSign } from './Springs';
import type { HillsStrings } from '../strings';

/*
 * The Hills' start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the drive's own content (the
 * goal in metres, acorns, jumps or points, the three star rules, the two ways a drive ends). The pause menu, the
 * countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that are the pedals, as the start panel shows them. */
const KEY_CAPS = [['←', '→'], ['A', 'D']] as const;

interface IntroProps {
  /** How many bumps this try forgives. */
  chances: number;
  t: HillsStrings;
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
const starRules = (t: HillsStrings, level: LevelDef) => [t.starFinish, level.par.score ? t.starScore(level.par.score) : t.starUpright, t.starTime(level.par.seconds)];

/** Before the start: the drive with its goal, its time limit, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, chances, locale, level, seconds, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  const met = level?.unit === 2 && level.index === 3;
  const springs = !level || hasSprings(level);
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        // (where the springs are met, their pictures stand by the goal: the short card of a first start shows that line alone)
        met ? { icon: <TargetIcon />, text: <>{t.goal(level.goal)}<HowSprings /></>, say: t.goal(level.goal) } : { icon: <TargetIcon />, text: t.goal(level.goal) },
        ...(seconds ? [{ icon: <ClockIcon />, text: t.timeLimit(seconds) }] : []),
        { icon: <BoostIcon kind="chance" />, text: t.easier.start(chances) },
        ...(springs ? [{ icon: <SpringSign n={2} />, text: t.spring.how }, ...(met ? [] : [{ icon: null, text: <HowSprings /> }])] : []),
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
        ...(springs ? [{ icon: <SpringSign n={2} />, text: t.spring.how }, { icon: null, text: <HowSprings /> }] : []),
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

/** A car on its roof, small: the sign of a drive that ended wheels up. */
function FlipSign() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M2.5 10.5c0-1 .8-1.800 1.800-1.800h15.400c1 0 1.800.8 1.800 1.800v3.200c0 .7-.4 1.200-1 1.400l-2.300.7-1.500 3.200c-.3.600-.9 1-1.600 1H9.200c-.8 0-1.500-.5-1.700-1.300l-.9-2.900-3-.7c-.7-.200-1.100-.700-1.100-1.400z" fill="currentColor" />
      <circle cx="7" cy="7" r="3" fill="currentColor" />
      <circle cx="17" cy="7" r="3" fill="currentColor" />
    </svg>
  );
}

const CAUSE_ICON: Record<CrashCause, ReactNode> = {
  flip: <FlipSign />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: HillsStrings;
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
        extra={{ label: t.stats.acorns, value: outcome.foodEaten ?? 0, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: CrashCause = outcome.cause === 'time' ? 'time' : 'flip';
    const words = t.lost[cause];
    return (
      <ResultLost t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`hills.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
