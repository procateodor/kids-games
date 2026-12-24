import { reach, submit } from './game';
import { wayFor } from './search';
import type { GameState } from './types';

/** The autopilot of the dev tools and the tests: it finds a word and draws it, a letter every so many steps. */
export interface Mind { ids: number[]; at: number; pace: number; long: boolean }
export const newMind = (pace = 9, long = false): Mind => ({ ids: [], at: 0, pace, long });

export function botMove(s: GameState, m: Mind): void {
  if (s.status !== 'playing' || s.step < m.at) return;
  m.at = s.step + m.pace;
  if (m.ids.length) {
    const id = m.ids.shift()!;
    if (!reach(s, id)) m.ids = [];
    if (!m.ids.length) { submit(s); m.at = s.step + m.pace * 4; }
    return;
  }
  if (s.cfg.crate) { if (s.lying?.length) m.ids = (m.long ? s.lying.reduce((a, b) => (b.word.length > a.word.length ? b : a)) : s.lying[0]!).ids.slice(); return; }
  if (s.flights.length) return;
  const slot = s.slots.find((q) => !q.got);
  if (!slot) return;
  const all = s.stones.map((_, i) => s.stones.map((__, j) => j).filter((j) => j !== i));
  m.ids = wayFor({ ch: s.stones.map((a) => a.ch), next: all }, slot.word, (a, b) => a === b)!.map((i) => s.stones[i]!.id);
}
