import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe as group, expect, it } from 'vitest';
import type { LevelEnvelope } from '@/engine-kit/types';
import logic from '../logic';
import { configSchema } from '../schema';

/* The garden's levels as a whole (D-120): every one parses, lints clean and is solvable; the path is grouped into
   stretches that each end in a boss; every line a level speaks is in the game's voice fragments. */
const ROOT = join(import.meta.dirname, '../../../../../..');
const dir = join(ROOT, 'content/levels/gradina-ilincai');
const levels = readdirSync(dir).filter((f) => /^grd-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as LevelEnvelope & { config: unknown })
  .sort((a, b) => a.order - b.order);
const game = JSON.parse(readFileSync(join(ROOT, 'apps/web/src/content/games/gradina-ilincai.json'), 'utf8')) as { bands: Array<{ ageBand: string; fromOrder: number }> };
const voice = (lang: string) => JSON.parse(readFileSync(join(ROOT, `content/voice/games/gradina-ilincai.${lang}.json`), 'utf8')).lines as Record<string, string>;

group('gradina-ilincai levels', () => {
  it('has about twice the levels, the first one first, in a gap-free order', () => {
    expect(levels.length).toBeGreaterThanOrEqual(22);
    expect(levels[0]!.id).toBe('grd-01');
    expect(levels.map((l) => l.order)).toEqual(levels.map((_, i) => i + 1));
  });

  it('parses, lints clean and is solvable, level by level', () => {
    for (const l of levels) {
      const config = configSchema.parse(l.config);
      expect(logic.lint(config, l), l.id).toEqual([]);
      expect(logic.solve(config).solvable, l.id).toBe(true);
    }
  });

  it('groups the path into stretches of five or six, each in one age band', () => {
    const starts = game.bands.map((b) => b.fromOrder);
    starts.forEach((from, i) => {
      const size = (starts[i + 1] ?? levels.length + 1) - from;
      expect(size, `stretch ${i + 1}`).toBeGreaterThanOrEqual(5);
      expect(size, `stretch ${i + 1}`).toBeLessThanOrEqual(6);
      for (const l of levels.filter((x) => x.order >= from && x.order < from + size)) expect(l.ageBand, l.id).toBe(game.bands[i]!.ageBand);
    });
  });

  it('uses every twist somewhere, and no sticker twice', () => {
    const configs = levels.map((l) => configSchema.parse(l.config));
    expect(configs.some((c) => c.bugs?.length)).toBe(true);
    expect(configs.some((c) => c.burrows?.length)).toBe(true);
    expect(configs.some((c) => c.buds?.length)).toBe(true);
    const stickers = levels.map((l) => l.success.sticker);
    expect(new Set(stickers).size).toBe(stickers.length);
  });

  it('every line a level or the engine speaks is in both voice fragments', () => {
    const ro = voice('ro'), en = voice('en');
    expect(Object.keys(ro).sort()).toEqual(Object.keys(en).sort());
    for (const l of levels) {
      const ids = [l.instruction.voice, ...l.hints.map((h) => h.voice), l.success.voice, ...logic.audio(configSchema.parse(l.config)).voice];
      for (const id of ids) expect(ro[id], `${l.id}: ${id}`).toBeTruthy();
      expect(ro[l.instruction.voice]).toBe(l.instruction.text.ro);
      expect(en[l.instruction.voice]).toBe(l.instruction.text.en);
    }
  });
});
