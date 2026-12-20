import type { MouseEvent, PointerEvent } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import type { HighwayStrings } from '../strings';

/**
 * The on-screen keys for touch screens: two big library keys (56 px), a lane up and a lane down. A press acts at once
 * (on pointer down, no waiting for the click); a keyboard press on a focused key works through the click.
 */
export function LaneKeys({ t, onSteer, className }: { t: HighwayStrings; onSteer(dir: -1 | 1): void; className?: string }) {
  const down = (d: -1 | 1) => (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); onSteer(d); };
  const click = (d: -1 | 1) => (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onSteer(d); };
  return (
    <div role="group" aria-label={t.lanes.label} className={cn('flex touch-none gap-3 landscape:flex-col', className)}>
      {([[-1, ArrowUp, t.lanes.up], [1, ArrowDown, t.lanes.down]] as const).map(([d, Icon, label]) => (
        <Button key={d} type="button" variant="neutral" size="icon-lg" aria-label={label} className="[&_svg]:stroke-[3]"
          onPointerDown={down(d)} onClick={click(d)} onContextMenu={(e) => e.preventDefault()}>
          <Icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}
