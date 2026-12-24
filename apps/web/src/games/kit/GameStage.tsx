import { useEffect, type HTMLAttributes, type ReactNode, type RefObject } from 'react';
import { cn } from '@poiana/ui';
import { tapsBeside } from './fingers';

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
  /**
   * What lies over the board: the callout, the countdown, the start, pause and result panels (the panels and the
   * countdown are drawn over the whole screen, bar and all: `Panel`, `Countdown`).
   */
  children: ReactNode;
  /** On-screen keys outside the board, when the game shows them (keys that may lie over the board go in `children`). */
  controls?: ReactNode;
  /**
   * How those keys stand (D-169): `split` (the kit's `TouchPad`: one group under each thumb, in a thin row under the board
   * that keeps its two ends, and in a narrow column on each side of it on a screen held sideways) or `row` (one group, in
   * a thin row under the board, or a column beside it on a screen held sideways). `over` (D-195): the keys take no room
   * at all; the board's box is the whole stage under the bar and the keys lie over its two lower corners (the kit's
   * `TouchPad` with `over`). Only where the game keeps everything that is played out of those corners: it asks
   * `useKeyRoom` for them and lays its board out clear of them (kit/overKeys.ts); at a size where it cannot, it passes
   * `split`.
   */
  controlsAt?: 'split' | 'row' | 'over';
  /** The line read out politely as the game goes. */
  said: string;
  /**
   * Full screen (D-177): the canvas covers the whole screen, under the bar and the keys, and the game draws its world on
   * past the board's box into that margin (its renderer reads the `Bleed` that `useBoard` passes). The box keeps its
   * place, size and touches, so the play is as it was; only the picture runs on to the screen's edges. For a renderer
   * that draws past its box only.
   */
  bleed?: boolean;
}

/*
 * The keys' room beside the board on a screen held sideways, when they are split (D-169): a key (64 px, 72 from a
 * tablet's width up, `PAD_KEY`), 8 px between it and the board, and 8 px or the notch's inset from the screen's edge.
 */
const SPLIT_COLS = 'landscape:grid-cols-[calc(72px_+_max(8px,env(safe-area-inset-left)))_minmax(0,1fr)_calc(72px_+_max(8px,env(safe-area-inset-right)))] md:landscape:grid-cols-[calc(80px_+_max(8px,env(safe-area-inset-left)))_minmax(0,1fr)_calc(80px_+_max(8px,env(safe-area-inset-right)))]';

/**
 * A game's screen (D-143; Snake's layout as it was): the bar, then the board filling what is left with its panels over
 * it and the on-screen keys round it, and a live region for screen readers. Nothing here knows which game it is.
 *
 * The keys take as little of the board's room as they can (D-169): one thin row under the board in portrait (a cross
 * of four keys took two rows), split to the two lower edges so each thumb has its own, and on a screen held sideways a
 * narrow column at each side. The root contains its layout, so a panel fixed to it (`Panel`) is centred on the whole
 * screen, bar and all, not on the board under the bar.
 */
