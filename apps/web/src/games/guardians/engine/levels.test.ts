import { describe, expect, it, vi } from 'vitest';
import { BEAM_KINDS, type CloudKind } from './types';
import { BOSSES, CLOUDS, SKIES, beamsOfSky } from './data';
import { BEAM_NAMES, BOSS_NAMES, CLOUD_NAMES, CLOUD_TIPS, SHAPE_NAMES, SKY_NAMES } from './names';
import { LEVELS, UNITS, UNIT_COUNT, levelById, PAR_K, parScore, stageNumber } from './levels';
import { FORM, baseSlots, endlessSky, endlessWave, formWave, mixKinds, skyWave, slotAt, stageNumbers, twistWave, waveGifts } from './waves';

const SHAPES = Object.keys(SHAPE_NAMES) as Array<keyof typeof SHAPE_NAMES>;
const MOTIONS = ['still', 'sway', 'march', 'spin', 'snake', 'colsway', 'breathe'] as const;
const BAD = /\b(fight|kill|enemy|enemies|weapon|damage|die\b|dies\b|attack|gun\b|luptă|ucide|dușman|armă|moare|atac|împușc)/i;

describe('the journey', () => {
  it('has twelve skies of eight stages, the eighth a big cloud', () => {
    expect(LEVELS).toHaveLength(96);
    expect(UNITS).toHaveLength(UNIT_COUNT);
    LEVELS.forEach((l, i) => {
      expect(l.id).toBe(`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`);
      expect(l.unit).toBe(Math.floor(i / 8) + 1);
      expect(l.sky).toBe(l.unit - 1);
      expect(!!l.boss).toBe(l.index === 8);
      expect(l.waves.at(-1)!.type === 'boss').toBe(l.index === 8);
      if (l.boss) expect(l.waves.at(-1)!.boss).toBe(l.sky);
      expect(stageNumber(l.id)).toBe(i + 1);
      expect(levelById(l.id)).toBe(l);
    });
    expect(levelById('nope')).toBeUndefined();
    expect(stageNumber('nope')).toBe(0);
  });

  it('every stage has a name and a tip in both languages, unlike its neighbours', () => {
    const titles = new Set<string>();
    for (const l of LEVELS) {
      expect(l.title.ro.length).toBeGreaterThan(2);
      expect(l.title.en.length).toBeGreaterThan(2);
      expect(l.tip?.ro.length ?? 0, l.id).toBeGreaterThan(10);
      expect(l.tip?.en.length ?? 0, l.id).toBeGreaterThan(10);
      titles.add(`${l.unit}/${l.title.ro}`);
      expect(BAD.test(`${l.title.ro} ${l.title.en} ${l.tip!.ro} ${l.tip!.en}`), l.id).toBe(false);
    }
    expect(titles.size).toBe(96);
  });

  it('a stage is three to eight waves, and the par asks for more than the plain points', () => {
    for (const l of LEVELS) {
      expect(l.waves.length, l.id).toBeGreaterThanOrEqual(l.boss ? 3 : 4);
      expect(l.waves.length, l.id).toBeLessThanOrEqual(8);
      expect(l.par, l.id).toBe(parScore(l.waves, PAR_K[l.unit - 1]![l.index - 1]! / 100));
      expect(l.par, l.id).toBeGreaterThanOrEqual(parScore(l.waves));
      expect(l.par % 10).toBe(0);
      for (const w of l.waves) {
        if (w.type === 'form') { expect(w.kinds.length, l.id).toBeGreaterThan(0); expect(w.kinds.length, l.id).toBeLessThanOrEqual(26); }
        else if (w.type !== 'boss') expect(w.sec, l.id).toBeGreaterThan(5);
      }
    }
  });

  it('the stages are built from tables and their own seeds: the same every time', async () => {
    const a = JSON.stringify(LEVELS);
    vi.resetModules();
    const again = await import('./levels');
    expect(again.LEVELS).not.toBe(LEVELS);
    expect(JSON.stringify(again.LEVELS)).toBe(a);
  });

  it('gets sulkier and busier from sky to sky', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i]!.hp).toBeGreaterThanOrEqual(LEVELS[i - 1]!.hp);
      expect(LEVELS[i]!.pace).toBeGreaterThanOrEqual(LEVELS[i - 1]!.pace);
    }
    expect(stageNumbers(95).count).toBeGreaterThan(stageNumbers(0).count);
    expect(stageNumbers(95).dive).toBeLessThan(stageNumbers(0).dive);
  });

  it('the first sky teaches one thing a stage', () => {
    const first = LEVELS.slice(0, 8);
    const kindsOf = (i: number): Set<CloudKind> => new Set(first[i]!.waves.flatMap((w) => w.kinds));
    // only pouters, then gifts, then a march, then hail
    expect([...kindsOf(0)]).toEqual(['pouter']);
    expect(first[0]!.waves.every((w) => w.motion === 'still' && !w.dive && !w.gifts.length)).toBe(true);
    expect(first[2]!.waves.some((w) => w.gifts.length > 0)).toBe(true);
    expect(first[3]!.waves.some((w) => w.motion === 'march')).toBe(true);
    expect(kindsOf(3).has('hailer')).toBe(false);
    expect(kindsOf(4).has('hailer')).toBe(true);
    // the fan of sparks waits for the seventh stage
    for (let i = 0; i < 6; i++) expect(first[i]!.beams).toEqual(['sun']);
    expect(first[6]!.beams).toContain('spark');
    expect(first[6]!.waves.some((w) => w.gifts.includes('change'))).toBe(true);
    expect(first[7]!.boss).toBe(true);
  });

  it('every sky brings two kinds of cloud of its own, and each of its stages says which clouds it has', () => {
    const seen = new Set<CloudKind>();
    SKIES.forEach((sky, i) => {
      const fresh = sky.clouds.slice(0, 2).filter((k) => !seen.has(k));
      // (the last sky gathers the clouds of all the others)
      if (i > 0 && i < 11) expect(fresh.length, `sky ${i}`).toBeGreaterThanOrEqual(1);
      for (const k of sky.clouds) seen.add(k);
      expect(sky.shapes.length).toBeGreaterThanOrEqual(3);
      expect(sky.motions.length).toBeGreaterThanOrEqual(2);
    });
    expect(seen.size).toBeGreaterThanOrEqual(18);
    for (const l of LEVELS) expect(l.clouds.length, l.id).toBeGreaterThan(0);
    // every kind turns up in some stage
    const used = new Set(LEVELS.flatMap((l) => l.waves.flatMap((w) => w.kinds)));
    for (const k of seen) expect(used.has(k), k).toBe(true);
  });

  it('the beams open along the way: all five by the last sky', () => {
    expect(beamsOfSky(0)).toContain('sun');
    for (let i = 1; i < 12; i++) expect(beamsOfSky(i).length).toBeGreaterThanOrEqual(beamsOfSky(i - 1).length);
    expect([...beamsOfSky(11)].sort()).toEqual([...BEAM_KINDS].sort());
    expect(beamsOfSky(99)).toBe(beamsOfSky(11));
  });
});

