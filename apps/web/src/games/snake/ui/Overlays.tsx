import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ghost, Lightbulb, Play, RotateCcw, Skull, Timer, Zap } from 'lucide-react';
import { Badge, BoltIcon, Button, Card, Character, ClockIcon, Confetti, Kbd, LevelCompleteCard, StarIcon, TargetIcon, TrophyIcon, cn } from '@poiana/ui';
import type { CrashCause, Difficulty, LevelDef, Locale, SnakeOutcome } from '../engine/types';
import type { SnakeStrings } from '../strings';

/** A panel over the board: dims what is behind and moves focus to its main key when it opens. */
function Panel({ labelledBy, children, wide = false }: { labelledBy: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-background/75 p-3 backdrop-blur-[3px]">
      <motion.div role="dialog" aria-labelledby={labelledBy}
        initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        className={cn('w-full', wide ? 'max-w-lg' : 'max-w-md')}>
        {children}
      </motion.div>
    </div>
  );
}

function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

/* ---------------- before the start ---------------- */

interface IntroProps {
  t: SnakeStrings;
  locale: Locale;
  level?: LevelDef;
  gems: number;
  difficulty?: Difficulty;
  best?: number;
  coarse: boolean;
  onStart(): void;
  onExit(): void;
  title: string;
}

/**
 * Before the start (redrawn in D-132): Țup beside the level's name, then the goal as one clear line with its own sign,
 * the three stars one line each (a star, then what it asks), a hint if the level has one, how to steer in
 * one quiet line, and START.
 */
export function Intro({ t, locale, level, gems, difficulty, best, coarse, onStart, onExit, title }: IntroProps) {
  const id = useId();
  const start = useFocusOnMount<HTMLButtonElement>();
  const stars = level ? [t.starFinish, t.starTime(level.par.timeSec), t.starScore(level.par.score)] : [];
  return (
    <Panel labelledBy={id} wide>
      <Card padding="lg" className="grid gap-5 shadow-[0_8px_0_var(--card-edge)]">
        <div className="flex items-center gap-4">
          <Character who="tup" pose="wave" size={84} shadow={false} className="-my-2 -ml-2 shrink-0" />
          <div className="grid min-w-0 gap-1">
            <p className="flex flex-wrap items-center gap-2 text-caption font-extrabold tracking-[0.08em] text-brand-700 uppercase dark:text-brand-300">
              {level ? <>{t.unit(level.unit)} · {t.level(level.index)}</> : t.modes.endless}
              {level?.boss && <Badge variant="streak" size="sm"><Zap aria-hidden />{t.boss}</Badge>}
            </p>
            <h2 id={id} className="text-h1 font-black leading-tight text-heading">{title}</h2>
          </div>
        </div>
        {/* what to do: the goal (and the time, when the level has a limit), each with its own sign */}
        <ul className="grid gap-2 rounded-2xl bg-muted p-4 text-body font-extrabold text-heading [&_svg]:size-7 [&_svg]:shrink-0">
          {level ? (
            <>
              <li className="flex items-center gap-3"><TargetIcon />{t.goal(level.goal, gems)}</li>
              {level.timeLimitSec && <li className="flex items-center gap-3"><ClockIcon />{t.timeLimit(level.timeLimitSec)}</li>}
            </>
          ) : (
            <>
              <li className="flex items-center gap-3"><TargetIcon />{difficulty ? t.difficulty[difficulty].about : null}</li>
              <li className="flex items-center gap-3"><TrophyIcon />{t.best(best ?? 0)}</li>
            </>
          )}
        </ul>
        {level?.tip && (
          <p className="flex items-start gap-2 rounded-2xl bg-info-soft p-3 text-small font-bold text-info-text [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0">
            <Lightbulb aria-hidden />{level.tip[locale]}
          </p>
        )}
        {level && (
          <div className="grid gap-2">
            <p className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t.starsTitle}</p>
            <ul className="grid gap-2.5 rounded-2xl bg-muted p-4 text-body font-bold text-heading">
              {stars.map((line) => <li key={line} className="flex items-center gap-3"><StarIcon className="size-7 shrink-0" />{line}</li>)}
            </ul>
          </div>
        )}
        <div className="grid gap-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <Button ref={start} size="lg" leading={<Play aria-hidden />} onClick={onStart}>{t.start}</Button>
            <Button size="lg" variant="quiet" onClick={onExit}>{t.exit}</Button>
          </div>
          <p className="text-center text-caption font-semibold text-muted-foreground">
            {coarse ? t.controlsTouch : (
              <span className="inline-flex flex-wrap items-center justify-center gap-1">
                <Kbd>←</Kbd><Kbd>↑</Kbd><Kbd>→</Kbd><Kbd>↓</Kbd><span className="mx-0.5">/</span><Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd>
                <span className="ml-1">{t.controlsKeys}</span>
              </span>
            )}
          </p>
        </div>
      </Card>
    </Panel>
  );
}

