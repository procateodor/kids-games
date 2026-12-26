import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { BIG_SCREEN } from '../../kit/screen';
import type { SortStrings } from '../strings';

interface ToolsProps {
  t: SortStrings;
  /** Undos and hints left on this puzzle, and whether each can be used now. */
  undos: number;
  hints: number;
  /** The hint is free now: no count on the bulb, and it glows. */
  gift: boolean;
  canUndo: boolean;
  canHint: boolean;
  canRestart: boolean;
  /** Endless: the third key puts the puzzle back, it does not start the run again. */
  endless: boolean;
  /**
   * The board can no longer be sorted (D-171): the undo key becomes the way back (free, whatever the undos' count), is
   * lit, and calls `onRescue`.
   */
  rescue: boolean;
  still: boolean;
  onUndo(): void;
  onRescue(): void;
  onHint(): void;
  onRestart(): void;
  /** A pale key pressed: there is nothing for it to do now. */
  onNope(): void;
  className?: string;
}

/** A helper's key: 56 px (64 on a tablet), with the count of what is left on its corner. */
function Tool({ label, count, disabled, nudge, lit, again, onPress, onNope, children }: { label: string; count?: number; disabled: boolean; nudge?: boolean; lit?: boolean; again?: boolean; onPress(): void; onNope(): void; children: ReactNode }) {
  // (a press acts at once, on pointer down; Enter or Space on the focused key work through the click. A key that begins the
  // level `again` waits for the click: „Cine se joacă?” may come before it, as before „De la capăt” (platform/storage/follow.ts))
  const down = (e: PointerEvent<HTMLButtonElement>) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); if (!again) (disabled ? onNope : onPress)(); };
  const click = (e: MouseEvent<HTMLButtonElement>) => { if (again || e.detail === 0) (disabled ? onNope : onPress)(); };
  return (
    <Button type="button" variant={lit ? 'primary' : 'neutral'} size="icon-lg" aria-label={label} aria-disabled={disabled || undefined} data-again={again ? '' : undefined}
      className={cn('relative touch-none after:absolute after:-inset-1 md:size-16 md:rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[2.6]', disabled && 'opacity-45',
        // a ring that ripples out round the key, which stays solid (the key itself pulsing faded to look disabled, D-171)
        nudge && 'before:pointer-events-none before:absolute before:-inset-1 before:animate-ping before:rounded-[inherit] before:border-4 before:border-green-400 before:content-[""]')}
      onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>
      {children}
      {count !== undefined && (
        <span aria-hidden className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-(--neutral-edge) bg-card px-1 text-caption font-black text-heading tabular-nums">{count}</span>
      )}
    </Button>
  );
}

/**
 * The helpers (D-166), under the board (beside it on a wide screen): take a move back, show a good move, start again.
 * Each says how many are left; a key that cannot be used now is pale but still answers a screen reader with its name.
 */
export function Tools({ t, undos, hints, gift, canUndo, canHint, canRestart, endless, rescue, still, onUndo, onRescue, onHint, onRestart, onNope, className }: ToolsProps) {
  return (
    // (drawn larger on a screen of television size, as the bar is: BIG_SCREEN, D-176)
    <div role="group" aria-label={t.tools.label} data-tools className={cn('flex shrink-0 items-center justify-center gap-4 landscape:flex-col', BIG_SCREEN, className)}>
      {/* (a lit key is seen without the pulse too, so under reduced motion the way back still stands out) */}
      {rescue
        ? <Tool label={t.tools.rescue} disabled={false} lit nudge={!still} onPress={onRescue} onNope={onNope}><Undo2 aria-hidden /></Tool>
        : <Tool label={t.tools.undo(undos)} count={undos} disabled={!canUndo} onPress={onUndo} onNope={onNope}><Undo2 aria-hidden /></Tool>}
      <Tool label={gift ? t.tools.gift : t.tools.hint(hints)} count={gift ? undefined : hints} disabled={!canHint} lit={gift && !rescue} nudge={gift && !rescue && !still} onPress={onHint} onNope={onNope}><Lightbulb aria-hidden /></Tool>
      <Tool label={endless ? t.tools.reset : t.tools.restart} again={!endless} disabled={!canRestart} onPress={onRestart} onNope={onNope}><RotateCcw aria-hidden /></Tool>
    </div>
  );
}
