import { afterEach, describe, expect, it } from 'vitest';
import { configForEndless as cloudRun } from '@/games/cloud/engine/config';
import { readPalette as cloudPalette } from '@/games/cloud/render/palette';
import { CloudRenderer } from '@/games/cloud/render/renderer';
import { configForEndless as highwayRun } from '@/games/highway/engine/config';
import { readPalette as highwayPalette } from '@/games/highway/render/palette';
import { HighwayRenderer } from '@/games/highway/render/renderer';
import { configForEndless as hillsRun } from '@/games/hills/engine/config';
import { readPalette as hillsPalette } from '@/games/hills/render/palette';
import { HillsRenderer } from '@/games/hills/render/renderer';
import { configForEndless as jetRun } from '@/games/jet/engine/config';
import { readPalette as jetPalette } from '@/games/jet/render/palette';
import { JetRenderer } from '@/games/jet/render/renderer';
import { turnWatch } from '@/games/kit/duel';

/** A canvas on which everything may be drawn and nothing is. */
function canvas(): HTMLCanvasElement {
  const soft: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : soft), set: () => true, apply: () => soft });
  return Object.assign(document.createElement('canvas'), { getContext: () => soft }) as unknown as HTMLCanvasElement;
}
interface Waits { begin(): void; ended(at: number): void; meets(at: number, now: number): boolean }
const over = <C,>(r: { setConfig(cfg: C): void; ended(at: number): void; meets(at: number, now: number): boolean }, cfg: C): Waits =>
  ({ begin: () => r.setConfig(cfg), ended: (at) => r.ended(at), meets: (at, now) => r.meets(at, now) });

const GAMES: ReadonlyArray<readonly [string, () => Waits]> = [
  ['norisor', () => over(new CloudRenderer(canvas(), cloudPalette(document.body)), cloudRun('calm', 1))],
  ['bolidul', () => over(new JetRenderer(canvas(), jetPalette(document.body)), jetRun('calm', 1))],
  ['dealuri', () => over(new HillsRenderer(canvas(), hillsPalette(document.body)), hillsRun('calm', 1))],
  ['autostrada', () => over(new HighwayRenderer(canvas(), highwayPalette(document.body)), highwayRun('calm', 1))],
];

describe('the friend who waits where the last run ended', () => {
  afterEach(() => { turnWatch.on = false; });

  it.each(GAMES)('%s: nobody is told they came further than the other child, and a turn leaves no mark in one’s own runs', (_, make) => {
    const mine = make();
    mine.begin();
    mine.ended(300); // a run of one's own
    turnWatch.on = true;
    const turn = make();
    turn.begin();
    expect(turn.meets(400, 10)).toBe(false);
    turn.ended(500);
    const next = make();
    next.begin();
    expect(next.meets(9999, 20)).toBe(false);
    turnWatch.on = false;
    mine.begin();
    expect([299, 300].map((at) => mine.meets(at, 30))).toEqual([false, true]);
  });
});
