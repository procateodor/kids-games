import { useEffect, useRef } from 'react';
import { useGameSound } from './run';
import { GameSound } from './sound';

class Till extends GameSound {
  paid() { this.unlock(); this.play('paid', { delay: 0.04 }); }
}

/** What is paid for rings (D-220): three small notes going up and a coin that rings, whenever the purse (all a camp's game pays with) has less in it than a moment ago. */
export function useTill(purse: number): void {
  const { sound } = useGameSound((level) => new Till(level));
  const was = useRef(purse);
  useEffect(() => { if (purse < was.current) sound.paid(); was.current = purse; }, [purse, sound]);
}