describe('the names', () => {
  it('everything is named in both languages, and nothing twice', () => {
    const all = [...Object.values(CLOUD_NAMES), ...BOSS_NAMES, ...Object.values(BEAM_NAMES), ...SKY_NAMES.map((s) => s.title), ...Object.values(SHAPE_NAMES)];
    for (const t of all) { expect(t.ro.length).toBeGreaterThan(1); expect(t.en.length).toBeGreaterThan(1); }
    expect(new Set(Object.values(CLOUD_NAMES).map((t) => t.ro)).size).toBe(Object.keys(CLOUDS).length);
    expect(new Set(BOSS_NAMES.map((t) => t.en)).size).toBe(12);
    expect(BOSS_NAMES).toHaveLength(BOSSES.length);
    expect(SKY_NAMES).toHaveLength(SKIES.length);
    expect(Object.keys(CLOUD_TIPS).sort()).toEqual(Object.keys(CLOUDS).sort());
  });

  it('no word of it is unkind', () => {
    const words = [...Object.values(CLOUD_NAMES), ...Object.values(CLOUD_TIPS), ...BOSS_NAMES, ...Object.values(BEAM_NAMES), ...SKY_NAMES.flatMap((s) => [s.title, s.about])];
    for (const t of words) expect(BAD.test(`${t.ro} ${t.en}`), t.en).toBe(false);
  });
});

