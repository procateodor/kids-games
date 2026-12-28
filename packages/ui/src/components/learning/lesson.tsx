import * as React from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Check, Lightbulb, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { StarIcon } from './art';
import { Confetti } from './celebrate';
import { ProgressBar } from './progress-bar';
import { ANSWER_PAINT, INSTANT, SPRING_POP, type Tone } from './tones';

/* ---------- PictureChoice and PictureChoiceGrid ---------- */

export type PictureChoiceState = 'idle' | 'selected' | 'correct' | 'not-yet' | 'disabled';

export interface PictureChoiceProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  state?: PictureChoiceState;
  /** The picture (an SVG). */
  picture?: React.ReactNode;
  label: React.ReactNode;
  /** The keyboard number shown in the corner. */
  hint?: number;
}

/** A picture choice card: a pressable slab with a picture, a word and its keyboard number; selected (blue), correct (green), not yet (soft red, shakes), disabled. */
export const PictureChoice = React.forwardRef<HTMLButtonElement, PictureChoiceProps>(function PictureChoice({ state = 'idle', picture, label, hint, className, disabled, ...props }, ref) {
  const paint = state === 'disabled' ? 'idle' : state;
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={state === 'selected' || state === 'correct' || state === 'not-yet'}
      data-slot="picture-choice"
      data-state={state}
      disabled={state === 'disabled' || disabled}
      className={cn(
        'pressable relative grid min-h-36 w-full select-none content-center justify-items-center gap-3 rounded-2xl border-2 border-(--edge) p-4 text-center',
        ANSWER_PAINT[paint],
        state === 'not-yet' && 'animate-shake',
        className,
      )}
      {...props}
    >
      {hint != null && (
        <span aria-hidden className="absolute left-2.5 top-2.5 grid size-7 place-items-center rounded-lg border-2 border-(--edge) text-caption font-extrabold text-muted-foreground">
          {hint}
        </span>
      )}
      {picture && <span aria-hidden className={cn('grid size-20 place-items-center [&>svg]:size-full', state === 'disabled' && 'opacity-50 grayscale')}>{picture}</span>}
      <span className="text-body font-bold">{label}</span>
      {state === 'correct' && <span className="sr-only">(corect)</span>}
      {state === 'not-yet' && <span className="sr-only">(încă nu)</span>}
    </button>
  );
});

export interface PictureChoiceOption {
  id: string;
  label: React.ReactNode;
  picture?: React.ReactNode;
}
export interface PictureChoiceGridProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  choices: PictureChoiceOption[];
  value: string | null;
  onValueChange: (id: string) => void;
  /** After the check: the chosen card turns green, or soft red; `correctId` also lights the right one. */
  result?: 'idle' | 'correct' | 'not-yet';
  correctId?: string;
  disabled?: boolean;
  /** Number keys 1..9 pick a card while focus is inside the grid; `global` listens on the whole page (a lesson screen). */
  shortcuts?: boolean | 'global';
  label?: string;
}

/** A radio group of choice cards with arrow keys and number shortcuts. */
export function PictureChoiceGrid({ choices, value, onValueChange, result = 'idle', correctId, disabled = false, shortcuts = true, label = 'Alege un răspuns', className, ...props }: PictureChoiceGridProps) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const locked = disabled || result !== 'idle';
  const pick = React.useCallback((i: number, focus = false) => {
    const c = choices[i];
    if (!c || locked) return;
    onValueChange(c.id);
    if (focus) refs.current[i]?.focus();
  }, [choices, locked, onValueChange]);

  React.useEffect(() => {
    if (shortcuts !== 'global') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const n = Number(e.key);
      if (n >= 1 && n <= choices.length) pick(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcuts, choices.length, pick]);

  const current = Math.max(0, choices.findIndex((c) => c.id === value));
  const onCardKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const n = Number(e.key);
    if (shortcuts === true && n >= 1 && n <= choices.length) { e.preventDefault(); pick(n - 1, true); return; }
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (step) { e.preventDefault(); pick((current + step + choices.length) % choices.length, true); }
  };
  const stateOf = (c: PictureChoiceOption): PictureChoiceState => {
    if (disabled) return 'disabled';
    if (result !== 'idle') {
      if (c.id === value) return result;
      if (correctId && c.id === correctId) return 'correct';
      return 'idle';
    }
    return c.id === value ? 'selected' : 'idle';
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-slot="picture-choice-grid"
      className={cn('grid grid-cols-2 gap-3 sm:gap-4', choices.length > 2 && 'sm:grid-cols-3', choices.length === 4 && 'sm:grid-cols-4', className)}
      {...props}
    >
      {choices.map((c, i) => (
        <PictureChoice
          key={c.id}
          ref={(el) => { refs.current[i] = el; }}
          state={stateOf(c)}
          picture={c.picture}
          label={c.label}
          hint={shortcuts ? i + 1 : undefined}
          tabIndex={i === current ? 0 : -1}
          onClick={() => pick(i)}
          onKeyDown={onCardKey}
          className={locked && !disabled ? 'pointer-events-none' : undefined}
        />
      ))}
    </div>
  );
}

