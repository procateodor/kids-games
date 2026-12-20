import { TouchPad } from '../../kit/TouchPad';
import type { HighwayStrings } from '../strings';

/** The Highway's on-screen keys for touch screens: the kit's pad with only the two it uses, a lane up and a lane down (kit/TouchPad.tsx, D-147). */
export function LaneKeys({ t, onSteer, className }: { t: HighwayStrings; onSteer(dir: -1 | 1): void; className?: string }) {
  return <TouchPad axes="vertical" labels={t.lanes} onPress={(d) => onSteer(d === 'up' ? -1 : 1)} className={className} />;
}
