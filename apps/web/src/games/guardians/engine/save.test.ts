import { describe, expect, it } from 'vitest';
import { MAX_TIER, PARTS, PART_IDS, PART_PRICES, PILOTS, PILOT_IDS, ROCKETS, ROCKET_IDS } from './data';
import { BASE_LOADOUT, EMPTY_SAVE, STAGES, applyRewards, firstBonus, lent, loadoutOf, pilotOpen, readSave, rocketOpen, starBonus, starsOf, type Save } from './save';
import { buyPart, partPrice, partWaits, pickPilot, pickRocket } from './shop';
import { spend, tiers } from './sim';

const rich: Save = { ...EMPTY_SAVE, drops: 100_000, cleared: 96 };

describe('reading what was kept', () => {
  it('never throws, whatever it is given', () => {
    const junk: unknown[] = [undefined, null, 0, 'x', [], [1, 2], true, () => 1, { drops: 'many' }, { parts: 7 }, { parts: { nose: 99, hull: -3, wings: NaN, engine: '2', lamp: 1.9 } },
      { rocket: 'ufo', pilot: 42 }, { stars: 12 }, { stars: '39x1'.repeat(80) }, { cleared: Infinity, drops: -5 }, JSON.parse('{"__proto__":{"drops":5}}')];
    for (const raw of junk) {
      const save = readSave(raw);
      expect(save.v).toBe(1);
      expect(Number.isInteger(save.drops) && save.drops >= 0).toBe(true);
      for (const p of PART_IDS) expect(save.parts[p] >= 0 && save.parts[p] <= MAX_TIER && Number.isInteger(save.parts[p])).toBe(true);
      expect(ROCKET_IDS).toContain(save.rocket);
      expect(PILOT_IDS).toContain(save.pilot);
      expect(save.cleared >= 0 && save.cleared <= STAGES).toBe(true);
      expect(/^[0-3]*$/.test(save.stars) && save.stars.length <= STAGES).toBe(true);
      expect(() => loadoutOf(save)).not.toThrow();
    }
    expect(readSave(undefined)).toEqual(EMPTY_SAVE);
    expect(readSave({ parts: { nose: 99, lamp: 1.9 } }).parts).toMatchObject({ nose: MAX_TIER, lamp: 1, hull: 0 });
  });

  it('keeps a whole save as it is', () => {
    const save: Save = { v: 1, drops: 321, parts: { nose: 2, hull: 3, wings: 1, engine: 0, lamp: 5 }, rocket: 'bondar', pilot: 'nori', cleared: 20, stars: '3321' };
    expect(readSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it('a rocket or a pilot not opened yet falls back to the first', () => {
    expect(readSave({ rocket: 'sapunel', pilot: 'oac', cleared: 3 })).toMatchObject({ rocket: 'scanteia', pilot: 'sori' });
    expect(readSave({ rocket: 'sapunel', pilot: 'oac', cleared: 96 })).toMatchObject({ rocket: 'sapunel', pilot: 'oac' });
  });
});

describe('the rocket a save gives', () => {
  it('every tier of every part is at least as good as the one before', () => {
    for (const part of PART_IDS) {
      for (let t = 1; t <= MAX_TIER; t++) {
        const a = loadoutOf({ ...EMPTY_SAVE, parts: { ...EMPTY_SAVE.parts, [part]: t - 1 } });
        const b = loadoutOf({ ...EMPTY_SAVE, parts: { ...EMPTY_SAVE.parts, [part]: t } });
        expect(b.bubbles >= a.bubbles && b.power >= a.power && b.strength >= a.strength && b.speed >= a.speed && b.magnet >= a.magnet && b.flashes >= a.flashes && b.need <= a.need, `${part} ${t}`).toBe(true);
        expect(JSON.stringify(b), `${part} ${t}`).not.toBe(JSON.stringify(a));
      }
    }
    for (const list of Object.values(PARTS).flatMap((p) => Object.values(p))) expect(list).toHaveLength(MAX_TIER + 1);
  });

  it('rockets differ by their traits and pilots by their perks', () => {
    const of = (more: Partial<Save>) => loadoutOf({ ...rich, ...more });
    expect(of({ rocket: 'bondar' }).bubbles).toBe(BASE_LOADOUT.bubbles + ROCKETS.bondar.bubbles);
    expect(of({ rocket: 'bondar' }).speed).toBeLessThan(BASE_LOADOUT.speed);
    expect(of({ rocket: 'randunica' }).speed).toBeGreaterThan(BASE_LOADOUT.speed);
    expect(of({ rocket: 'randunica' }).bubbles).toBeGreaterThanOrEqual(2);
    expect(of({ rocket: 'sapunel' })).toMatchObject({ beam: 'bubble' });
    expect(BASE_LOADOUT.flashes).toBe(PARTS.lamp.flashes[0]! + 1);
    expect(of({ pilot: 'nori' })).toMatchObject({ keepPower: true, flashes: BASE_LOADOUT.flashes - 1 });
    expect(of({ pilot: 'tup' }).comboHold).toBeGreaterThan(BASE_LOADOUT.comboHold);
    expect(of({ pilot: 'tup' }).pointsK).toBeGreaterThan(1);
    expect(of({ pilot: 'oac' }).magnet).toBeGreaterThan(BASE_LOADOUT.magnet);
    expect(of({ pilot: 'oac' }).fallK).toBeLessThan(1);
  });

  it('rockets and pilots open at their stages, the first of each from the start', () => {
    expect(ROCKET_IDS.filter((id) => rocketOpen(EMPTY_SAVE, id))).toEqual(['scanteia']);
    expect(PILOT_IDS.filter((id) => pilotOpen(EMPTY_SAVE, id))).toEqual(['sori']);
    for (const id of ROCKET_IDS) expect(rocketOpen({ ...EMPTY_SAVE, cleared: ROCKETS[id].opens }, id)).toBe(true);
    for (const id of PILOT_IDS) expect(pilotOpen({ ...EMPTY_SAVE, cleared: PILOTS[id].opens }, id)).toBe(true);
    expect(pickRocket(EMPTY_SAVE, 'bondar')).toBe(EMPTY_SAVE);
    expect(pickPilot(EMPTY_SAVE, 'oac')).toBe(EMPTY_SAVE);
    expect(pickRocket(rich, 'bondar').rocket).toBe('bondar');
    expect(pickPilot(rich, 'oac').pilot).toBe('oac');
  });
});

describe('the rewards', () => {
  it('what was gathered is kept, won or not', () => {
    const { save, won } = applyRewards(EMPTY_SAVE, { stage: 1, won: false, stars: 0, drops: 12 });
    expect(save).toMatchObject({ drops: 12, cleared: 0, stars: '' });
    expect(won).toMatchObject({ gathered: 12, first: 0, stars: 0, total: 12 });
  });

  it('the first finish gives more than a replay, and each star pays once', () => {
    const a = applyRewards(EMPTY_SAVE, { stage: 5, won: true, stars: 2, drops: 10 });
    expect(a.won).toMatchObject({ gathered: 10, first: firstBonus(5), stars: 2 * starBonus(5) });
    expect(a.save.cleared).toBe(5);
    expect(starsOf(a.save, 5)).toBe(2);
    const b = applyRewards(a.save, { stage: 5, won: true, stars: 2, drops: 10 });
    expect(b.won).toMatchObject({ first: 0, stars: 0, total: 10 });
    expect(b.won.total).toBeLessThan(a.won.total);
    const c = applyRewards(b.save, { stage: 5, won: true, stars: 3, drops: 0 });
    expect(c.won).toMatchObject({ first: 0, stars: starBonus(5), total: starBonus(5) });
    expect(starsOf(c.save, 5)).toBe(3);
    // fewer stars later never take any away
    expect(starsOf(applyRewards(c.save, { stage: 5, won: true, stars: 1, drops: 0 }).save, 5)).toBe(3);
  });

  it('an endless run gives what it gathered and nothing else', () => {
    const { save, won } = applyRewards(EMPTY_SAVE, { stage: 0, won: true, stars: 3, drops: 44 });
    expect(save).toMatchObject({ drops: 44, cleared: 0, stars: '' });
    expect(won.total).toBe(44);
  });

  it('says what a finish opened', () => {
    const before: Save = { ...EMPTY_SAVE, cleared: ROCKETS.bondar.opens - 1, stars: '1'.repeat(ROCKETS.bondar.opens - 1) };
    expect(applyRewards(before, { stage: ROCKETS.bondar.opens, won: true, stars: 1, drops: 0 }).won.rockets).toEqual(['bondar']);
    const p: Save = { ...EMPTY_SAVE, cleared: PILOTS.nori.opens - 1 };
    expect(applyRewards(p, { stage: PILOTS.nori.opens, won: true, stars: 1, drops: 0 }).won.pilots).toEqual(['nori']);
    expect(applyRewards(p, { stage: 1, won: true, stars: 1, drops: 0 }).won.pilots).toEqual([]);
  });

  it('later stages give more, and nonsense gives nothing', () => {
    expect(firstBonus(90)).toBeGreaterThan(firstBonus(2));
    expect(starBonus(90)).toBeGreaterThan(starBonus(2));
    expect(applyRewards(EMPTY_SAVE, { stage: 999, won: true, stars: 9, drops: -4 }).save.drops).toBeGreaterThan(0);
    expect(applyRewards(EMPTY_SAVE, { stage: NaN, won: true, stars: NaN, drops: NaN }).save).toEqual(EMPTY_SAVE);
    expect(applyRewards(EMPTY_SAVE, { stage: 0, won: false, stars: 0, drops: 1e12 }).save.drops).toBeLessThanOrEqual(999_999);
  });
});

describe('the hangar', () => {
  it('a part goes up a tier for its price, shown before', () => {
    const save: Save = { ...EMPTY_SAVE, drops: PART_PRICES[0]! };
    expect(partPrice(save, 'hull')).toBe(PART_PRICES[0]);
    const next = buyPart(save, 'hull')!;
    expect(next).toMatchObject({ drops: 0, parts: { hull: 1, nose: 0 } });
    expect(save.parts.hull).toBe(0);
    expect(partPrice(next, 'hull')).toBe(PART_PRICES[1]);
    expect(buyPart(next, 'hull')).toBeNull();
  });

  it('a part with every tier cannot be bought again', () => {
    let save = rich;
    for (let i = 0; i < MAX_TIER; i++) save = buyPart(save, 'lamp')!;
    expect(save.parts.lamp).toBe(MAX_TIER);
    expect(partPrice(save, 'lamp')).toBeNull();
    expect(buyPart(save, 'lamp')).toBeNull();
    expect(rich.drops - save.drops).toBe(PART_PRICES.reduce((a, b) => a + b, 0));
  });

  it('prices rise from tier to tier', () => {
    for (let i = 1; i < PART_PRICES.length; i++) expect(PART_PRICES[i]!).toBeGreaterThan(PART_PRICES[i - 1]!);
  });

  it('the simulated player spends what it can, lowest tier first', () => {
    const got = spend({ ...EMPTY_SAVE, drops: PART_PRICES[0]! * 5 + PART_PRICES[1]! });
    expect(tiers(got)).toBe(6);
    expect(got.parts.nose).toBe(2);
    expect(got.drops).toBe(0);
    expect(tiers(spend(rich))).toBe(25);
  });
});

describe('the parts a lost stage lends', () => {
  const all = (n: number): Save['parts'] => ({ nose: n, hull: n, wings: n, engine: n, lamp: n });
  it('fill what is missing for that stage by how often it was lost; nothing is spent', () => {
    const save: Save = { ...EMPTY_SAVE, drops: 500 };
    expect(lent(save, 41, 0)).toBe(save);
    expect([1, 2, 3].map((help) => lent(save, 41, help).parts)).toEqual([all(2), all(3), all(5)]);
    expect(lent(save, 96, 3)).toMatchObject({ drops: 500, parts: all(MAX_TIER) });
    expect(save.parts).toEqual(all(0));
  });
  it('a hangar that is as far as the path is lent nothing at the first help', () => {
    let save = EMPTY_SAVE;
    for (let stage = 1; stage <= STAGES; stage++) {
      if (stage > 8) expect(lent(save, stage, 1).parts).toEqual(save.parts);
      save = spend(applyRewards(save, { stage, won: true, stars: 2, drops: 25 }).save);
    }
  });
  it('the sign that something waits shows when the drops would pay for a part, and not when all are bought', () => {
    expect([59, 60].map((drops) => partWaits({ ...EMPTY_SAVE, drops }))).toEqual([false, true]);
    expect(partWaits({ ...rich, parts: all(MAX_TIER) })).toBe(false);
  });
});