describe('the formations', () => {
  it.each(SHAPES)('%s has a place for every cloud, all inside the field and apart', (shape) => {
    for (const n of [1, 2, 3, 5, 8, 12, 17, 24]) {
      const base = baseSlots(shape, n);
      expect(base.length, `${shape} ${n}`).toBe(n * 2 + 1);
      expect(baseSlots(shape, n)).toBe(base);
      const out = { x: 0, y: 0 };
      const seen = new Set<string>();
      for (let i = 0; i < n; i++) {
        slotAt(shape, 'still', i, n, 0, out);
        expect(out.x, `${shape} ${n}`).toBeGreaterThanOrEqual(FORM.cx - FORM.maxX - 0.01);
        expect(out.x, `${shape} ${n}`).toBeLessThanOrEqual(FORM.cx + FORM.maxX + 0.01);
        expect(out.y, `${shape} ${n}`).toBeGreaterThan(0.5);
        expect(out.y, `${shape} ${n}`).toBeLessThan(8.4);
        seen.add(`${out.x.toFixed(2)}/${out.y.toFixed(2)}`);
      }
      expect(seen.size, `${shape} ${n}`).toBe(n);
    }
  });

  it.each(MOTIONS)('%s keeps every cloud in the field and above the rocket', (motion) => {
    const out = { x: 0, y: 0 };
    let moved = false;
    for (const shape of SHAPES) {
      for (let t = 0; t < 2400; t += 37) {
        for (let i = 0; i < 14; i++) {
          slotAt(shape, motion, i, 14, t, out);
          expect(out.x, `${shape} ${motion} ${t}`).toBeGreaterThan(0.3);
          expect(out.x, `${shape} ${motion} ${t}`).toBeLessThan(9.7);
          expect(out.y, `${shape} ${motion} ${t}`).toBeGreaterThan(0.4);
          expect(out.y, `${shape} ${motion} ${t}`).toBeLessThan(8.6);
        }
      }
      slotAt(shape, motion, 0, 14, 0, out);
      const x = out.x;
      const y = out.y;
      slotAt(shape, motion, 0, 14, 333, out);
      moved ||= Math.abs(out.x - x) + Math.abs(out.y - y) > 0.2;
    }
    expect(moved).toBe(motion !== 'still');
  });
});

describe('the wave tables', () => {
  const h = (seed: number) => ({ rng: seed });

  it('mixes kinds by their weights', () => {
    const got = mixKinds(h(3), 400, [['pouter', 3], ['hailer', 1]]);
    const pouters = got.filter((k) => k === 'pouter').length;
    expect(got).toHaveLength(400);
    expect(pouters).toBeGreaterThan(250);
    expect(pouters).toBeLessThan(350);
  });

  it('hands out gifts by chance', () => {
    expect(waveGifts(h(1), 0, 0)).toEqual([]);
    expect(waveGifts(h(1), 1, 0)).toContain('beam');
    const helps = new Set<string>();
    for (let i = 0; i < 60; i++) for (const g of waveGifts(h(i), 0, 1)) helps.add(g);
    expect(helps.size).toBeGreaterThanOrEqual(3);
  });

  it('builds a sky\'s wave from its tables', () => {
    for (let sky = 0; sky < 12; sky++) {
      const w = skyWave(h(sky + 5), sky, sky * 8, SKIES[sky]!.clouds.slice(0, 2));
      expect(w.type).toBe('form');
      expect(SKIES[sky]!.shapes).toContain(w.shape);
      expect(SKIES[sky]!.motions).toContain(w.motion);
      for (const k of w.kinds) expect([...SKIES[sky]!.clouds, 'pouter']).toContain(k);
    }
    expect(skyWave(h(1), 3, 30, ['umbrella'], { wind: -1 }).wind).toBe(-1);
    expect(formWave('rows', 'still', ['pouter'], { dive: 5 })).toMatchObject({ type: 'form', dive: 5 });
    expect(twistWave('gap', 9)).toMatchObject({ type: 'gap', sec: 9 });
  });

  it('the endless sky goes round the skies, with a twist every fifth wave and a big cloud every tenth', () => {
    expect(endlessSky(0)).toBe(0);
    expect(endlessSky(4)).toBe(1);
    expect(endlessSky(48)).toBe(0);
    const types: string[] = [];
    const g = h(9);
    for (let w = 0; w < 40; w++) types.push(endlessWave(g, w, 'classic').type);
    expect(types[9]).toBe('boss');
    expect(types[19]).toBe('boss');
    expect(['meteor', 'bonus', 'gap']).toContain(types[4]);
    expect(types.filter((t) => t === 'form').length).toBe(32);
    const bosses = new Set<number>();
    for (let w = 9; w < 130; w += 10) bosses.add(endlessWave(g, w, 'turbo').boss);
    expect(bosses.size).toBe(12);
    expect(endlessWave(h(2), 30, 'turbo').kinds.length).toBeGreaterThanOrEqual(endlessWave(h(2), 30, 'calm').kinds.length);
  });
});
