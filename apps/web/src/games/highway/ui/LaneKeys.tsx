import type { PointerEvent } from 'react';
import { TouchPad } from '../../kit/TouchPad';
import type { HighwayStrings } from '../strings';

/** The Highway's on-screen keys for touch screens: the kit's pad with only the two it uses, a lane left and a lane right (kit/TouchPad.tsx, D-147; the road is upright, D-156). */
export function LaneKeys({ t, onSteer, onMiss, over, className }: { t: HighwayStrings; onSteer(dir: -1 | 1): void; onMiss?(e: PointerEvent): void; /** Over the board's lower corners (D-195). */ over?: boolean; className?: string }) {
  return <TouchPad axes="horizontal" over={over} labels={t.lanes} onPress={(d) => onSteer(d === 'left' ? -1 : 1)} onMiss={onMiss} className={className} />;
}
