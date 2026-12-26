import { Ghost, Scissors, Sparkles } from 'lucide-react';
import { LOOK } from '../../kit/powerLook';
import { POWER, type PowerUi } from '../../kit/powers';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the HUD (the board draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, PowerUi> = {
  ...POWER,
  ghost: { icon: <Ghost aria-hidden />, look: LOOK.deep },
  shrink: { icon: <Scissors aria-hidden />, look: LOOK.orange },
  ring: { icon: <Sparkles aria-hidden />, look: LOOK.pink },
};