export function GameStage({ gameId, className, hud, wrapRef, canvasRef, boardLabel, boardProps, children, controls, controlsAt = 'row', said, bleed = false }: GameStageProps) {
  // a pinch on a laptop's trackpad comes as a wheel with Ctrl: over a board in play it zoomed the whole page, as two
  // fingers on a touch screen do not (`touch-none`). Over a panel, whose words someone may want larger, it zooms.
  // (React's own wheel handlers are passive: they cannot stop it)
  useEffect(() => {
    const el = wrapRef.current?.closest<HTMLElement>('[data-game]');
    const onWheel = (e: WheelEvent) => { if (e.ctrlKey && !(e.target as Element).closest('[role=dialog]')) e.preventDefault(); };
    if (!el) return undefined;
    el.addEventListener('wheel', onWheel, { passive: false });
    const stop = tapsBeside(el);
    return () => { el.removeEventListener('wheel', onWheel); stop(); };
  }, [wrapRef]);
  const split = controlsAt === 'split' && !!controls;
  const over = controlsAt === 'over' && !!controls;
  const canvas = <canvas ref={canvasRef} role="img" aria-label={boardLabel} className={cn('absolute inset-0 size-full', bleed && 'pointer-events-none')} />;
  return (
    <div data-ui data-game={gameId}
      // Enter kept down is one press: on a panel's key it went on to press what had the focus next
      onKeyDownCapture={(e) => { if (e.repeat && e.key === 'Enter' && e.target instanceof HTMLButtonElement) e.preventDefault(); }}
      data-bleed={bleed ? '' : undefined} className={cn('relative flex h-full min-h-[352px] w-full flex-col short:min-h-0 overflow-hidden bg-background text-foreground select-none [contain:layout]', className)}>
      {/* full screen: the picture lies under everything, the bar and the keys over it (they take their own places as
          before, so the box between them is where it was) */}
      {bleed && canvas}
      {/* the bar over the picture, on a soft fade of the page's own colour (D-177, the owner's choice of two): solid at
          the screen's top, clear a little under the bar, so its words read over anything that passes while the game
          is seen to the top. The fade eases out (D-178, owner's note): a straight blend from solid to clear shows where
          it starts and ends; these stops follow an ease, so it melts away with no edge */}
      {bleed ? (
        <div className="relative z-10 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-12 before:-z-10 before:[background-image:linear-gradient(to_bottom,var(--background)_0%,color-mix(in_oklab,var(--background)_96%,transparent)_22%,color-mix(in_oklab,var(--background)_86%,transparent)_40%,color-mix(in_oklab,var(--background)_68%,transparent)_55%,color-mix(in_oklab,var(--background)_46%,transparent)_68%,color-mix(in_oklab,var(--background)_26%,transparent)_80%,color-mix(in_oklab,var(--background)_11%,transparent)_90%,color-mix(in_oklab,var(--background)_3%,transparent)_96%,transparent_100%)]">
          {hud}
        </div>
      ) : hud}
      <div className={cn('grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] landscape:grid-rows-[minmax(0,1fr)]', bleed && 'relative z-10', over && 'relative',
        controls && !over ? (split ? SPLIT_COLS : 'landscape:grid-cols-[minmax(0,1fr)_auto]') : undefined)}>
        <div ref={wrapRef} data-board-box className={cn('relative min-h-0 min-w-0 touch-none landscape:row-start-1', split && 'landscape:col-start-2')} {...boardProps}>
          {!bleed && canvas}
          {children}
        </div>
        {over && (
          // the keys' box over the board (D-195): the whole stage, clear of the screen's own insets, letting every touch
          // through to the board except on the keys themselves, which stand in its two lower corners
          <div data-controls="over" className="pointer-events-none absolute inset-0 flex items-end pr-[max(8px,env(safe-area-inset-right))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(8px,env(safe-area-inset-left))]">
            {controls}
          </div>
        )}
        {controls && !over && (
          // the keys' box: under the board; on a screen held sideways the split keys' box spans the whole row (its middle
          // lets every touch through to the board) and the row's keys stand in a column after the board
          <div data-controls={split ? 'split' : 'row'} className={cn('flex min-w-0 px-[12px] pt-[8px] pb-[max(8px,env(safe-area-inset-bottom))]',
            split
              ? 'items-end landscape:pointer-events-none landscape:col-span-3 landscape:col-start-1 landscape:row-start-1 landscape:pt-[8px] landscape:pr-[max(8px,env(safe-area-inset-right))] landscape:pl-[max(8px,env(safe-area-inset-left))]'
              : 'justify-center landscape:col-start-2 landscape:row-start-1 landscape:items-center landscape:py-[8px] landscape:pr-[max(12px,env(safe-area-inset-right))] landscape:pl-[8px]')}>
            {controls}
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    </div>
  );
}
