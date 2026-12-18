import * as React from 'react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { useAnimate, useReducedMotion } from 'motion/react';
import { cva } from 'class-variance-authority';
import { Check, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useFieldControl } from './field';
import { useComposedRefs, useControllable } from './utils';

export type ChoiceFeedback = 'correct' | 'not-yet';

interface ChoiceContextValue {
  value: string;
  feedback?: ChoiceFeedback;
  layout: 'list' | 'grid';
  disabled: boolean;
  register: (value: string) => number;
  labels: { correct: string; notYet: string };
}
const ChoiceContext = React.createContext<ChoiceContextValue | null>(null);

export interface ChoiceGroupProps extends Omit<React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>, 'value' | 'defaultValue' | 'onValueChange' | 'orientation'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** After a check: paints the chosen card green (`correct`) or gently red with a shake (`not-yet`). */
  feedback?: ChoiceFeedback;
  /** `list`: full-width rows; `grid`: picture tiles. */
  layout?: 'list' | 'grid';
  /** Number keys 1–9 pick the n-th card while focus is in the group; `global` listens on the whole page (one quiz per screen). */
  hotkeys?: boolean | 'global';
  /** Words read after the card's name when it is marked (in your language). */
  feedbackLabels?: { correct: string; notYet: string };
}

/**
 * Answer cards (D-125): a quiz question's choices as big slab cards (a radio group underneath). Each card has a
 * number key hint, an optional picture and states idle, selected (blue), correct (green, a pop), not yet (red, a
 * gentle shake) and disabled. Number keys pick a card; arrows move between cards.
 */
export const ChoiceGroup = React.forwardRef<HTMLDivElement, ChoiceGroupProps>(function ChoiceGroup(
  {
    className, value: valueProp, defaultValue = '', onValueChange, feedback, layout = 'list', hotkeys = true, feedbackLabels = { correct: 'Correct', notYet: 'Not yet' },
    disabled, required, children, onKeyDown, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy, ...props
  },
  ref,
) {
  const field = useFieldControl({ disabled, required, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy }, { labelledBy: true });
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const root = React.useRef<HTMLDivElement>(null);
  const refs = useComposedRefs(ref, root);

  // items register in render order so each knows its number; reset every render
  const order = React.useRef<string[]>([]);
  order.current = [];
  const register = (v: string) => {
    const i = order.current.indexOf(v);
    if (i >= 0) return i + 1;
    order.current.push(v);
    return order.current.length;
  };

  const pick = React.useCallback(
    (n: number) => {
      const el = root.current;
      if (!el || field.disabled) return false;
      const items = [...el.querySelectorAll<HTMLButtonElement>('[data-slot=choice-card]')];
      const target = items[n - 1];
      if (!target || target.disabled) return false;
      target.focus();
      target.click();
      return true;
    },
    [field.disabled],
  );

  React.useEffect(() => {
    if (hotkeys !== 'global') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable=true]')) return;
      if (/^[1-9]$/.test(e.key) && pick(Number(e.key))) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hotkeys, pick]);

  return (
    <ChoiceContext.Provider value={{ value, feedback, layout, disabled: field.disabled, register, labels: feedbackLabels }}>
      <RadioGroupPrimitive.Root
        ref={refs}
        data-slot="choice-group"
        data-layout={layout}
        value={value}
        onValueChange={setValue}
        disabled={field.disabled}
        required={field.required}
        aria-labelledby={field['aria-labelledby']}
        aria-describedby={field['aria-describedby']}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (hotkeys === true && /^[1-9]$/.test(e.key) && pick(Number(e.key))) e.preventDefault();
        }}
        className={cn(layout === 'grid' ? 'grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3' : 'grid gap-3', className)}
        {...props}
      >
        {children}
      </RadioGroupPrimitive.Root>
    </ChoiceContext.Provider>
  );
});

const cardVariants = cva(
  'group/card relative flex w-full cursor-pointer select-none rounded-2xl border-2 border-b-4 text-left font-bold outline-none transition-[background-color,border-color,color,translate] duration-150 ease-out active:translate-y-0.5 active:border-b-2 active:mb-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0 disabled:active:border-b-4 disabled:active:mb-0',
  {
    variants: {
      state: {
        idle: 'border-border-strong bg-card text-foreground hover:bg-muted',
        selected: 'border-blue-300 bg-info-soft text-info-text',
        correct: 'border-green-500 bg-success-soft text-success-text',
        'not-yet': 'border-red-500 bg-danger-soft text-danger-text',
        disabled: 'border-disabled bg-disabled text-disabled-foreground',
      },
      layout: {
        list: 'min-h-16 items-center gap-4 px-4 py-3 text-body',
        grid: 'min-h-40 flex-col items-center justify-center gap-3 px-3 pb-4 pt-5 text-center text-h3',
      },
    },
    defaultVariants: { state: 'idle', layout: 'list' },
  },
);

