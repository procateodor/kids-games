import { Wind } from 'lucide-react';
import { LOOK, POWER, type PowerUi } from '../../kit/signs';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the bar (the path draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, PowerUi> = {
  ...POWER,
  kite: { icon: <Wind aria-hidden />, look: LOOK.orange },
};
