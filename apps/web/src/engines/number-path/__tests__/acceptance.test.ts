import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic, { spokenNumbers } from '../logic';
import { rangeFor } from '../logic/lint';
import { configSchema } from '../schema';

const ROOT = join(import.meta.dirname, '../../../../../..');
const dir = join(ROOT, 'content/levels/pietrele-lui-tup');
const levels = readdirSync(dir).filter((f) => /^sir-\d+\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const voice = (lang: string) => JSON.parse(readFileSync(join(ROOT, `content/voice/games/pietrele-lui-tup.${lang}.json`), 'utf8')).lines as Record<string, string>;
const game = JSON.parse(readFileSync(join(ROOT, 'apps/web/src/content/games/pietrele-lui-tup.json'), 'utf8'));
const words = (t: string) => t.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

describe('games plan §2.A acceptance', () => {
  it.each(levels.map((l) => [l.id, l]))('%s: a 3–6 level is solved by taps alone; ranges match the grades; at most 6 tiles', (_id, l) => {
    const cfg = configSchema.parse(l.config);
    const script = logic.solve(cfg).script;
    if (l.ageBand === '3-6') {
      expect(script.every((a) => a.type === 'place')).toBe(true);           // one tap per stone, no „Sari!”
      expect(cfg.task.mode === 'fill' && cfg.task.checking).toBe('live');
    }
    const top = cfg.task.mode === 'fill' ? Math.max(...cfg.task.stones, ...cfg.task.tray) : cfg.task.to;
    expect(top).toBeLessThanOrEqual(rangeFor(l.grades));
    if (cfg.task.mode === 'fill') expect(cfg.task.tray.length).toBeLessThanOrEqual(6);
  });
  it('intros are within the word limits (12 words for ages 3–6, 16 otherwise), hints within 16', () => {
    for (const l of levels) for (const lang of ['ro', 'en'] as const) {
      expect(words(l.instruction.text[lang])).toBeLessThanOrEqual(l.ageBand === '3-6' ? 12 : 16);
      for (const h of l.hints) expect(words(h.text[lang])).toBeLessThanOrEqual(16);
    }
  });
  it('every voice line the engine asks for exists in both fragments, with no cedillas', () => {
    const ro = voice('ro'); const en = voice('en');
    for (const l of levels) {
      const cfg = configSchema.parse(l.config);
      for (const id of logic.audio(cfg).voice) { expect(ro[id], id).toBeTruthy(); expect(en[id], id).toBeTruthy(); }
      for (const v of spokenNumbers(cfg)) expect(ro[`sir.num.${v}`]).toBeTruthy();
    }
    expect(JSON.stringify(ro)).not.toMatch(/[şţŞŢ]/);
    expect(ro['sir.num.25']).toBe('Douăzeci și cinci!');
    expect(en['sir.num.350']).toBe('Three hundred and fifty!');
  });
  it('the stretches (D-120): five bands of six levels, the free levels in each, one sticker per level', () => {
    expect(game.bands.map((b: { fromOrder: number }) => b.fromOrder)).toEqual([1, 7, 13, 19, 25]);
    expect(levels.map((l) => l.order).sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(levels.find((l) => l.order === 1).id).toBe('sir-01');
    expect(levels.filter((l) => l.access === 'free').map((l) => l.order).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 7, 11, 13, 14, 15, 19, 20, 25]);
    const stickers = levels.map((l) => l.success.sticker);
    expect(new Set(stickers).size).toBe(30);
  });
});
