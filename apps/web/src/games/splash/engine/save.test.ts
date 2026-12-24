import { describe, expect, it } from 'vitest';
import {
  BASE_LOADOUT, BRANCHES, EMPTY_SAVE, HERO_IDS, HEROES, ITEM_IDS, ITEMS, MAX_TIER, SLOTS, STAGES, TALENT_IDS, TALENT_PRICES, TIER_PRICES, TREE, applyRewards, campWaits, firstBonus, helpFor, heroOpen, lent, loadoutOf, owns, readSave, stageHero, stageItem, starBonus, starsOf, tierPrice, type Save,
} from './save';
import { buyItem, buyTalent, buyTier, pickHero, talentNext, talentPrice, wear } from './shop';

const rich = (coins: number, more: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, coins, ...more });

describe('splash save: reading', () => {
  it('makes a whole save of nothing, of rubbish and of an old shape, and never throws', () => {
    for (const raw of [undefined, null, 7, 'x', [], {}, { coins: 'many', gear: 3, tiers: null, owned: 'all', talents: [1, 2], stars: 9, hero: {} }]) {
      expect(readSave(raw)).toEqual(EMPTY_SAVE);
    }
    const odd = readSave({ coins: 12.9, hero: 'nori', gear: { sprayer: 'bubbler', hat: 'straw', boots: 'cap' }, tiers: { sprayer: 99, hat: -3 }, owned: ['straw', 'straw', 'can', 'nope'], talents: ['towel', 'shine1', 'wash2'], cleared: 500, stars: '32x1' });
    expect(odd.coins).toBe(12);
    expect(odd.hero).toBe('nori');
    expect(odd.gear).toEqual({ sprayer: 'can', hat: 'straw', boots: 'sandals', pack: 'sack' });
    expect(odd.tiers).toEqual({ sprayer: MAX_TIER, hat: 0, boots: 0, pack: 0 });
    expect(odd.owned).toEqual(['straw']);
    // a talent stands only on the one before it
    expect(odd.talents).toEqual(['shine1', 'towel']);
    expect(odd.cleared).toBe(STAGES);
    expect(odd.stars).toBe('3201');
    expect(readSave({ hero: 'mimi', cleared: 3 }).hero).toBe('oac');
    expect(readSave(odd)).toEqual(odd);
  });
});

describe('splash save: rewards', () => {
  it('keeps what was gathered, won or not, and gives the first finish and each new star once', () => {
    const lost = applyRewards(EMPTY_SAVE, { stage: 3, won: false, stars: 0, coins: 7 });
    expect(lost.won).toMatchObject({ gathered: 7, first: 0, stars: 0, total: 7 });
    expect(lost.save.coins).toBe(7);
    expect(lost.save.cleared).toBe(0);
    const first = applyRewards(EMPTY_SAVE, { stage: 3, won: true, stars: 2, coins: 10 });
    expect(first.won).toMatchObject({ gathered: 10, first: firstBonus(3), stars: 2 * starBonus(3) });
    expect(first.save.cleared).toBe(3);
    expect(starsOf(first.save, 3)).toBe(2);
    const again = applyRewards(first.save, { stage: 3, won: true, stars: 3, coins: 10 });
    expect(again.won).toMatchObject({ first: 0, stars: starBonus(3), total: 10 + starBonus(3) });
    const worse = applyRewards(again.save, { stage: 3, won: true, stars: 1, coins: 4 });
    expect(worse.won.total).toBe(4);
    expect(starsOf(worse.save, 3)).toBe(3);
    expect(applyRewards(EMPTY_SAVE, { stage: 0, won: true, stars: 3, coins: 30 }).save).toMatchObject({ coins: 30, cleared: 0, stars: '' });
  });

  it('gives the stated gear and friends at the stated trails, once', () => {
    expect(stageItem(8)).toBe('straw');
    expect(stageHero(16)).toBe('tup');
    const got = applyRewards(rich(0, { cleared: 7 }), { stage: 8, won: true, stars: 1, coins: 0 });
    expect(got.won.items).toEqual(['straw']);
    expect(owns(got.save, 'straw')).toBe(true);
    expect(applyRewards(got.save, { stage: 8, won: true, stars: 1, coins: 0 }).won.items).toEqual([]);
    const tup = applyRewards(rich(0, { cleared: 15 }), { stage: 16, won: true, stars: 1, coins: 0 });
    expect(tup.won.heroes).toEqual(['tup']);
    expect(heroOpen(tup.save, 'tup')).toBe(true);
    expect(heroOpen(tup.save, 'mimi')).toBe(false);
    // every piece of gear comes from the start, from a stated trail or from the shop at a shown price
    for (const id of ITEM_IDS) {
      const d = ITEMS[id];
      expect([d.stage !== undefined, d.price !== undefined, !d.stage && !d.price].filter(Boolean).length, id).toBe(1);
      if (d.stage) expect(d.stage).toBeLessThanOrEqual(STAGES);
    }
    expect(HERO_IDS.map((h) => HEROES[h].opens)).toEqual([0, 16, 32, 48]);
    for (const slot of SLOTS) expect(ITEM_IDS.filter((id) => ITEMS[id].slot === slot).length).toBeGreaterThanOrEqual(4);
  });
});

