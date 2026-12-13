import type { LevelEnvelope } from '@/engine-kit/types';
import type { CrawlConfig } from '../schema';
import { startBody } from './reducer';
import { key, type Cell } from './types';

/** Content rules the schema cannot say (doc 05 §4): everything on the board, nothing on top of anything else. */
export function lint(config: CrawlConfig, level: LevelEnvelope): string[] {
  const out: string[] = [];
  const inside = (c: Cell) => c.col >= 0 && c.row >= 0 && c.col < config.cols && c.row < config.rows;
  const taken = new Map<string, string>();
  const place = (c: Cell, what: string) => {
    if (!inside(c)) out.push(`${what} at ${key(c)} is outside the ${config.cols}×${config.rows} garden`);
    const k = key(c);
    if (taken.has(k)) out.push(`${what} at ${k} is on top of ${taken.get(k)}`);
    taken.set(k, what);
  };
  startBody(config).forEach((c, i) => place(c, i === 0 ? 'Ilinca' : `Ilinca's segment ${i}`));
  config.rocks.forEach((c) => place(c, 'a rock'));
  config.targets.forEach((c, i) => place(c, `leaf ${i + 1} („${c.label}”)`));
  config.decoys.forEach((c) => place(c, `the decoy „${c.label}”`));
  config.items.forEach((c) => place(c, `a ${c.kind}`));
  const labels = config.targets.map((t) => t.label);
  if (new Set(labels).size !== labels.length) out.push('two leaves have the same number');
  for (const d of config.decoys) if (labels.includes(d.label)) out.push(`the decoy „${d.label}” has the number of a leaf in the row`);
  for (const it of config.items) if (it.kind === 'gift' && !it.gift) out.push('a gift without its surprise (gift: heart | snail | scissors | rainbow)');
  for (const it of config.items) if (it.kind !== 'gift' && it.gift) out.push(`a ${it.kind} with a surprise (only a gift holds one)`);
  if (level.ageBand === '3-6' && config.speed === 'brisk') out.push('a 3–6 level crawls slow or normal, never brisk');
  if (level.ageBand === '3-6' && config.targets.length > 6) out.push('a 3–6 level has at most 6 leaves');
  if (config.endless) {
    if (config.targets.length) out.push('the endless garden grows its own leaves (targets must be empty)');
    if (config.cols * config.rows < 60) out.push('the endless garden needs room: at least 60 cells');
  } else {
    if (!config.targets.length) out.push('a fixed level needs at least one leaf');
    if (config.cols > 12 || config.rows > 8) out.push('a fixed level is at most 12 × 8 (only the endless garden fills the stage)');
  }
  return out;
}
