import type { ReactNode } from 'react';
import { Magnet, Shield, Snail } from 'lucide-react';
import { LOOK, type PowerLook } from './powerLook';

/** A power in the band: its sign and its colours. */
export interface PowerUi { icon: ReactNode; look: PowerLook }

/** The powers that several games share: the same sign and colour in each, as on the tokens (kit/token.ts) and in the shop. */
export const POWER = {
  shield: { icon: <Shield aria-hidden />, look: LOOK.blue },
  magnet: { icon: <Magnet aria-hidden />, look: LOOK.red },
  slow: { icon: <Snail aria-hidden />, look: LOOK.purple },
  double: { icon: '×2', look: LOOK.gold },
} as const satisfies Record<string, PowerUi>;