/* ---------- FeedbackSheet ---------- */

export interface FeedbackSheetProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean;
  status: 'correct' | 'not-yet';
  /** Defaults: "Bravo!" / "Aproape!". */
  title?: React.ReactNode;
  /** The right answer, shown when not yet. */
  answer?: React.ReactNode;
  /** A short explanation (children). */
  children?: React.ReactNode;
  onContinue: () => void;
  continueLabel?: string;
  /** fixed to the viewport (default), contained in a relative parent, or inline (no slide; for showcases). */
  placement?: 'fixed' | 'contained' | 'inline';
  /** Move focus to CONTINUE when it opens: pass true only when the check came from the keyboard. */
  focusOnOpen?: boolean;
}

/** The sheet after a check: green "Bravo!" with an explanation, or soft red "Aproape!" with the right answer; slides up on a spring with a CONTINUE key. */
export function FeedbackSheet({ open, status, title, answer, children, onContinue, continueLabel = 'Continuă', placement = 'fixed', focusOnOpen = false, className, ...props }: FeedbackSheetProps) {
  const reduce = useReducedMotionConfig();
  const ok = status === 'correct';
  const button = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (open && focusOnOpen) requestAnimationFrame(() => button.current?.focus());
  }, [open, focusOnOpen]);
  const slide = placement !== 'inline' && !reduce;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="status"
          data-slot="feedback-sheet"
          data-status={status}
          className={cn(
            'z-40 w-full',
            placement === 'fixed' && 'fixed inset-x-0 bottom-0',
            placement === 'contained' && 'absolute inset-x-0 bottom-0',
            ok ? 'bg-success-soft' : 'bg-danger-soft',
            className,
          )}
          initial={slide ? { y: '100%' } : false}
          animate={{ y: 0 }}
          exit={slide ? { y: '100%' } : { opacity: 0 }}
          transition={slide ? { type: 'spring', stiffness: 420, damping: 36 } : INSTANT}
          {...(props as React.ComponentProps<typeof motion.div>)}
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-6">
            <div className="flex min-w-0 items-start gap-4">
              <motion.span
                className={cn('hidden size-16 shrink-0 place-items-center rounded-full bg-card sm:grid [&_svg]:size-9 [&_svg]:stroke-[3.5]', ok ? 'text-green-500' : 'text-red-500')}
                initial={slide ? { scale: 0.3 } : false}
                animate={{ scale: 1 }}
                transition={slide ? { ...SPRING_POP, delay: 0.12 } : INSTANT}
              >
                {ok ? <Check aria-hidden /> : <Lightbulb aria-hidden />}
              </motion.span>
              <div className="grid min-w-0 gap-1">
                <p className={cn('inline-flex items-center gap-2 text-h2 font-black', ok ? 'text-success-text' : 'text-danger-text')}>
                  <span className="sm:hidden [&_svg]:size-6 [&_svg]:stroke-[3.5]" aria-hidden>{ok ? <Check /> : <Lightbulb />}</span>
                  {title ?? (ok ? 'Bravo!' : 'Aproape!')}
                </p>
                {!ok && answer != null && (
                  <p className="text-body text-danger-text">
                    <span className="font-extrabold">Răspunsul corect: </span>
                    {answer}
                  </p>
                )}
                {children && <div className={cn('text-body', ok ? 'text-success-text' : 'text-danger-text')}>{children}</div>}
              </div>
            </div>
            <Button ref={button} size="lg" variant={ok ? 'primary' : 'danger'} className="w-full sm:w-auto sm:min-w-44" onClick={onContinue}>
              {continueLabel}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- CheckBar and LessonHeader ---------- */

