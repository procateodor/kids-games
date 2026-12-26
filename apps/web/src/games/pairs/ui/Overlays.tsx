import type { ReactNode } from 'react';
import { ArrowLeftRight, Hand, Timer } from 'lucide-react';
import { ClockIcon, TargetIcon, TrophyIcon } from '@poiana/ui';
import { GameIntro } from '../../kit/GameIntro';
import { ARROWS, SPACE, ResultEndless, ResultLost, ResultWon, bestLine, endedBy } from '../../kit/Overlays';
import { Sign } from '../../kit/signs';
import type { GameOutcome } from '../../kit/types';
import type { BoostOffer } from '../../kit/BoostShop';
import type { Difficulty, LevelDef, Locale, LoseCause } from '../engine/types';
import type { PairsStrings } from '../strings';

/*
 * Pairs' start and result panels: the shared panels (kit/Overlays.tsx, D-143) with the table's own content (how many
 * pairs and of what kind, the tries, the clock, the trade of places; the three star rules; the two ways a level is
 * lost). The pause menu, the countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys, as the start panel shows them: the arrows as the cross they make, then the two that turn a card. */
const KEY_CAPS = [ARROWS, ['Enter'], [SPACE]] as const;

interface IntroProps {
  t: PairsStrings;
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
const starRules = (t: PairsStrings, level: LevelDef) => [t.starPairs, t.starMistakes(level.par.two), t.starMistakes(level.par.three)];

/** Before the start: the board with what it asks, its tip and its star rules; in endless the difficulty and the best score. */
export function Intro({ t, locale, level, difficulty, best, coarse, boosts, onStart, onExit, title }: IntroProps) {
  return (
    <GameIntro
      t={t}
      eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
      badge={level?.boss ? t.boss : undefined}
      title={title}
      goals={level ? [
        { icon: <TargetIcon />, text: t.goal(level.board) },
        ...(level.turnLimit ? [{ icon: <Sign icon={Hand} of="moves" />, text: t.turnLimit(level.turnLimit) }] : []),
        ...(level.timeLimitSec ? [{ icon: <ClockIcon />, text: t.timeLimit(level.timeLimitSec) }] : []),
        ...(level.swapEverySec ? [{ icon: <Sign icon={ArrowLeftRight} of="news" />, text: t.swaps }] : []),
      ] : [
        { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
        { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
      ]}
      tip={level?.tip?.[locale]}
      stars={level && starRules(t, level)}
      coarse={coarse}
      who="mimi"
      controls={{ touch: t.controlsTouch, keys: t.controlsKeys, caps: KEY_CAPS }}
      boosts={boosts}
      onStart={onStart}
      onExit={onExit}
    />
  );
}

const CAUSE_ICON: Record<Exclude<LoseCause, 'mistakes'>, ReactNode> = {
  turns: <Hand aria-hidden />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: PairsStrings;
  outcome: GameOutcome;
  level?: LevelDef;
  title: string;
  best: number;
  still: boolean;
  goal: { value: number; max: number; label: string } | null;
  mistakes: number;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

export function Result({ t, outcome, level, title, best, still, goal, mistakes, hasNext, onNext, onRetry, onExit }: ResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return (
      <ResultWon t={t} title={title} boss={!!level?.boss} stars={outcome.stars} rules={level && starRules(t, level)} kept={outcome.kept} score={outcome.score} xp={outcome.xp}
        extra={{ label: t.stats.mistakes, value: mistakes, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause = outcome.cause === 'time' ? 'time' : 'turns';
    const words = t.lost[cause];
    return (
      <ResultLost who="mimi" t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`pairs.${cause}`} pose={cause === 'time' ? 'surprised' : 'think'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless who="mimi" t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
