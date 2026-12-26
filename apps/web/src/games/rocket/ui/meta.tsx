import { Lightbulb } from 'lucide-react';
import { LOOK, POWER, type PowerUi } from '../../kit/signs';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the bar (the sky draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, PowerUi> = {
  shield: POWER.shield, magnet: POWER.magnet, double: POWER.double,
  lantern: { icon: <Lightbulb aria-hidden />, look: LOOK.orange },
};
