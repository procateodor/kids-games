import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lightbulb, Play, RotateCcw, Zap } from 'lucide-react';
import { Badge, BoltIcon, Button, Card, Character, Confetti, Kbd, LevelCompleteCard, StarIcon, cn, type CharacterId, type LevelStat, type Pose } from '@poiana/ui';
import type { ShellStrings } from './strings';

/*
 * The panels over a game's board (D-143; drawn in D-132), shared by every game: the frame, the start panel and its
 * parts, the pause menu, the countdown, a short callout, and the three ways a run ends. A game passes its own words
 * and signs; the layout, the focus and the motion are the same everywhere.
 */

/** A panel over the board: dims what is behind and moves focus to its main key when it opens. */
export function Panel({ labelledBy, children, wide = false }: { labelledBy: string; children: ReactNode; wide?: boolean }) {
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

export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

/* ---------------- before the start ---------------- */

/** A line of a tile: its sign, then what it says. */
export interface IntroLine { icon: ReactNode; text: ReactNode }

/** The start panel's frame: wide, its parts one under another. */
export function IntroFrame({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <Panel labelledBy={labelledBy} wide>
      <Card padding="lg" className="grid gap-5 shadow-[0_8px_0_var(--card-edge)]">{children}</Card>
    </Panel>
  );
}

/** A friend beside the small line over the name (the unit and the level, or the mode), a badge when it is a challenge, and the name. */
export function IntroHeader({ id, eyebrow, badge, title, who = 'tup', pose = 'wave' }: {
  id: string; eyebrow: ReactNode; badge?: string; title: string; who?: CharacterId; pose?: Pose;
}) {
  return (
    <div className="flex items-center gap-4">
      <Character who={who} pose={pose} size={84} shadow={false} className="-my-2 -ml-2 shrink-0" />
      <div className="grid min-w-0 gap-1">
        <p className="flex flex-wrap items-center gap-2 text-caption font-extrabold tracking-[0.08em] text-brand-800 uppercase dark:text-brand-300">
          {eyebrow}
          {badge && <Badge variant="streak" size="sm"><Zap aria-hidden />{badge}</Badge>}
        </p>
        <h2 id={id} className="text-h1 font-black leading-tight text-heading">{title}</h2>
      </div>
    </div>
  );
}

/** What to do: the goal (and the time, when there is a limit), each with its own sign. */
export function GoalTile({ lines }: { lines: IntroLine[] }) {
  return (
    <ul className="grid gap-2 rounded-2xl bg-muted p-4 text-body font-extrabold text-heading [&_svg]:size-7 [&_svg]:shrink-0">
      {lines.map((l, i) => <li key={i} className="flex items-center gap-3">{l.icon}{l.text}</li>)}
    </ul>
  );
}

/** A line about what is new in the level. */
export function IntroTip({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-info-soft p-3 text-small font-bold text-info-text [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0">
      <Lightbulb aria-hidden />{children}
    </p>
  );
}

/** The stars, one line each: a star, then what it asks. */
export function StarRows({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="grid gap-2">
      <p className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</p>
      <ul className="grid gap-2.5 rounded-2xl bg-muted p-4 text-body font-bold text-heading">
        {lines.map((line) => <li key={line} className="flex items-center gap-3"><StarIcon className="size-7 shrink-0" />{line}</li>)}
      </ul>
    </div>
  );
}

/** How to steer, in one quiet line: the touch hint on a finger's screen, otherwise the keys (groups parted by a slash) and their hint. */
export function KeysHint({ coarse, touch, keys, caps }: { coarse: boolean; touch: string; keys: string; caps: readonly (readonly string[])[] }) {
  return (
    <p className="text-center text-caption font-semibold text-muted-foreground">
      {coarse ? touch : (
        <span className="inline-flex flex-wrap items-center justify-center gap-1">
          {caps.flatMap((group, g) => [
            ...(g > 0 ? [<span key={`sep-${g}`} className="mx-0.5">/</span>] : []),
            ...group.map((c) => <Kbd key={`${g}-${c}`}>{c}</Kbd>),
          ])}
          <span className="ml-1">{keys}</span>
        </span>
      )}
    </p>
  );
}

/** START (it takes the focus) beside the way out, and the steering hint under them. */
export function IntroButtons({ t, onStart, onExit, hint }: { t: ShellStrings; onStart(): void; onExit(): void; hint: ReactNode }) {
  const start = useFocusOnMount<HTMLButtonElement>();
  return (
    <div className="grid gap-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Button ref={start} size="lg" leading={<Play aria-hidden />} onClick={onStart}>{t.start}</Button>
        <Button size="lg" variant="quiet" onClick={onExit}>{t.exit}</Button>
      </div>
      {hint}
    </div>
  );
}

export interface GameIntroProps {
  t: ShellStrings;
  /** The small line over the name: the unit and the level, or the mode. */
  eyebrow: ReactNode;
  /** A challenge's badge beside it. */
  badge?: string;
  title: string;
  /** What to do, a line each with its sign. */
  goals: IntroLine[];
  /** What is new in this level. */
  tip?: string;
  /** What each star asks (adventure). */
  stars?: string[];
  coarse: boolean;
  /** How to steer: by touch, by keys, and the keys' caps in groups. */
  controls: { touch: string; keys: string; caps: readonly (readonly string[])[] };
  onStart(): void;
  onExit(): void;
}

/**
 * Before the start (redrawn in D-132): Țup beside the level's name, then the goal as one clear line with its own sign,
 * the three stars one line each (a star, then what it asks), a hint if the level has one, how to steer in
 * one quiet line, and START.
 */
export function GameIntro({ t, eyebrow, badge, title, goals, tip, stars, coarse, controls, onStart, onExit }: GameIntroProps) {
  const id = useId();
  return (
    <IntroFrame labelledBy={id}>
      <IntroHeader id={id} eyebrow={eyebrow} badge={badge} title={title} />
      <GoalTile lines={goals} />
      {tip && <IntroTip>{tip}</IntroTip>}
      {stars && <StarRows title={t.starsTitle} lines={stars} />}
      <IntroButtons t={t} onStart={onStart} onExit={onExit} hint={<KeysHint coarse={coarse} {...controls} />} />
    </IntroFrame>
  );
}

/* ---------------- paused ---------------- */

export function PauseMenu({ t, onResume, onRestart, onExit }: { t: ShellStrings; onResume(): void; onRestart(): void; onExit(): void }) {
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

export function Countdown({ n, t, still }: { n: number; t: ShellStrings; still: boolean }) {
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

export type CalloutTone = 'gold' | 'danger' | 'info' | 'super';

export function Callout({ text, tone, id }: { text: string; tone: CalloutTone; id: number }) {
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

/** One number of a result: its name over the value. */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-0.5 rounded-2xl bg-muted px-2 py-3">
      <dt className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{label}</dt>
      <dd className="text-h2 font-black text-heading tabular-nums">{value}</dd>
    </div>
  );
}

export interface ResultWonProps {
  t: ShellStrings;
  /** The level's name. */
  title: string;
  /** The level was a unit's challenge. */
  boss?: boolean;
  stars: number;
  score: number;
  xp: number;
  /** A third number after the score and the XP (the card shows three). */
  extra?: LevelStat;
  still: boolean;
  /** CONTINUE opens the next level; otherwise it goes back to the map. */
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
}

/** A level won: the library's level-complete card (stars, the score, the XP and one number of the game's own). */
export function ResultWon({ t, title, boss = false, stars, score, xp, extra, still, hasNext, onNext, onRetry }: ResultWonProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  return (
    <Panel labelledBy={id}>
      <Card ref={box} padding="lg" className="shadow-[0_8px_0_var(--card-edge)]">
        <span id={id} className="sr-only">{boss ? t.wonBoss : t.won} {title}</span>
        <LevelCompleteCard
          title={boss ? t.wonBoss : t.won}
          subtitle={title}
          stars={stars}
          celebrate={!still}
          stats={[
            { label: t.stats.score, value: score, tone: 'gold' },
            { label: t.stats.xp, value: `+${xp}`, icon: <BoltIcon />, tone: 'purple' },
            ...(extra ? [extra] : []),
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

export interface ResultLostProps {
  t: ShellStrings;
  /** The level's name. */
  title: string;
  /** What happened, with its small sign, and a line of advice. */
  heading: string;
  icon: ReactNode;
  hint: string;
  /** How the friend takes it. */
  pose?: Pose;
  score: number;
  /** How far the goal got. */
  goal: { value: number; max: number; label: string } | null;
  still: boolean;
  onRetry(): void;
  onExit(): void;
}

/** A level lost: the friend takes it to heart for a moment; the cause keeps its small sign beside the words. */
export function ResultLost({ t, title, heading, icon, hint, pose = 'sad', score, goal, still, onRetry, onExit }: ResultLostProps) {
  const id = useId();
  const retry = useFocusOnMount<HTMLButtonElement>();
  return (
    <Panel labelledBy={id}>
      <Card padding="lg" className="grid justify-items-center gap-4 text-center shadow-[0_8px_0_var(--card-edge)]">
        <Character who="tup" pose={pose} size={104} motion={!still} className="-my-2" />
        <div className="grid gap-1">
          <h2 id={id} className="flex items-center justify-center gap-2 text-h1 font-black text-heading [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:text-danger-text">{icon}{heading}</h2>
          <p className="text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{title}</p>
          <p className="text-body text-muted-foreground">{hint}</p>
        </div>
        <dl className="grid w-full grid-cols-2 gap-3">
          <Stat label={t.stats.score} value={score} />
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

export interface ResultEndlessProps {
  t: ShellStrings;
  /** The small line under the heading: the mode and the difficulty. */
  subtitle?: string;
  stars: number;
  score: number;
  xp: number;
  /** The score beat the best so far. */
  newBest: boolean;
  /** The best before this run. */
  best: number;
  still: boolean;
  onRetry(): void;
  onExit(): void;
}

/** An endless run over: the friend, the three stars landing one by one, the score beside the record and the XP. */
export function ResultEndless({ t, subtitle, stars, score, xp, newBest, best, still, onRetry, onExit }: ResultEndlessProps) {
  const id = useId();
  const again = useFocusOnMount<HTMLButtonElement>();
  const record = Math.max(best, score);
  return (
    <Panel labelledBy={id}>
      <Card padding="lg" className="relative grid justify-items-center gap-4 text-center shadow-[0_8px_0_var(--card-edge)]">
        {newBest && !still && <Confetti fire={1} className="top-16 bottom-auto h-0" />}
        <Character who="tup" pose={newBest ? 'celebrate' : stars > 0 ? 'cheer' : 'wave'} size={96} motion={!still} className="-mt-2 -mb-3" />
        <div className="flex items-end gap-2" role="img" aria-label={`${stars} / 3`}>
          {[0, 1, 2].map((i) => (
            <motion.span key={i} initial={still ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }}
              transition={still ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 17, delay: 0.15 + i * 0.15 }}
              className={cn(i === 1 && '-translate-y-2')}>
              <StarIcon empty={i >= stars} className={i === 1 ? 'size-16' : 'size-12'} />
            </motion.span>
          ))}
        </div>
        <div className="grid gap-1">
          <h2 id={id} className={cn('text-display font-black', newBest ? 'text-gold-600 dark:text-gold-500' : 'text-heading')}>
            {newBest ? t.newBest : t.endlessOver}
          </h2>
          {subtitle && <p className="text-small font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{subtitle}</p>}
        </div>
        <dl className="grid w-full grid-cols-3 gap-3">
          <Stat label={t.stats.score} value={score} />
          <Stat label={t.stats.best} value={record} />
          <Stat label={t.stats.xp} value={`+${xp}`} />
        </dl>
        <div className="grid w-full gap-2">
          <Button ref={again} size="lg" leading={<RotateCcw aria-hidden />} onClick={onRetry}>{t.playAgain}</Button>
          <Button size="lg" variant="quiet" onClick={onExit}>{t.exit}</Button>
        </div>
      </Card>
    </Panel>
  );
}
