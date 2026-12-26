import type { PointerEvent } from 'react';
import { TouchPad, type PadDir } from '../../kit/TouchPad';
import type { Action } from '../engine/types';
import type { RunnerStrings } from '../strings';

const ACT: Record<PadDir, Action> = { up: 'jump', down: 'slide', left: 'left', right: 'right' };

/** The Dash's on-screen keys for touch screens: the kit's pad with all four (kit/TouchPad.tsx, D-147): up jumps, down slides, left and right change lane. */
export function Keys({ t, onAct, onMiss, over, className }: { t: RunnerStrings; onAct(a: Action): void; onMiss?(e: PointerEvent): void; /** Over the board's lower corners (D-195). */ over?: boolean; className?: string }) {
  return <TouchPad axes="both" over={over} labels={t.pad} onPress={(d) => onAct(ACT[d])} onMiss={onMiss} className={className} />;
}
