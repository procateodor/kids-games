import { CakeSlice } from 'lucide-react';
import { LOOK } from '../../kit/powerLook';
import { POWER, type PowerUi } from '../../kit/powers';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the bar (the road draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, PowerUi> = {
  ...POWER,
  jelly: { icon: <CakeSlice aria-hidden />, look: LOOK.pink },
};
