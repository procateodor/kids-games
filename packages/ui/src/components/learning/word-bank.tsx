import * as React from 'react';
import { LayoutGroup, motion, preloadFeatures, useReducedMotionConfig, type HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/cn';
import { ANSWER_PAINT, INSTANT, SPRING_SNAPPY } from './tones';

/* ---------- WordTile ---------- */

/** idle; selected (picked, blue); placed (its ghost left in the bank); correct; not-yet (a gentle shake); disabled. */
export type WordTileState = 'idle' | 'selected' | 'placed' | 'correct' | 'not-yet' | 'disabled';

const TILE = 'h-12 rounded-xl px-4 text-body font-bold leading-none';

export interface WordTileProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  state?: WordTileState;
  children: React.ReactNode;
}

/**
 * A word tile: a small 3D key with a word on it. `placed` draws the ghost slot a tile leaves in the bank (keeps the
 * space, not focusable). Give the same `layoutId` in the bank and on the answer line and Motion glides it between them.
 */
export const WordTile = React.forwardRef<HTMLButtonElement, WordTileProps>(function WordTile({ state = 'idle', className, children, disabled, ...props }, ref) {
  if (state === 'placed') {
    return (
      <span data-slot="word-tile" data-state="placed" aria-hidden className={cn('mb-1 inline-flex select-none items-center rounded-xl bg-track text-transparent', TILE, className)}>
        {children}
      </span>
    );
  }
  const paint = state === 'disabled' ? 'idle' : state;
  return (
    <motion.button
      ref={ref}
      type="button"
      data-slot="word-tile"
      data-state={state}
      disabled={state === 'disabled' || disabled}
      className={cn(
        'pressable inline-flex select-none items-center justify-center whitespace-nowrap border-2 border-(--edge)',
        ANSWER_PAINT[paint],
        TILE,
        state === 'not-yet' && 'animate-shake',
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
});

/* ---------- WordBank and AnswerLine ---------- */

export interface BankWord {
  id: string;
  text: string;
}
type Pick = (id: string, event: React.MouseEvent<HTMLButtonElement>) => void;

function useTileTransition() {
  const reduce = useReducedMotionConfig();
  React.useEffect(() => {
    void preloadFeatures();
  }, []);
  return reduce ? INSTANT : SPRING_SNAPPY;
}

export interface WordBankProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
  words: BankWord[];
  /** Ids already on the answer line (their ghosts stay here). */
  placed: string[];
  onPick: Pick;
  disabled?: boolean;
  /** Prefix for the shared layout ids (unique per builder when several share a LayoutGroup). */
  layoutPrefix?: string;
  /** Accessible name of the bank. */
  label?: string;
}

/** The bank of word tiles: tap one to send it to the answer line; it leaves a ghost so nothing else moves. */
export function WordBank({ words, placed, onPick, disabled = false, layoutPrefix = 'word', label = 'Cuvinte de ales', className, ...props }: WordBankProps) {
  const transition = useTileTransition();
  return (
    <div role="group" aria-label={label} data-slot="word-bank" className={cn('flex flex-wrap justify-center gap-x-2 gap-y-3', className)} {...props}>
      {words.map((w) =>
        placed.includes(w.id) ? (
          <WordTile key={w.id} state="placed">{w.text}</WordTile>
        ) : (
          <WordTile key={w.id} layoutId={`${layoutPrefix}-${w.id}`} transition={transition} state={disabled ? 'disabled' : 'idle'} onClick={(e) => onPick(w.id, e)}>
            {w.text}
          </WordTile>
        ),
      )}
    </div>
  );
}

export interface AnswerLineProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
  words: BankWord[];
  /** The ids placed, in answer order. */
  placed: string[];
  onRemove: Pick;
  /** After the check: every tile turns green, or shakes gently. */
  state?: 'idle' | 'correct' | 'not-yet';
  disabled?: boolean;
  layoutPrefix?: string;
  label?: string;
  /** Rows of ruled lines drawn (min height). */
  rows?: number;
}

/** The answer line: ruled rows the tiles land on, in order; tap a tile to send it back to the bank. */
export function AnswerLine({ words, placed, onRemove, state = 'idle', disabled = false, layoutPrefix = 'word', label = 'Răspunsul tău', rows = 2, className, style, ...props }: AnswerLineProps) {
  const transition = useTileTransition();
  const byId = React.useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const tileState: WordTileState = state === 'idle' ? (disabled ? 'disabled' : 'idle') : state;
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="answer-line"
      className={cn(
        'flex flex-wrap content-start items-start gap-x-2 gap-y-3 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_62px,var(--border)_62px,var(--border)_64px)]',
        className,
      )}
      style={{ minHeight: rows * 64, ...style }}
      {...props}
    >
      {placed.length === 0 && <span className="sr-only">Gol. Atinge cuvintele de mai jos.</span>}
      {placed.map((id) => {
        const w = byId.get(id);
        if (!w) return null;
        return (
          <WordTile
            key={id}
            layout
            layoutId={`${layoutPrefix}-${id}`}
            transition={transition}
            state={tileState}
            aria-label={`${w.text}, scoate`}
            onClick={(e) => { if (state === 'idle') onRemove(id, e); }}
            tabIndex={state !== 'idle' ? -1 : undefined}
          >
            {w.text}
          </WordTile>
        );
      })}
    </div>
  );
}

/* ---------- WordBuilder ---------- */

export interface WordBuilderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  words: BankWord[];
  /** The ids on the answer line, in order (controlled). */
  placed: string[];
  onPlacedChange: (placed: string[]) => void;
  /** After the check. */
  state?: 'idle' | 'correct' | 'not-yet';
  disabled?: boolean;
}

/**
 * Tap-to-build, assembled: the answer line over the bank in their own LayoutGroup, so tiles glide between the two
 * (FLIP via Motion `layout`). Keyboard users keep their place: after a move, focus goes to the next tile in the same row.
 */
export function WordBuilder({ words, placed, onPlacedChange, state = 'idle', disabled = false, className, ...props }: WordBuilderProps) {
  const id = React.useId();
  const bank = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<HTMLDivElement>(null);
  const refocus = (where: React.RefObject<HTMLDivElement | null>, fallback: React.RefObject<HTMLDivElement | null>, event: React.MouseEvent) => {
    if (event.detail !== 0) return; // pointer: leave focus alone
    requestAnimationFrame(() => {
      const next = where.current?.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? fallback.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
      next?.focus();
    });
  };
  const locked = disabled || state !== 'idle';
  return (
    <LayoutGroup id={id}>
      <div data-slot="word-builder" className={cn('grid gap-8', className)} {...props}>
        <AnswerLine ref={line} words={words} placed={placed} state={state} disabled={disabled}
          onRemove={(wid, e) => { onPlacedChange(placed.filter((p) => p !== wid)); refocus(line, bank, e); }} />
        <WordBank ref={bank} words={words} placed={placed} disabled={locked}
          onPick={(wid, e) => { onPlacedChange([...placed, wid]); refocus(bank, line, e); }} />
      </div>
    </LayoutGroup>
  );
}