/* ---------------- paused ---------------- */

export function PauseMenu({ t, onResume, onRestart, onExit }: { t: SnakeStrings; onResume(): void; onRestart(): void; onExit(): void }) {
  const id = useId();
  const resume = useFocusOnMount<HTMLButtonElement>();
  return (
    <Panel labelledBy={id}>
      <Card padding="lg" className="grid gap-4 text-center shadow-[0_8px_0_var(--card-edge)]">
        <div className="grid gap-1">
          <h2 id={id} className="text-h1 font-black text-heading">{t.paused}</h2>
          <p className="text-body text-muted-foreground">{t.pausedHint}</p>
        </div>
        <div className="grid gap-2">
          <Button ref={resume} size="lg" leading={<Play aria-hidden />} onClick={onResume}>{t.resume}</Button>
          <Button size="lg" variant="quiet" leading={<RotateCcw aria-hidden />} onClick={onRestart}>{t.restart}</Button>
          <Button size="lg" variant="ghost" onClick={onExit}>{t.exit}</Button>
        </div>
      </Card>
    </Panel>
  );
}

/* ---------------- 3, 2, 1 ---------------- */

export function Countdown({ n, t, still }: { n: number; t: SnakeStrings; still: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center" aria-hidden>
      <AnimatePresence mode="popLayout">
        <motion.span key={n}
          initial={still ? { opacity: 0 } : { scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={still ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
          transition={still ? { duration: 0.12 } : { type: 'spring', stiffness: 380, damping: 18 }}
          className="font-heading text-[clamp(4rem,14vmin,8rem)] font-black text-brand-600 [-webkit-text-stroke:4px_var(--card)] [paint-order:stroke_fill] drop-shadow-[0_6px_0_var(--card-edge)] dark:text-brand-300">
          {n > 0 ? n : t.go}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/* ---------------- a short message over the board ---------------- */

export function Callout({ text, tone, id }: { text: string; tone: 'gold' | 'danger' | 'info' | 'super'; id: number }) {
  const paint = { gold: 'bg-gold-500 text-gold-800 shadow-[0_4px_0_var(--color-gold-600)]', danger: 'bg-red-500 text-white shadow-[0_4px_0_var(--color-red-700)]', info: 'bg-blue-600 text-white shadow-[0_4px_0_var(--color-blue-800)]', super: 'bg-purple-600 text-white shadow-[0_4px_0_var(--color-purple-700)]' }[tone];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 grid justify-items-center" aria-hidden>
      <AnimatePresence>
        <motion.span key={id} initial={{ y: -16, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 24 }}
          className={cn('col-start-1 row-start-1 rounded-full px-4 py-1.5 text-body font-black tracking-wide uppercase', paint)}>
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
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

export function Result(p: ResultProps) {
  if (p.outcome.mode === 'adventure' && p.outcome.won) return <Won {...p} />;
  if (p.outcome.mode === 'adventure') return <Lost {...p} />;
  return <EndlessOver {...p} />;
}

function Won({ t, outcome, level, title, still, hasNext, onNext, onRetry }: ResultProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  return (
    <Panel labelledBy={id}>
      <Card ref={box} padding="lg" className="shadow-[0_8px_0_var(--card-edge)]">
        <span id={id} className="sr-only">{level?.boss ? t.wonBoss : t.won} {title}</span>
        <LevelCompleteCard
          title={level?.boss ? t.wonBoss : t.won}
          subtitle={title}
          stars={outcome.stars}
          celebrate={!still}
          stats={[
            { label: t.stats.score, value: outcome.score, tone: 'gold' },
            { label: t.stats.xp, value: `+${outcome.xp}`, icon: <BoltIcon />, tone: 'purple' },
            { label: t.stats.length, value: outcome.maxLength, tone: 'green' },
          ]}
          onContinue={onNext}
          continueLabel={hasNext ? t.next : t.backToMap}
          onReplay={onRetry}
          replayLabel={t.playAgain}
        />
      </Card>
    </Panel>
  );
}

function Lost({ t, outcome, title, goal, still, onRetry, onExit }: ResultProps) {
  const id = useId();
  const retry = useFocusOnMount<HTMLButtonElement>();
  const cause = outcome.cause ?? 'wall';
  const words = t.lost[cause];
  return (
    <Panel labelledBy={id}>
      <Card padding="lg" className="grid justify-items-center gap-4 text-center shadow-[0_8px_0_var(--card-edge)]">
        {/* Țup takes it to heart for a moment; the cause keeps its small sign beside the words */}
        <Character who="tup" pose={cause === 'time' ? 'surprised' : 'sad'} size={104} motion={!still} className="-my-2" />
        <div className="grid gap-1">
          <h2 id={id} className="flex items-center justify-center gap-2 text-h1 font-black text-heading [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:text-danger-text">{CAUSE_ICON[cause]}{words.title}</h2>
          <p className="text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</p>
          <p className="text-body text-muted-foreground">{words.hint}</p>
        </div>
        <dl className="grid w-full grid-cols-2 gap-3">
          <Stat label={t.stats.score} value={outcome.score} />
          {goal && <Stat label={goal.label} value={`${goal.value} / ${goal.max}`} />}
        </dl>
        <div className="grid w-full gap-2">
          <Button ref={retry} size="lg" leading={<RotateCcw aria-hidden />} onClick={onRetry}>{t.retry}</Button>
          <Button size="lg" variant="quiet" onClick={onExit}>{t.backToMap}</Button>
        </div>
      </Card>
    </Panel>
  );
}

function EndlessOver({ t, outcome, best, still, onRetry, onExit }: ResultProps) {
  const id = useId();
  const again = useFocusOnMount<HTMLButtonElement>();
  const record = Math.max(best, outcome.score);
  return (
    <Panel labelledBy={id}>
      <Card padding="lg" className="relative grid justify-items-center gap-4 text-center shadow-[0_8px_0_var(--card-edge)]">
        {outcome.newBest && !still && <Confetti fire={1} className="top-16 bottom-auto h-0" />}
        <Character who="tup" pose={outcome.newBest ? 'celebrate' : outcome.stars > 0 ? 'cheer' : 'wave'} size={96} motion={!still} className="-mt-2 -mb-3" />
        <div className="flex items-end gap-2" role="img" aria-label={`${outcome.stars} / 3`}>
          {[0, 1, 2].map((i) => (
            <motion.span key={i} initial={still ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }}
              transition={still ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 17, delay: 0.15 + i * 0.15 }}
              className={cn(i === 1 && '-translate-y-2')}>
              <StarIcon empty={i >= outcome.stars} className={i === 1 ? 'size-16' : 'size-12'} />
            </motion.span>
          ))}
        </div>
        <div className="grid gap-1">
          <h2 id={id} className={cn('text-display font-black', outcome.newBest ? 'text-gold-600 dark:text-gold-500' : 'text-heading')}>
            {outcome.newBest ? t.newBest : t.endlessOver}
          </h2>
          {outcome.difficulty && <p className="text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t.modes.endless} · {t.difficulty[outcome.difficulty].name}</p>}
        </div>
        <dl className="grid w-full grid-cols-3 gap-3">
          <Stat label={t.stats.score} value={outcome.score} />
          <Stat label={t.stats.best} value={record} />
          <Stat label={t.stats.xp} value={`+${outcome.xp}`} />
        </dl>
        <div className="grid w-full gap-2">
          <Button ref={again} size="lg" leading={<RotateCcw aria-hidden />} onClick={onRetry}>{t.playAgain}</Button>
          <Button size="lg" variant="quiet" onClick={onExit}>{t.exit}</Button>
        </div>
      </Card>
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-0.5 rounded-2xl bg-muted px-2 py-3">
      <dt className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{label}</dt>
      <dd className="text-h2 font-black text-heading tabular-nums">{value}</dd>
    </div>
  );
}
