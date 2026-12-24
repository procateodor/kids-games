import type { Card, Cell, Kind, Put, Round, Slot } from './types';

/** A word's letters, a stone each: where it is parted by hyphens, its syllables. */
export const parts = (word: string): string[] => (word.includes('-') ? word.split('-') : [...word]);
export const whole = (word: string): string => word.replaceAll('-', '').toLowerCase();

const CARDS: Record<Kind, Card> = { cross: 'picture', gap: 'picture', free: 'none', say: 'none', mirror: 'mirror', ladder: 'none', crate: 'none' };

/**
 * A round's board from the way it is written down: its cells, once each, and its words. In front of every word (to its
 * left, or over it when it runs down) lies the cell of its card.
 */
export function layBoard({ kind, put, family }: Pick<Round, 'kind' | 'put' | 'family'>): { cells: Cell[]; slots: Slot[] } {
  const cells: Cell[] = [];
  const slots: Slot[] = [];
  put.forEach(([word, x, y, d], k) => {
    const down = !!d;
    slots.push({
      word: whole(word), down, got: false, px: down ? x : x - 1, py: down ? y - 1 : y, card: kind === 'mirror' && !(k % 2) ? 'none' : family ? 'family' : CARDS[kind],
      cells: parts(word).map((raw, i) => {
        const ch = raw.toLowerCase(); const cx = down ? x : x + i; const cy = down ? y + i : y;
        let at = cells.findIndex((c) => c.x === cx && c.y === cy);
        if (at < 0) { cells.push({ x: cx, y: cy, ch, open: false, told: false }); at = cells.length - 1; }
        return at;
      }),
    });
  });
  return { cells, slots };
}

/** What is wrong with a round (nothing, it is to be hoped): used by the tests and by the tool that lays them. */
export function faults(r: Round): string[] {
  const bad: string[] = [];
  const { cells, slots } = layBoard(r);
  const at = new Map<string, string>();
  r.put.forEach(([word], k) => {
    const s = slots[k]!; const own = parts(word);
    own.forEach((ch, i) => { if (cells[s.cells[i]!]!.ch !== ch.toLowerCase()) bad.push(`${s.word}: ${ch} crosses ${cells[s.cells[i]!]!.ch}`); });
    const have = [...r.letters];
    for (const ch of r.kind === 'gap' ? own.filter((c) => c !== c.toLowerCase()) : own) { const i = have.indexOf(ch.toLowerCase()); if (i < 0) bad.push(`${s.word}: no ${ch} among ${r.letters.join('')}`); else have.splice(i, 1); }
    if (r.kind === 'gap' && own.filter((c) => c !== c.toLowerCase()).length !== 1) bad.push(`${word}: one letter must be missing`);
  });
  if (new Set(slots.map((s) => s.word)).size < slots.length) bad.push('a word twice');
  if (r.kind === 'mirror') { for (let i = 0; i < slots.length; i += 2) if ([...slots[i]!.word].reverse().join('') !== slots[i + 1]?.word) bad.push(`${slots[i]!.word} has no mirror`); return bad; }
  if (r.kind === 'ladder') { for (let i = 1; i < slots.length; i++) { const [a, b] = [slots[i - 1]!.word, slots[i]!.word]; if (a.length !== b.length || [...a].filter((c, k) => c !== b[k]).length !== 1) bad.push(`${a} to ${b} is not one letter`); } return bad; }
  if (r.kind === 'gap' || r.kind === 'say') return bad;
  for (const c of cells) at.set(`${c.x},${c.y}`, c.ch);
  for (const s of slots) if (at.has(`${s.px},${s.py}`)) bad.push(`${s.word}: its picture lies on a letter`);
  if (new Set(slots.map((s) => `${s.px},${s.py}`)).size < slots.length) bad.push('two pictures in one place');
  // (syllables stand in rows of their own where they do not cross)
  const rows = slots.every((s) => !s.down);
  // every run of two letters or more, across and down, is one of the words
  const said = new Set(slots.map((s) => `${s.word},${s.cells[0]},${s.down}`));
  for (const down of rows ? [false] : [false, true]) {
    for (const [i, c] of cells.entries()) {
      const [dx, dy] = down ? [0, 1] : [1, 0];
      if (at.has(`${c.x - dx},${c.y - dy}`)) continue;
      let run = '';
      for (let k = 0; at.has(`${c.x + dx * k},${c.y + dy * k}`); k++) run += at.get(`${c.x + dx * k},${c.y + dy * k}`);
      if (at.has(`${c.x + dx},${c.y + dy}`) && !said.has(`${run},${i},${down}`)) bad.push(`${run} is read where no word is`);
    }
  }
  // all of one piece
  const seen = new Set<number>([0]);
  for (let grew = true; grew;) { grew = false; for (const s of slots) if (s.cells.some((c) => seen.has(c)) && s.cells.some((c) => !seen.has(c))) { s.cells.forEach((c) => seen.add(c)); grew = true; } }
  if (seen.size < cells.length && !rows) bad.push('the crossing falls apart');
  return bad;
}

/** The crossing's width and height in cells, its cards with it, and its first column and row. */
export function extent(cells: readonly Cell[], slots: readonly Slot[]): { x: number; y: number; w: number; h: number } {
  const cards = slots.filter((s) => s.card !== 'none');
  const xs = [...cells.map((c) => c.x), ...cards.map((s) => s.px)]; const ys = [...cells.map((c) => c.y), ...cards.map((s) => s.py)];
  const x = Math.min(...xs); const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
}
