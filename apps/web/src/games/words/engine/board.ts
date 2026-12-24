import type { Board, Cell, Put, Slot } from './types';

/**
 * A level's crossing from the way it is written down: its cells, once each, and its words. In front of every word (to
 * its left, or over it when it runs down) lies the cell of its picture.
 */
export function layBoard(put: readonly Put[]): { cells: Cell[]; slots: Slot[] } {
  const cells: Cell[] = [];
  const slots: Slot[] = [];
  for (const [word, x, y, d] of put) {
    const down = !!d;
    slots.push({
      word, down, got: false, px: down ? x : x - 1, py: down ? y - 1 : y,
      cells: [...word].map((ch, i) => {
        const cx = down ? x : x + i; const cy = down ? y + i : y;
        let at = cells.findIndex((c) => c.x === cx && c.y === cy);
        if (at < 0) { cells.push({ x: cx, y: cy, ch, open: false, told: false }); at = cells.length - 1; }
        return at;
      }),
    });
  }
  return { cells, slots };
}

/** What is wrong with a crossing (nothing, it is to be hoped): used by the tests and by the tool that lays them. */
export function faults({ letters, put }: Board): string[] {
  const bad: string[] = [];
  const { cells, slots } = layBoard(put);
  const at = new Map<string, string>();
  for (const s of slots) {
    [...s.word].forEach((ch, i) => { if (cells[s.cells[i]!]!.ch !== ch) bad.push(`${s.word}: ${ch} crosses ${cells[s.cells[i]!]!.ch}`); });
    const have = [...letters];
    for (const ch of s.word) { const i = have.indexOf(ch); if (i < 0) bad.push(`${s.word}: no ${ch} among ${letters}`); else have.splice(i, 1); }
  }
  for (const c of cells) at.set(`${c.x},${c.y}`, c.ch);
  for (const s of slots) if (at.has(`${s.px},${s.py}`)) bad.push(`${s.word}: its picture lies on a letter`);
  if (new Set(slots.map((s) => `${s.px},${s.py}`)).size < slots.length) bad.push('two pictures in one place');
  if (new Set(slots.map((s) => s.word)).size < slots.length) bad.push('a word twice');
  // every run of two letters or more, across and down, is one of the words
  const said = new Set(slots.map((s) => `${s.word},${s.cells[0]},${s.down}`));
  for (const down of [false, true]) {
    for (const [i, c] of cells.entries()) {
      const [dx, dy] = down ? [0, 1] : [1, 0];
      if (at.has(`${c.x - dx},${c.y - dy}`)) continue;
      let run = '';
      for (let k = 0; at.has(`${c.x + dx * k},${c.y + dy * k}`); k++) run += at.get(`${c.x + dx * k},${c.y + dy * k}`);
      if (run.length > 1 && !said.has(`${run},${i},${down}`)) bad.push(`${run} is read where no word is`);
    }
  }
  // all of one piece
  const seen = new Set<number>([0]);
  for (let grew = true; grew;) { grew = false; for (const s of slots) if (s.cells.some((c) => seen.has(c)) && s.cells.some((c) => !seen.has(c))) { s.cells.forEach((c) => seen.add(c)); grew = true; } }
  if (seen.size < cells.length) bad.push('the crossing falls apart');
  return bad;
}

/** The crossing's width and height in cells, its pictures with it, and its first column and row. */
export function extent(cells: readonly Cell[], slots: readonly Slot[]): { x: number; y: number; w: number; h: number } {
  const xs = [...cells.map((c) => c.x), ...slots.map((s) => s.px)]; const ys = [...cells.map((c) => c.y), ...slots.map((s) => s.py)];
  const x = Math.min(...xs); const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
}
