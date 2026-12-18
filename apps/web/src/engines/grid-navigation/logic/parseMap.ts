import type { BlockedKind, ParsedMap } from './types';

const cache = new WeakMap<readonly string[], ParsedMap>();
const BLOCK: Record<string, BlockedKind> = { '#': 'rock', B: 'bush', W: 'pond', _: 'void' };

/** Memoised per map array, so reduce and evaluate can call it freely (doc 06 §4.1). */
export function parseMap(map: readonly string[]): ParsedMap {
  const hit = cache.get(map);
  if (hit) return hit;
  const pm: ParsedMap = {
    rows: map.length, cols: map[0]?.length ?? 0,
    start: { col: 0, row: 0 }, goal: { col: 0, row: 0, kind: 'carrot' }, collectibles: [], blocked: {},
    puddles: {}, key: null, gates: [],
  };
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === 'S') pm.start = { col: c, row: r };
    else if (ch === 'G' || ch === 'H') pm.goal = { col: c, row: r, kind: ch === 'G' ? 'carrot' : 'burrow' };
    else if (ch === 'C') pm.collectibles.push({ col: c, row: r });
    else if (ch === 'P') pm.puddles[`${c},${r}`] = true;
    else if (ch === 'K') pm.key = { col: c, row: r };
    else if (ch === 'D') pm.gates.push({ col: c, row: r });
    else if (BLOCK[ch]) pm.blocked[`${c},${r}`] = BLOCK[ch];
  }));
  cache.set(map, pm);
  return pm;
}
