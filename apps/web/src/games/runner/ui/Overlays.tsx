import { useContext, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Timer, TriangleAlert } from 'lucide-react';
import { Character, ClockIcon, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import {
  ARROWS, WASD,
  GoalTile, IntroButtons, IntroFrame, IntroHeader, IntroTip, KeysHint, ResultEndless, ResultLost, ResultWon, StarRows, bestLine, endedBy,
} from '../../kit/Overlays';
import type { GameOutcome } from '../../kit/types';
import { BoostShop, ShopGame, useShopStart, type BoostOffer } from '../../kit/BoostShop';
import type { CrashCause, Difficulty, Fruit, LevelDef, Locale } from '../engine/types';
import type { RunnerStrings } from '../strings';
import { RUNNERS, type RunnerId } from '../who';

/*
 * The Dash's start and result panels: the shared panels' parts (kit/Overlays.tsx, D-143) with the path's own content
 * (the goal in metres or in things to gather, the three star rules, the two ways a run ends) and, on the start panel,
 * the choice of who runs (D-165). The pause menu, the countdown and the callout are the kit's as they are.
 */
export { Callout, Countdown, PauseMenu } from '../../kit/Overlays';

/** The keys that steer, as the start panel shows them. */
const KEY_CAPS = [ARROWS, WASD] as const;

/**
 * Who runs: the friends as big keys in a row, one of them chosen (a group of radio buttons: Tab comes to the chosen
 * one, the arrows move the choice, a tap or a click picks). The friend chosen stands on the path behind the panel and
 * greets from the panel's head.
 */
function RunnerPicker({ t, who, onPick }: { t: RunnerStrings; who: RunnerId; onPick(who: RunnerId): void }) {
  const id = useId();
  const keys = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const to = (i + step + RUNNERS.length) % RUNNERS.length;
    onPick(RUNNERS[to]!);
    keys.current[to]?.focus({ preventScroll: true });
  };
  return (
    <div className="grid gap-2">
      <p id={id} className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t.who.title}</p>
      <div role="radiogroup" aria-labelledby={id} className="grid max-w-[22rem] grid-cols-5 gap-2">
        {RUNNERS.map((r, i) => {
          const chosen = r === who;
          return (
            <button key={r} ref={(el) => { keys.current[i] = el; }} type="button" role="radio" aria-checked={chosen} aria-label={t.who.names[r]} title={t.who.names[r]}
              tabIndex={chosen ? 0 : -1} data-runner={r} onClick={() => onPick(r)} onKeyDown={(e) => onKey(e, i)}
              className={cn('grid aspect-square w-full min-w-0 cursor-pointer place-items-center rounded-2xl border-2 slab-key chosen-key mb-0',
                chosen ? '[--rim:var(--color-blue-300)] bg-info-soft' : 'bg-card hover:bg-muted')}>
              <Character who={r} pose="idle" size={48} motion={false} shadow={false} className="pointer-events-none max-sm:size-10" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface IntroProps {
  t: RunnerStrings;
  locale: Locale;
  level?: LevelDef;
  fruit: Fruit;
  difficulty?: Difficulty;
  best?: number;
  coarse: boolean;
  who: RunnerId;
  onPick(who: RunnerId): void;
  /** Endless: the boosts on sale for the run (D-174). */
  boosts?: readonly BoostOffer[];
  onStart(): void;
  onExit(): void;
  title: string;
}

/** What each star asks: on the start panel, and on the result's card for the first one missed. */
const starRules = (t: RunnerStrings, level: LevelDef, fruit: Fruit) => [t.starFinish, level.par.seconds ? t.starTime(level.par.seconds) : t.starItems(level.par.items, fruit), t.starScore(level.par.score)];

/**
 * Before the start: the path with its goal, its time limit, its tip and its star rules (in endless the difficulty and
 * the best score), and who runs. The kit's start panel, part by part, with the choice of the runner after what to do.
 */
export function Intro({ t, locale, level, fruit, difficulty, best, coarse, who, onPick, boosts, onStart, onExit, title }: IntroProps) {
  const id = useId();
  const tip = level?.tip?.[locale];
  // endless: the shop of boosts over the keys, as on every game's start panel (D-174)
  const start = useShopStart(boosts, onStart);
  const shop = useContext(ShopGame) !== null && !!boosts?.length;
  return (
    <IntroFrame labelledBy={id} describedBy={`${id}goal`} read={{ title, goals: level ? [t.goal(level.goal, fruit), ...(level.timeLimitSec ? [t.timeLimit(level.timeLimitSec)] : [])] : difficulty ? [t.difficulty[difficulty].about] : [], tip }} shop={shop} foot={<IntroButtons t={t} onStart={start} onExit={onExit} />}>
      <div className="grid gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        <IntroHeader id={id} eyebrow={level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless} badge={level?.boss ? t.boss : undefined} title={title} who={who} />
        <GoalTile id={`${id}goal`} lines={level ? [
          { icon: <TargetIcon />, text: t.goal(level.goal, fruit) },
          ...(level.timeLimitSec ? [{ icon: <ClockIcon />, text: t.timeLimit(level.timeLimitSec) }] : []),
        ] : [
          { icon: <TargetIcon />, text: difficulty ? t.difficulty[difficulty].about : null },
          { icon: <TrophyIcon />, text: bestLine(t, best ?? 0) },
        ]} />
        {tip && <IntroTip>{tip}</IntroTip>}
        {/* (who runs comes after what to do, as every game's looks do) */}
        <RunnerPicker t={t} who={who} onPick={onPick} />
      </div>
      <div className="grid gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        {level && <StarRows title={t.starsTitle} lines={starRules(t, level, fruit)} />}
        {shop && <BoostShop t={t} offers={boosts!} />}
        <KeysHint coarse={coarse} touch={t.controlsTouch} keys={t.controlsKeys} caps={KEY_CAPS} />
      </div>
    </IntroFrame>
  );
}

const CAUSE_ICON: Record<CrashCause, ReactNode> = {
  obstacle: <TriangleAlert aria-hidden />,
  time: <Timer aria-hidden />,
};

interface ResultProps {
  t: RunnerStrings;
  outcome: GameOutcome;
  level?: LevelDef;
  fruit: Fruit;
  title: string;
  best: number;
  /** Who ran: the friend who greets the result. */
  who: RunnerId;
  still: boolean;
  goal: { value: number; max: number; label: string } | null;
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
  onExit(): void;
}

export function Result({ t, outcome, level, fruit, title, best, who, still, goal, hasNext, onNext, onRetry, onExit }: ResultProps) {
  if (outcome.mode === 'adventure' && outcome.won) {
    return (
      <ResultWon t={t} title={title} boss={!!level?.boss} stars={outcome.stars} rules={level && starRules(t, level, fruit)} kept={outcome.kept} score={outcome.score} xp={outcome.xp} ms={outcome.durationMs}
        extra={{ label: t.fruit[fruit], value: outcome.foodEaten ?? 0, tone: 'green' }}
        still={still} hasNext={hasNext} onNext={onNext} onRetry={onRetry} />
    );
  }
  if (outcome.mode === 'adventure') {
    const cause: CrashCause = outcome.cause === 'time' ? 'time' : 'obstacle';
    const words = t.lost[cause];
    return (
      <ResultLost who={who} t={t} title={title} heading={words.title} icon={CAUSE_ICON[cause]} hint={words.hint} tell={`runner.${cause}`} pose={cause === 'time' ? 'surprised' : 'sad'}
        score={outcome.score} goal={goal} still={still} onRetry={onRetry} onExit={onExit} />
    );
  }
  return (
    <ResultEndless who={who} t={t} subtitle={outcome.difficulty ? `${t.modes.endless} · ${t.difficulty[outcome.difficulty].name}` : undefined} why={endedBy(t.lost, outcome.cause)}
      stars={outcome.stars} score={outcome.score} xp={outcome.xp} newBest={!!outcome.newBest} best={best} still={still}
      onRetry={onRetry} onExit={onExit} />
  );
}
