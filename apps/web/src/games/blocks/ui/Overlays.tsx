import type { ReactNode } from 'react';
import { Grid3x3, Sprout } from 'lucide-react';
import { TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { ARROWS, ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import type { BoostOffer } from '../../kit/BoostShop';
import { Sign } from '../../kit/signs';
import type { GameOutcome } from '../../kit/types';
import { weedsOf } from '../engine/levels';
import type { Difficulty, LevelDef, Locale, LostCause } from '../engine/types';
import type { BlocksStrings } from '../strings';
import { SunCard } from './SunCard';

/*
 * Patches' start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the garden's own content (the
 * goal in beds, weeds or points, the patches a level allows, the three star rules, the two ways a run ends). The pause
 * menu, the countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys, as the start panel shows them: a patch's number, the arrows that move it, the key that plants it. */
const KEY_CAPS = [['1', '2', '3'], ARROWS, ['Enter']] as const;

interface IntroProps {
  t: BlocksStrings;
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
const starRules = (t: BlocksStrings, level: LevelDef) => [t.starFinish, t.starPatches(level.par.patches), level.par.chain !== undefined ? t.starChain(level.par.chain) : t.starScore(level.par.score ?? 0)];

/** The levels whose card shows the sunflower: the rest of the unit that teaches it, and every plot where one already stands. */
const FIRST_SUN = 'u1-4';
export const showsSun = (l: LevelDef) => !!l.sun && (l.unit === 1 || !!l.plot?.some((line) => line.includes('s')));

/** Before the start: the plot with its goal, the patches it allows, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, locale, level, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(level.goal, weedsOf(level)) },
        ...(level.budget ? [{ icon: <Sign icon={Sprout} of="moves" />, text: t.budget(level.budget) }] : []),
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
      ]}
      tip={level?.tip?.[locale]}
      stars={level && starRules(t, level)}
      coarse={coarse}
      who="ilinca"
      controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
      boosts={boosts}
      extra={(level ? showsSun(level) : true) && <SunCard t={t} lesson={level?.id === FIRST_SUN} />}
      onStart={onStart}
      onExit={onExit}
    />
  );
}

const CAUSE_ICON: Record<LostCause, ReactNode> = {
  stuck: <Grid3x3 aria-hidden />,
  budget: <Sprout aria-hidden />,
};

interface ResultProps {
  t: BlocksStrings;
  outcome: GameOutcome;
  level?: LevelDef;
  title: string;
  best: number;
  beds: number;
  still: boolean;
  goal: { value: number; max: number; label: string } | null;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

export function Result({ t, outcome, level, title, best, beds, still, goal, hasNext, onNext, onRetry, onExit }: ResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return (
      <ResultWon t={t} title={title} boss={!!level?.boss} stars={outcome.stars} rules={level && starRules(t, level)} kept={outcome.kept} score={outcome.score} xp={outcome.xp}
        extra={{ label: t.stats.beds, value: beds, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: LostCause = outcome.cause === 'budget' ? 'budget' : 'stuck';
    const words = t.lost[cause];
    return (
      <ResultLost who="ilinca" t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`blocks.${cause}`} pose={cause === 'budget' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless who="ilinca" t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
