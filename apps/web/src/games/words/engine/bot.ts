import { bookOf, helps, reach, roundOf, submit, turnOf } from './game';
import { wayFor, wordsIn } from './search';
import type { GameState } from './types';

/** The autopilot of the dev tools and the tests: it finds a word and draws it, a letter every so many steps. */
export interface Mind { ids: number[]; at: number; pace: number; long: boolean }
export const newMind = (pace = 9, long = false): Mind => ({ ids: [], at: 0, pace, long });

export function botMove(s: GameState, m: Mind): void {
  if (s.status !== 'playing' || s.step < m.at || s.endAt < 0) return;
  m.at = s.step + m.pace;
  if (m.ids.length) {
    const id = m.ids.shift()!;
    if (!reach(s, id)) m.ids = [];
    if (!m.ids.length) { submit(s); m.at = s.step + m.pace * 4; }
    return;
  }
  if (s.crate) {
    if (!s.lying?.length) return;
    const wish = s.lying.filter((q) => q.word === s.wish); const good = wish.length ? wish : s.lying.filter((q) => helps(s, q)); const from = good.length ? good : s.lying;
    m.ids = (m.long || s.crate.aim === 'low' ? from.reduce((a, b) => (b.word.length > a.word.length ? b : a)) : from[0]!).ids.slice();
    return;
  }
  if (s.flights.length) return;
  const all = s.stones.map((_, i) => s.stones.map((__, j) => j).filter((j) => j !== i));
  const net = { ch: s.stones.map((a) => a.ch), next: all };
  const kind = roundOf(s)!.kind;
  let way: number[] | null = null;
  if (kind === 'free') way = [...wordsIn(net, bookOf(s))].find(([w]) => !s.list.some((q) => q.word === w))?.[1].ids ?? null;
  else {
    const at = turnOf(s) >= 0 ? turnOf(s) : s.slots.findIndex((q) => !q.got);
    if (at < 0) return;
    way = kind === 'gap' ? [s.stones.findIndex((a) => a.ch === s.cells[s.slots[at]!.cells.find((c) => !s.cells[c]!.open)!]!.ch)] : wayFor(net, s.slots[at]!.word, (a, b) => a === b);
  }
  m.ids = (way ?? []).map((i) => s.stones[i]!.id);
}
