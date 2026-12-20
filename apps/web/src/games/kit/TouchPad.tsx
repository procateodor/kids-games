import type { MouseEvent, PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';

export type PadDir = 'up' | 'down' | 'left' | 'right';

const ICON = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight } as const;
/** Where each key stands when all four are shown: as on a keyboard, one over a row of three, every key touching the next. */
const CROSS: Record<PadDir, string> = { up: 'col-start-2 row-start-1', left: 'col-start-1 row-start-2', down: 'col-start-2 row-start-2', right: 'col-start-3 row-start-2' };

/**
 * A key of a touch pad (also the size of a game's own hold-keys): 64 px on a phone and 72 px on a tablet, with a hit
 * area that reaches a little past its face, so a thumb that lands on the gap between two keys still presses one.
 */
export const PAD_KEY = 'size-16 rounded-2xl after:absolute after:-inset-1 md:size-[4.5rem] [&_svg]:size-8 [&_svg]:stroke-[3]';

export interface TouchPadProps {
  /** Which keys there are: all four, left and right only, or up and down only (a game shows only what it uses). */
  axes?: 'both' | 'horizontal' | 'vertical';
  /** The group's name and each key's, for a screen reader. */
  labels: { label: string } & Partial<Record<PadDir, string>>;
  onPress(dir: PadDir): void;
  className?: string;
}

/**
 * The on-screen arrows for touch screens (D-147), the same in every game: big keys close together under a thumb. All
 * four stand as a keyboard's arrows do (up over left, down, right), so no key is more than one key away from another;
 * a game that only goes two ways shows only those two. A press acts at once (on pointer down, no waiting for the
 * click); a keyboard press on a focused key works through the click.
 */
export function TouchPad({ axes = 'both', labels, onPress, className }: TouchPadProps) {
  const dirs: PadDir[] = axes === 'both' ? ['up', 'left', 'down', 'right'] : axes === 'horizontal' ? ['left', 'right'] : ['up', 'down'];
  const down = (d: PadDir) => (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); onPress(d); };
  const click = (d: PadDir) => (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onPress(d); };
  return (
    <div role="group" aria-label={labels.label} data-touch-pad={axes}
      className={cn('touch-none gap-2', axes === 'both' ? 'grid grid-cols-3' : axes === 'vertical' ? 'flex landscape:flex-col' : 'flex', className)}>
      {dirs.map((d) => {
        const Icon = ICON[d];
        return (
          <Button key={d} type="button" variant="neutral" size="icon-lg" aria-label={labels[d]} className={cn(PAD_KEY, axes === 'both' && CROSS[d])}
            onPointerDown={down(d)} onClick={click(d)} onContextMenu={(e) => e.preventDefault()}>
            <Icon aria-hidden />
          </Button>
        );
      })}
    </div>
  );
}