describe('splash save: the camp', () => {
  it('raises a slot a tier at a time, at the shown price, to the top', () => {
    expect(buyTier(EMPTY_SAVE, 'hat')).toBeNull();
    let save = rich(TIER_PRICES.reduce((a, b) => a + b, 0));
    for (let i = 0; i < MAX_TIER; i++) { expect(tierPrice(save, 'hat')).toBe(TIER_PRICES[i]); save = buyTier(save, 'hat')!; }
    expect(save.coins).toBe(0);
    expect(save.tiers.hat).toBe(MAX_TIER);
    expect(tierPrice(save, 'hat')).toBeNull();
    expect(buyTier(rich(9999, { tiers: save.tiers }), 'hat')).toBeNull();
  });

  it('teaches the talents of a branch in order', () => {
    expect(TALENT_IDS.length).toBe(16);
    expect(BRANCHES.every((b) => TREE[b].length === 4)).toBe(true);
    expect(talentPrice('second')).toBe(TALENT_PRICES[3]);
    expect(talentNext(EMPTY_SAVE, 'towel')).toBe(false);
    expect(buyTalent(rich(9999), 'towel')).toBeNull();
    expect(buyTalent(rich(10), 'shine1')).toBeNull();
    const one = buyTalent(rich(60), 'shine1')!;
    expect(one.coins).toBe(60 - TALENT_PRICES[0]);
    expect(talentNext(one, 'towel')).toBe(true);
    expect(buyTalent(one, 'shine1')).toBeNull();
  });

  it('sells only what has a price, and lets a hero wear only what it owns', () => {
    expect(buyItem(rich(9999), 'fan')).toBeNull();
    expect(buyItem(rich(10), 'quick')).toBeNull();
    const got = buyItem(rich(ITEMS.quick.price!), 'quick')!;
    expect(got.coins).toBe(0);
    expect(got.gear.sprayer).toBe('quick');
    expect(buyItem(rich(9999, { owned: got.owned }), 'quick')).toBeNull();
    expect(wear(got, 'can').gear.sprayer).toBe('can');
    expect(wear(EMPTY_SAVE, 'crown')).toBe(EMPTY_SAVE);
    expect(pickHero(EMPTY_SAVE, 'nori')).toBe(EMPTY_SAVE);
    expect(pickHero(rich(0, { cleared: 48 }), 'nori').hero).toBe('nori');
  });

  it('turns a save into what the hero starts with', () => {
    expect(BASE_LOADOUT).toMatchObject({ hero: 'oac', sprayer: 'can', shine: 4, wash: 1, rate: 22, second: false, card4: 0, bubble: false, mender: false });
    const full = loadoutOf(rich(0, { cleared: 80, hero: 'nori', gear: { sprayer: 'long', hat: 'straw', boots: 'springs', pack: 'soap' }, owned: ['long', 'straw', 'springs', 'soap'], tiers: { sprayer: 5, hat: 5, boots: 5, pack: 5 }, talents: [...TALENT_IDS] }));
    expect(full.shine).toBe(3 + 1 + 1 + 2);
    expect(full.wash).toBeCloseTo(1.6 * 1.5 * 1.2 * 1.2);
    expect(full.settle).toBe(1);
    expect(full).toMatchObject({ second: true, bubble: true, card4: 3, xpK: 1.12, bossK: 1.2 });
    expect(loadoutOf(rich(0, { cleared: 16, hero: 'tup' })).speed).toBeGreaterThan(BASE_LOADOUT.speed * 1.1);
    expect(loadoutOf(rich(0, { cleared: 32, hero: 'mimi' })).mender).toBe(true);
    expect(loadoutOf(rich(0, { owned: ['crown'], gear: { ...EMPTY_SAVE.gear, hat: 'crown' } })).card4).toBe(2);
  });
});

