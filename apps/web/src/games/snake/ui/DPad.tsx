import type { PointerEvent, MouseEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import type { Dir } from '../engine/types';
import type { SnakeStrings } from '../strings';

const KEYS: Array<{ d: Dir; Icon: typeof ArrowUp; area: string; name: 'up' | 'down' | 'left' | 'right' }> = [
  { d: 0, Icon: ArrowUp, area: 'col-start-2 row-start-1', name: 'up' },
  { d: 3, Icon: ArrowLeft, area: 'col-start-1 row-start-2', name: 'left' },
  { d: 1, Icon: ArrowRight, area: 'col-start-3 row-start-2', name: 'right' },
  { d: 2, Icon: ArrowDown, area: 'col-start-2 row-start-3', name: 'down' },
];

/**
 * The on-screen arrows for touch screens: four big library keys (56 px) in a cross. A press turns at once (on pointer
 * down, no waiting for the click); a keyboard press on a focused key works through the click.
 */
export function DPad({ t, onTurn, className }: { t: SnakeStrings; onTurn(d: Dir): void; className?: string }) {
  const down = (d: Dir) => (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); onTurn(d); };
  const click = (d: Dir) => (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onTurn(d); };
  return (
    <div role="group" aria-label={t.dpad.label}
      className={cn('grid touch-none grid-cols-[repeat(3,3.5rem)] grid-rows-[repeat(3,3.5rem)] gap-1.5', className)}>
      {KEYS.map(({ d, Icon, area, name }) => (
        <Button key={d} type="button" variant="neutral" size="icon-lg" aria-label={t.dpad[name]} className={cn(area, '[&_svg]:stroke-[3]')}
          onPointerDown={down(d)} onClick={click(d)} onContextMenu={(e) => e.preventDefault()}>
          <Icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}
