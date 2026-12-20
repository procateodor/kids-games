import type { HTMLAttributes, ReactNode, RefObject } from 'react';
import { cn } from '@poiana/ui';

export interface GameStageProps {
  /** The game's id, on the root as `data-game` (tests and styles find the game by it). */
  gameId: string;
  className?: string;
  /** The bar over the board. */
  hud: ReactNode;
  /** The board's box: the canvas fills it, and the game's renderer is sized to it (see `useBoard`). */
  wrapRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The board in words, for a screen reader (the canvas is an image). */
  boardLabel: string;
  /** Pointer handlers of the board's box (swipes, drags). */
  boardProps?: Pick<HTMLAttributes<HTMLDivElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'>;
  /** What lies over the board: the callout, the countdown, the start, pause and result panels. */
  children: ReactNode;
  /** On-screen keys beside the board (under it in portrait), when the game shows them. */
  controls?: ReactNode;
  /** The line read out politely as the game goes. */
  said: string;
}

/**
 * A game's screen (D-143; Snake's layout as it was): the bar, then the board filling what is left with its panels over
 * it and the on-screen keys beside it, and a live region for screen readers. Nothing here knows which game it is.
 */
export function GameStage({ gameId, className, hud, wrapRef, canvasRef, boardLabel, boardProps, children, controls, said }: GameStageProps) {
  return (
    <div data-ui data-game={gameId} className={cn('relative flex h-full min-h-[22rem] w-full flex-col short:min-h-0 overflow-hidden bg-background text-foreground select-none', className)}>
      {hud}
      <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        <div ref={wrapRef} className="relative min-h-0 min-w-0 flex-1 touch-none" {...boardProps}>
          <canvas ref={canvasRef} role="img" aria-label={boardLabel} className="absolute inset-0 size-full" />
          {children}
        </div>
        {controls}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    </div>
  );
}