export interface CheckBarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** CHECK stays disabled until there is an answer. */
  canCheck: boolean;
  onCheck: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Shows SKIP when given. */
  onSkip?: () => void;
  checkLabel?: string;
  skipLabel?: string;
  /** sticky to the bottom of its scroller (default) or static. */
  placement?: 'sticky' | 'static';
}

/** The lesson's bottom bar: SKIP on the left, CHECK on the right (disabled until there is an answer). */
export function CheckBar({ canCheck, onCheck, onSkip, checkLabel = 'Verifică', skipLabel = 'Sari peste', placement = 'sticky', className, ...props }: CheckBarProps) {
  return (
    <div data-slot="check-bar" className={cn('border-t-2 border-border bg-background', placement === 'sticky' && 'sticky bottom-0 z-30', className)} {...props}>
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        {onSkip ? <Button variant="quiet" size="lg" onClick={onSkip} className="px-5 sm:px-7">{skipLabel}</Button> : <span />}
        <Button size="lg" disabled={!canCheck} onClick={onCheck} className="min-w-0 flex-1 px-5 sm:min-w-44 sm:flex-none sm:px-7">{checkLabel}</Button>
      </div>
    </div>
  );
}

export interface LessonHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 0..1 through the lesson. */
  progress: number;
  onClose: () => void;
  /** A stat on the right (a StatPill). */
  stat?: React.ReactNode;
  closeLabel?: string;
  tone?: Tone;
}

/** The lesson's top bar: a close X, the lesson's progress bar and a stat. */
export function LessonHeader({ progress, onClose, stat, closeLabel = 'Închide lecția', tone = 'brand', className, ...props }: LessonHeaderProps) {
  return (
    <div data-slot="lesson-header" className={cn('mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:gap-4', className)} {...props}>
      <Button variant="ghost" size="icon" aria-label={closeLabel} onClick={onClose} className="text-muted-foreground hover:text-heading [&_svg]:stroke-[3]">
        <X aria-hidden />
      </Button>
      <ProgressBar className="flex-1" value={Math.round(progress * 100)} max={100} tone={tone} size="md" aria-label="Progresul lecției" />
      {stat}
    </div>
  );
}

/* ---------- LevelCompleteCard ---------- */

const STAT_TILE: Record<'gold' | 'blue' | 'green' | 'purple', { edge: string; band: string; value: string }> = {
  // the band is the border's own colour (product owner); dark ink on gold, white on the others (a bright surface, as
  // the keys' labels: below AA there by the owner's choice, D-127)
  gold: { edge: 'border-gold-500', band: 'bg-gold-500 text-night-950', value: 'text-gold-600 dark:text-gold-500' },
  blue: { edge: 'border-blue-500', band: 'bg-blue-500 text-white', value: 'text-blue-600 dark:text-blue-500' },
  green: { edge: 'border-green-500', band: 'bg-green-500 text-white', value: 'text-green-600 dark:text-green-500' },
  purple: { edge: 'border-purple-500', band: 'bg-purple-500 text-white', value: 'text-purple-600 dark:text-purple-500' },
};
export interface LevelStat {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: keyof typeof STAT_TILE;
}
export interface LevelCompleteCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Stars earned, 0..3 (drawn big at the top). */
  stars: number;
  /** The stars in words, for a screen reader („2 din 3 stele”). */
  starsLabel?: (n: number) => string;
  /** Up to three stat tiles (stars, words practised, XP; never time). */
  stats: LevelStat[];
  onContinue: () => void;
  continueLabel?: string;
  /** A second, quieter action ("Joacă din nou"). */
  onReplay?: () => void;
  replayLabel?: string;
  /** A character or art above the title. */
  art?: React.ReactNode;
  /** Throw confetti when it appears (default on). */
  celebrate?: boolean;
  /** A line between the tiles and the keys (how far the day's goal has come). */
  after?: React.ReactNode;
}

