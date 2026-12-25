import { useEffect, useRef } from 'react';
import { useGameSound } from '../../kit/run';
import { GameSound } from '../../kit/sound';

class Till extends GameSound {
  paid() { this.unlock(); [659, 988, 1319].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: 0.04 + i * 0.075, gain: 0.13 })); }
}

/** What is paid for rings (D-220): three small bells going up, whenever the purse (coins, sparkles and badges, and the friends still to be chosen) has less in it than a moment ago. */
export function useTill(purse: number): void {
  const { sound } = useGameSound((level) => new Till(level));
  const was = useRef(purse);
  useEffect(() => { if (purse < was.current) sound.paid(); was.current = purse; }, [purse, sound]);
}