describe('splash save: a trail lost', () => {
  const lost = (stage: number) => ({ stage, won: false, stars: 0, coins: 4 });
  it('is remembered up to two times running until it is finished; all the help there is fades by a step a trail won', () => {
    let save = applyRewards(EMPTY_SAVE, lost(5)).save;
    expect([helpFor(save, 5), helpFor(save, 6), helpFor(save, 0)]).toEqual([1, 0, 0]);
    save = applyRewards(applyRewards(save, lost(5)).save, lost(5)).save;
    expect(helpFor(save, 5)).toBe(2);
    // finishing another trail in between does not take it away; finishing this one does
    save = applyRewards(save, { stage: 2, won: true, stars: 1, coins: 0 }).save;
    expect(helpFor(save, 5)).toBe(2);
    expect(helpFor(applyRewards(save, { stage: 5, won: true, stars: 2, coins: 0 }).save, 5)).toBe(0);
    const on = applyRewards(save, { stage: 5, won: true, stars: 2, coins: 0 }).save;
    expect(helpFor(on, 6)).toBe(1);
    expect(applyRewards(on, { stage: 6, won: true, stars: 2, coins: 0 }).save).toMatchObject({ lostAt: 0, lost: 0 });
    expect(applyRewards({ ...save, lostAt: STAGES }, { stage: STAGES, won: true, stars: 2, coins: 0 }).save).toMatchObject({ lostAt: 0, lost: 0 });
    // another trail lost: that one now, from one
    save = applyRewards(save, lost(7)).save;
    expect([helpFor(save, 5), helpFor(save, 7)]).toEqual([0, 1]);
    // the long trail has no such help
    expect(applyRewards(EMPTY_SAVE, lost(0)).save.lost).toBe(0);
    // kept and read back; a save from before it has none
    expect(helpFor(readSave(JSON.parse(JSON.stringify(save))), 7)).toBe(1);
    const old = { ...EMPTY_SAVE, coins: 12 } as Record<string, unknown>;
    delete old.lost; delete old.lostAt;
    expect(readSave(old)).toEqual({ ...EMPTY_SAVE, coins: 12 });
  });
});

describe('what a lost trail lends', () => {
  it('fills the tiers and talents that are missing for that trail, half after one loss and all after two; nothing is spent or kept', () => {
    const lost = (n: number): Save => ({ ...EMPTY_SAVE, coins: 9, lostAt: 64, lost: n });
    expect(lent(lost(0), 64)).toEqual(lost(0));
    expect(lent(lost(1), 64)).toMatchObject({ coins: 9, tiers: { sprayer: 2, hat: 2, boots: 2, pack: 2 } });
    expect(lent(lost(1), 64).talents).toHaveLength(8);
    expect(lent(lost(2), 64)).toMatchObject({ coins: 9, tiers: { sprayer: 4, hat: 4, boots: 4, pack: 4 } });
    expect(lent(lost(2), 64).talents).toHaveLength(16);
    // another trail, and a camp that is that far already, are lent nothing
    expect(lent(lost(2), 65)).toEqual(lost(2));
    const far: Save = { ...lost(2), tiers: { sprayer: 5, hat: 5, boots: 5, pack: 5 }, talents: [...TALENT_IDS] };
    expect(loadoutOf(lent(far, 64))).toEqual(loadoutOf(far));
  });
  it('the sign that something waits says which screen sells it, and rests when nothing can be paid for', () => {
    expect(campWaits(EMPTY_SAVE)).toBeNull();
    expect(campWaits({ ...EMPTY_SAVE, coins: 9999 })).toBe('gear');
    expect(campWaits({ ...EMPTY_SAVE, coins: 9999, tiers: { sprayer: 5, hat: 5, boots: 5, pack: 5 } })).toBe('talents');
    expect(campWaits({ ...EMPTY_SAVE, coins: 9999, tiers: { sprayer: 5, hat: 5, boots: 5, pack: 5 }, talents: [...TALENT_IDS] })).toBeNull();
  });
});