/** The end-of-level summary: big stars that pop in one by one, a title, three stat tiles and a CONTINUE key. No timer, no score to beat. */
/* On a short landscape screen (a phone held sideways, under 520 px tall: the app's `short:`, written out so the
   library needs no app variant) the card tightens so its keys are on screen without a scroll (D-176): smaller stars
   and title, thinner tiles and the two keys side by side. The class names are written out whole, so Tailwind sees them. */

export function LevelCompleteCard({ title = 'Nivel terminat!', subtitle, stars, stats, starsLabel = (n) => `${n} din 3 stele`, onContinue, continueLabel = 'Continuă', onReplay, replayLabel = 'Joacă din nou', art, celebrate = true, after, className, ...props }: LevelCompleteCardProps) {
  const reduce = useReducedMotionConfig();
  const earned = Math.max(0, Math.min(3, Math.round(stars)));
  return (
    <div data-slot="level-complete" className={cn('relative mx-auto grid w-full max-w-md justify-items-center gap-6 text-center', '[@media(max-height:520px)_and_(orientation:landscape)]:gap-2', className)} {...props}>
      {celebrate && <Confetti fire={1} className="top-10 bottom-auto h-0" />}
      {art}
      <div className="flex items-end gap-2" role="img" aria-label={starsLabel(earned)}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={reduce ? false : { scale: 0, rotate: -30, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={reduce ? INSTANT : { ...SPRING_POP, delay: 0.15 + i * 0.18 }}
            className={cn(i === 1 && '-translate-y-3')}
          >
            <StarIcon empty={i >= earned} className={i === 1 ? 'size-20 [@media(max-height:520px)_and_(orientation:landscape)]:size-14' : 'size-16 [@media(max-height:520px)_and_(orientation:landscape)]:size-11'} />
          </motion.span>
        ))}
      </div>
      <div className="grid gap-1">
        <h2 className={cn('text-display font-black text-gold-600 dark:text-gold-500', '[@media(max-height:520px)_and_(orientation:landscape)]:text-h1')}>{title}</h2>
        {subtitle && <p className="text-body text-muted-foreground">{subtitle}</p>}
      </div>
      {/* (under 380 px the tiles stand closer and their names lose the wide spacing: „PICĂTURI” touched its tile's edges) */}
      <div className="grid w-full grid-cols-3 gap-3 max-[379px]:gap-2">
        {stats.slice(0, 3).map((s, i) => {
          const t = STAT_TILE[s.tone ?? 'gold'];
          return (
            <motion.div
              key={i}
              className={cn('overflow-hidden rounded-2xl border-2 bg-card', t.edge)}
              initial={reduce ? false : { y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={reduce ? INSTANT : { ...SPRING_POP, delay: 0.7 + i * 0.1 }}
            >
              <p data-bright-surface="" className={cn('px-1 py-1 text-caption font-black uppercase tracking-[0.06em] max-[379px]:tracking-normal', t.band)}>{s.label}</p>
              <p className={cn('flex items-center justify-center gap-1.5 px-2 py-3 text-h2 font-black tabular-nums [&_svg]:size-6', '[@media(max-height:520px)_and_(orientation:landscape)]:py-1 [@media(max-height:520px)_and_(orientation:landscape)]:text-h3', t.value)}>
                {s.icon}
                {s.value}
              </p>
            </motion.div>
          );
        })}
      </div>
      {after}
      <div className={cn('grid w-full gap-3', onReplay && '[@media(max-height:520px)_and_(orientation:landscape)]:grid-cols-2', '[@media(max-height:520px)_and_(orientation:landscape)]:gap-2')}>
        <Button size="lg" block className="[@media(max-height:520px)_and_(orientation:landscape)]:h-12" onClick={onContinue}>{continueLabel}</Button>
        {onReplay && <Button size="lg" variant="quiet" block className="[@media(max-height:520px)_and_(orientation:landscape)]:h-12" onClick={onReplay}>{replayLabel}</Button>}
      </div>
    </div>
  );
}
