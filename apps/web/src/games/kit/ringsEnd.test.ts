import { afterEach, describe, expect, it, vi } from 'vitest';
import * as cloud from '../cloud/engine/config';
import { createGame as cloudGame } from '../cloud/engine/game';
import { readPalette as cloudPalette } from '../cloud/render/palette';
import { CloudRenderer } from '../cloud/render/renderer';
import * as highway from '../highway/engine/config';
import { createGame as highwayGame } from '../highway/engine/game';
import { readPalette as highwayPalette } from '../highway/render/palette';
import { HighwayRenderer } from '../highway/render/renderer';
import * as jet from '../jet/engine/config';
import { createGame as jetGame } from '../jet/engine/game';
import { readPalette as jetPalette } from '../jet/render/palette';
import { JetRenderer } from '../jet/render/renderer';
import * as runner from '../runner/engine/config';
import { createGame as runnerGame } from '../runner/engine/game';
import { readPalette as runnerPalette } from '../runner/render/palette';
import { RunnerRenderer } from '../runner/render/renderer';
import * as snake from '../snake/engine/config';
import { createGame as snakeGame } from '../snake/engine/game';
import { readPalette as snakePalette } from '../snake/render/palette';
import { SnakeRenderer } from '../snake/render/renderer';

/* eslint-disable @typescript-eslint/no-explicit-any -- five games' own types, asked one same question */
const GAMES: Array<[string, () => any, (cfg: any) => any, () => any, new (c: HTMLCanvasElement, p: any) => any]> = [
  ['cloud', () => cloud.configForEndless('classic', 3), cloudGame, () => cloudPalette(document.body), CloudRenderer],
  ['highway', () => highway.configForEndless('classic', 3), highwayGame, () => highwayPalette(document.body), HighwayRenderer],
  ['jet', () => jet.configForEndless('classic', 3), jetGame, () => jetPalette(document.body), JetRenderer],
  ['runner', () => runner.configForEndless('classic', 3), runnerGame, () => runnerPalette(document.body), RunnerRenderer],
  ['snake', () => snake.configForEndless('classic', 3), snakeGame, () => snakePalette(document.body), SnakeRenderer],
];
const RING = '#123456';

afterEach(() => vi.restoreAllMocks());

describe('what a power shows round the figure', () => {
  it.each(GAMES)('%s: is there while the run lasts and gone once it is over, as its chip is', (_, config, create, palette, Renderer) => {
    // every power's colour is one mark, so a ring is known by its stroke
    const pal = palette();
    pal.power = Object.fromEntries(Object.keys(pal.power).map((k) => [k, RING]));
    if ('shield' in pal) pal.shield = RING;
    let rings = 0;
    const ctx: any = new Proxy({} as Record<string | symbol, unknown>, {
      get: (t, k) => (k in t ? t[k] : () => { if (k === 'stroke' && t.strokeStyle === RING) rings++; }),
      set: (t, k, v) => { t[k] = v; return true; },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
    const r = new Renderer(document.createElement('canvas'), pal);
    const cfg = config();
    r.reducedMotion = true;
    r.setConfig(cfg);
    r.resize(390, 640, 1);
    const s = create(cfg);
    s.items = []; // (a power lying about has a mark of its own)
    const draw = (now: number) => r.draw(s, 1, now, { x: 1, y: 0, a: 0 }, 0); // (the last two are the runner's own)
    const seen = (status: string) => { s.status = status; draw(5000); rings = 0; draw(5016); return rings; };
    s.status = 'playing';
    const none = seen('playing');
    s.power.shield = s.power.magnet = s.timeMs + 9000;
    expect(seen('playing')).toBeGreaterThan(none);
    expect(seen('won')).toBe(none);
    expect(seen('lost')).toBe(none);
  });
});