const keyHintVariants = cva('grid size-8 shrink-0 place-items-center rounded-lg border-2 text-small font-black tabular-nums transition-colors', {
  variants: {
    state: {
      idle: 'border-border-strong text-muted-foreground',
      selected: 'border-blue-300 text-info-text',
      correct: 'border-green-500 bg-green-500 text-white',
      'not-yet': 'border-red-500 bg-red-500 text-white',
      disabled: 'border-disabled-foreground/40 text-disabled-foreground',
    },
  },
  defaultVariants: { state: 'idle' },
});

export interface ChoiceCardProps extends Omit<React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>, 'children'> {
  /** The answer's text. */
  label: React.ReactNode;
  /** A picture (an SVG drawn in code, an icon) above the text in a grid, before it in a list. */
  icon?: React.ReactNode;
  /** A second line (lists only). */
  description?: React.ReactNode;
  /** Marks this card regardless of the choice (e.g. show the right answer after a „not yet”). */
  feedback?: ChoiceFeedback;
  /** Hide the number key hint. */
  hideKey?: boolean;
}

/** One answer card in a ChoiceGroup. */
export const ChoiceCard = React.forwardRef<HTMLButtonElement, ChoiceCardProps>(function ChoiceCard(
  { className, label, icon, description, feedback: feedbackProp, hideKey = false, value, disabled, ...props },
  ref,
) {
  const ctx = React.useContext(ChoiceContext);
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLButtonElement>();
  const refs = useComposedRefs(ref, scope);
  const n = ctx?.register(value) ?? 0;
  const layout = ctx?.layout ?? 'list';
  const chosen = ctx?.value === value;
  const feedback = feedbackProp ?? (chosen ? ctx?.feedback : undefined);
  const state = feedback ?? (disabled || ctx?.disabled ? 'disabled' : chosen ? 'selected' : 'idle');

  React.useEffect(() => {
    const el = scope.current;
    if (!el || reduce || !feedback) return;
    if (feedback === 'not-yet') animate(el, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.42, ease: 'easeOut' });
    else animate(el, { scale: [1, 1.04, 1] }, { duration: 0.32, ease: [0.34, 1.56, 0.64, 1] });
  }, [feedback, reduce, animate, scope]);

  const FeedbackIcon = feedback === 'correct' ? Check : feedback === 'not-yet' ? X : null;
  return (
    <RadioGroupPrimitive.Item
      ref={refs}
      value={value}
      disabled={disabled}
      data-slot="choice-card"
      data-feedback={feedback}
      className={cn(cardVariants({ state, layout }), className)}
      {...props}
    >
      {!hideKey && n > 0 && (
        <span aria-hidden className={cn(keyHintVariants({ state }), layout === 'grid' && 'absolute left-2.5 top-2.5 size-7 text-caption')}>
          {n}
        </span>
      )}
      {icon && (
        <span aria-hidden className={cn('flex shrink-0 items-center justify-center', layout === 'grid' ? 'size-20 [&_svg]:size-full' : 'size-10 [&_svg]:size-full', state === 'disabled' && 'opacity-40 grayscale')}>
          {icon}
        </span>
      )}
      <span className={cn('grid min-w-0 gap-0.5', layout === 'list' && 'flex-1')}>
        <span>{label}</span>
        {description && layout === 'list' && <span className="text-small font-semibold">{description}</span>}
      </span>
      {FeedbackIcon && (
        <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-white motion-safe:animate-pop', feedback === 'correct' ? 'bg-green-500' : 'bg-red-500', layout === 'grid' && 'absolute right-2.5 top-2.5')}>
          <FeedbackIcon aria-hidden strokeWidth={4} className="size-4" />
          <span className="sr-only">{feedback === 'correct' ? ctx?.labels.correct : ctx?.labels.notYet}</span>
        </span>
      )}
    </RadioGroupPrimitive.Item>
  );
});
