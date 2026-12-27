import { describe, expect, it } from 'vitest';
import { GEAR_PRICES, MAX_LEVEL, POOL, STARS_PER_CHOICE, TALENT_PRICES, levelPrice } from './data';
import { LEVELS } from './levels';
import { EMPTY_SAVE, GENTLER, GENTLE_MOST, REPLAY_SHARE, TRY_SHARE, applyRewards, gentle, choicesDue, clearedCount, hasTalent, keepLineup, ownedIds, owns, readSave, roadLevel, starsOf, teamOf, totalStars, towerCoins, type Save } from './save';
import { buyGear, buyLevel, buyTalent, chooseHero, gearPrice, nextChoiceAt, nextLevelPrice, offer, raiseStar, starPrice, talentOpen } from './shop';

const rich = (more: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, coins: 100_000, sparks: 500, ...more });

describe('reading what was kept', () => {
  it('makes a whole save of nothing, of rubbish and of an old shape, and never throws', () => {
    for (const raw of [undefined, null, 0, 'x', [], [1, 2], { coins: 'many' }, { heroes: 7, gear: 'a', lineup: {}, stars: 12, talents: -4 }, { coins: NaN, level: Infinity, sparks: -3 }]) {
      const s = readSave(raw);
      expect(s.v).toBe(1);
      expect(s.coins).toBe(0);
      expect(s.level).toBe(1);
      expect(ownedIds(s)).toEqual(['tup', 'martinel', 'ilinca']);
      expect(s.gear).toEqual([0, 0, 0, 0, 0]);
      expect(s.lineup).toHaveLength(9);
      expect(s.stars).toBe('');
    }
    expect(readSave(EMPTY_SAVE)).toEqual(EMPTY_SAVE);
  });

  it('clamps what is out of range and drops what was not earned', () => {
    const s = readSave({
      coins: 12.7, sparks: 5000, level: 99, gear: [9, -1, 2.5, 'x'], talents: 0b1010, stars: '3x39', auto: true, fast: 'yes',
      heroes: { tup: 9, zuzu: 2, oac: 3, libi: 2, testi: 1, nobody: 3 }, badges: { tup: 4, zuzu: -1, nobody: 2 }, lineup: ['tup', 'tup', 'oac', 'martinel', 'nobody'],
    });
    expect(s.coins).toBe(12);
    expect(s.sparks).toBe(999);
    expect(s.level).toBe(60);
    expect(s.gear).toEqual([5, 0, 2, 0, 0]);
    expect(s.stars).toBe('3030');
    expect(s.heroes.tup).toBe(5);
    // Zuzu joins after the first boss, which was not cheered up; no stars, so no chosen hero either
    expect(owns(s, 'zuzu')).toBe(false);
    expect(owns(s, 'libi')).toBe(false);
    expect(s.badges).toEqual({ tup: 4 });
    expect(s.lineup).toEqual(['tup', '', '', 'martinel', '', '', '', '', '']);
    // a talent without the one before it in its branch does not stand
    expect(s.talents).toBe(0);
    expect(s.auto).toBe(true);
    expect(s.fast).toBe(false);
  });

  it('gives the run a team of plain numbers', () => {
    const t = teamOf(readSave({ level: 4, gear: [1, 2, 0, 0, 0], talents: 0b11, heroes: { tup: 3 } }));
    expect(t.level).toBe(4);
    expect(t.talents.slice(0, 3)).toEqual([true, true, false]);
    expect(t.roster).toContainEqual({ id: 'tup', stars: 3 });
    expect(t.roster).toHaveLength(3);
  });
});

describe('what a stage gives', () => {
  it('a first win gives the coins, a badge of the stage\'s hero and a sparkle for each star; three stars one badge more', () => {
    const def = LEVELS[0]!;
    const a = applyRewards(EMPTY_SAVE, { stage: 1, won: true, stars: 2 });
    expect(a.won).toMatchObject({ coins: def.coins, sparks: 2, first: true, badges: 1, badge: def.badge, joined: '' });
    expect(a.save.coins).toBe(def.coins);
    expect(starsOf(a.save, 1)).toBe(2);
    const b = applyRewards(a.save, { stage: 1, won: true, stars: 3 });
    expect(b.won).toMatchObject({ coins: Math.round(def.coins * REPLAY_SHARE), sparks: 1, first: false, badges: 1 });
    expect(b.save.badges[def.badge]).toBe(2);
    // nothing new the third time but the replay's coins
    const c = applyRewards(b.save, { stage: 1, won: true, stars: 3 });
    expect(c.won).toMatchObject({ sparks: 0, badges: 0, badge: '' });
    expect(c.save.coins).toBe(b.save.coins + Math.round(def.coins * REPLAY_SHARE));
    // a worse replay never takes stars away
    expect(starsOf(applyRewards(b.save, { stage: 1, won: true, stars: 1 }).save, 1)).toBe(3);
  });

  it('a stage not won gives a few coins and nothing else', () => {
    const r = applyRewards(EMPTY_SAVE, { stage: 3, won: false, stars: 0 });
    expect(r.won.coins).toBeGreaterThan(0);
    expect(r.won.coins).toBe(Math.round(LEVELS[2]!.coins * TRY_SHARE));
    expect(r.save.stars).toBe('');
    expect(r.save.sparks).toBe(0);
  });
  it('a try not won gives by how far the team got, and never nothing', () => {
    const def = LEVELS[40]!;
    const full = applyRewards(EMPTY_SAVE, { stage: 41, won: false, stars: 0 }).won.coins;
    expect(full).toBe(Math.round(def.coins * TRY_SHARE));
    expect(applyRewards(EMPTY_SAVE, { stage: 41, won: false, stars: 0, share: 0.5 }).won.coins).toBe(Math.round(def.coins * TRY_SHARE * 0.5));
    // given up at once: one coin, so losing on purpose is no way to fill the purse
    expect(applyRewards(EMPTY_SAVE, { stage: 41, won: false, stars: 0, share: 0 }).won.coins).toBe(1);
    expect(applyRewards(EMPTY_SAVE, { stage: 41, won: false, stars: 0, share: 7 }).won.coins).toBe(full);
    expect(applyRewards(EMPTY_SAVE, { stage: 41, won: false, stars: 0, share: Number.NaN }).won.coins).toBe(full);
  });


  it('a land\'s boss brings its hero along, once', () => {
    const r = applyRewards(EMPTY_SAVE, { stage: 8, won: true, stars: 1 });
    expect(r.won.joined).toBe('zuzu');
    expect(owns(r.save, 'zuzu')).toBe(true);
    expect(applyRewards(r.save, { stage: 8, won: true, stars: 3 }).won.joined).toBe('');
    // and reading the save back keeps the hero
    expect(owns(readSave(r.save), 'zuzu')).toBe(true);
  });

  it('a hero who joins takes a free place on a grid with room, and leaves a full or untouched one as it is', () => {
    const three: Save = { ...EMPTY_SAVE, lineup: ['', '', 'tup', '', '', 'martinel', 'ilinca', '', ''] };
    const boss = applyRewards(three, { stage: 8, won: true, stars: 1 }).save;
    expect(boss.lineup.filter(Boolean)).toHaveLength(4);
    expect(boss.lineup).toContain('zuzu');
    // those already placed did not move
    three.lineup.forEach((id, i) => { if (id) expect(boss.lineup[i]).toBe(id); });
    const picked = chooseHero({ ...three, stars: '3333' }, 'testi')!;
    expect(picked.lineup).toContain('testi');
    const full: Save = { ...boss, stars: '3333', lineup: ['ilinca', '', 'tup', '', 'zuzu', 'martinel', '', '', 'oac'], heroes: { ...boss.heroes, oac: 1 } };
    expect(chooseHero(full, 'testi')!.lineup).toEqual(full.lineup);
    expect(applyRewards(EMPTY_SAVE, { stage: 8, won: true, stars: 1 }).save.lineup).toEqual(EMPTY_SAVE.lineup);
  });

  it('every twelve stars the camp offers a choice of three named heroes, never a draw', () => {
    let s: Save = EMPTY_SAVE;
    expect(choicesDue(s)).toBe(0);
    expect(nextChoiceAt(s)).toBe(STARS_PER_CHOICE);
    let told = false;
    for (let i = 1; i <= 4; i++) { const r = applyRewards(s, { stage: i, won: true, stars: 3 }); s = r.save; told = r.won.choice; }
    expect(totalStars(s)).toBe(12);
    expect(told).toBe(true);
    expect(choicesDue(s)).toBe(1);
    expect(offer(s)).toEqual(POOL.slice(0, 3));
    expect(chooseHero(s, 'lici')).toBeNull();
    const picked = chooseHero(s, 'testi')!;
    expect(owns(picked, 'testi')).toBe(true);
    expect(choicesDue(picked)).toBe(0);
    expect(chooseHero(picked, 'libi')).toBeNull();
    // the one not taken is still on offer next time, with the next of the seven
    expect(offer(picked)).toEqual(['libi', 'cioc', 'bubu']);
    expect(nextChoiceAt(picked)).toBe(2 * STARS_PER_CHOICE);
    expect(owns(readSave(picked), 'testi')).toBe(true);
  });

  it('the tower gives coins for the floors climbed, and no stars of the road', () => {
    const r = applyRewards(EMPTY_SAVE, { stage: 0, won: false, stars: 2, floors: 6 });
    expect(r.won.coins).toBe(towerCoins(6, 1));
    expect(r.save.stars).toBe('');
    expect(r.won.sparks).toBe(0);
  });

  it('counts the stars and the stages won', () => {
    const s = readSave({ stars: '3201' });
    expect(totalStars(s)).toBe(6);
    expect(clearedCount(s)).toBe(3);
  });
});

describe('the road teaches the team too', () => {
  it('with every land won the team has at least three levels more, whatever was bought, and it is told once', () => {
    let save = readSave({ stars: '1111111' });
    expect(save.level).toBe(1);
    const a = applyRewards(save, { stage: 8, won: true, stars: 1 });
    expect([a.save.level, a.won.level]).toEqual([roadLevel(8), 4]);
    // the boss once more: nothing new
    expect(applyRewards(a.save, { stage: 8, won: true, stars: 3 })).toMatchObject({ save: { level: 4 }, won: { level: 0 } });
    // whoever bought more keeps it, and hears nothing of it
    save = readSave({ stars: '1111111', level: 9 });
    expect(applyRewards(save, { stage: 8, won: true, stars: 1 })).toMatchObject({ save: { level: 9 }, won: { level: 0 } });
    // a save kept from before this rule is lifted when it is read
    expect(readSave({ stars: '1'.repeat(40), level: 6 }).level).toBe(16);
    expect(roadLevel(96)).toBeLessThan(MAX_LEVEL);
  });
});

describe('the road teaches the team too', () => {
  it('with every land won the team has at least three levels more, whatever was bought, and it is told once', () => {
    let save = readSave({ stars: '1111111' });
    expect(save.level).toBe(1);
    const a = applyRewards(save, { stage: 8, won: true, stars: 1 });
    expect([a.save.level, a.won.level]).toEqual([roadLevel(8), 4]);
    // the boss once more: nothing new
    expect(applyRewards(a.save, { stage: 8, won: true, stars: 3 })).toMatchObject({ save: { level: 4 }, won: { level: 0 } });
    // whoever bought more keeps it, and hears nothing of it
    save = readSave({ stars: '1111111', level: 9 });
    expect(applyRewards(save, { stage: 8, won: true, stars: 1 })).toMatchObject({ save: { level: 9 }, won: { level: 0 } });
    // a save kept from before this rule is lifted when it is read
    expect(readSave({ stars: '1'.repeat(40), level: 6 }).level).toBe(16);
    expect(roadLevel(96)).toBeLessThan(MAX_LEVEL);
  });
});

describe('the camp\'s shop', () => {
  it('sells the next team level for its shown price, and not without the coins', () => {
    expect(nextLevelPrice(EMPTY_SAVE)).toBe(levelPrice(1));
    expect(buyLevel(EMPTY_SAVE)).toBeNull();
    const s = buyLevel(rich())!;
    expect(s.level).toBe(2);
    expect(s.coins).toBe(100_000 - levelPrice(1));
    expect(nextLevelPrice(rich({ level: 60 }))).toBeNull();
    expect(buyLevel(rich({ level: 60 }))).toBeNull();
    for (let l = 1; l < 59; l++) expect(levelPrice(l + 1)).toBeGreaterThan(levelPrice(l));
  });

  it('sells gear a tier at a time, each role its own', () => {
    let s = rich();
    for (let t = 0; t < 5; t++) { expect(gearPrice(s, 2)).toBe(GEAR_PRICES[t]); s = buyGear(s, 2)!; }
    expect(s.gear).toEqual([0, 0, 5, 0, 0]);
    expect(gearPrice(s, 2)).toBeNull();
    expect(buyGear(s, 2)).toBeNull();
    expect(buyGear(EMPTY_SAVE, 0)).toBeNull();
  });

  it('opens a talent after the one before it in its branch, for sparkles', () => {
    const s = rich();
    expect(talentOpen(s, 0)).toBe(true);
    expect(talentOpen(s, 1)).toBe(false);
    expect(buyTalent(s, 1)).toBeNull();
    const a = buyTalent(s, 0)!;
    expect(hasTalent(a, 0)).toBe(true);
    expect(a.sparks).toBe(500 - TALENT_PRICES[0]!);
    expect(a.coins).toBe(s.coins);
    expect(buyTalent(a, 0)).toBeNull();
    expect(buyTalent(a, 1)!.sparks).toBe(500 - TALENT_PRICES[0]! - TALENT_PRICES[1]!);
    expect(buyTalent({ ...EMPTY_SAVE, sparks: 1 }, 0)).toBeNull();
    expect(buyTalent(s, 12)).toBeNull();
  });

  it('raises a hero\'s friendship with that hero\'s badges only', () => {
    const s = rich({ badges: { tup: 3 } });
    expect(starPrice(s, 'tup')).toBe(1);
    expect(raiseStar(s, 'martinel')).toBeNull();
    const a = raiseStar(s, 'tup')!;
    expect(a.heroes.tup).toBe(2);
    expect(a.badges.tup).toBe(2);
    expect(a.coins).toBe(s.coins);
    const b = raiseStar(a, 'tup')!;
    expect(b.heroes.tup).toBe(3);
    expect(raiseStar(b, 'tup')).toBeNull();
    expect(starPrice(rich({ heroes: { ...EMPTY_SAVE.heroes, tup: 5 } }), 'tup')).toBeNull();
    expect(starPrice(s, 'nori')).toBeNull();
  });

  it('keeps the grid as it was left', () => {
    const s = keepLineup(EMPTY_SAVE, ['', 'ilinca', '', '', '', 'tup', '', 'nori', 'martinel']);
    expect(s.lineup).toEqual(['', 'ilinca', '', '', '', 'tup', '', '', 'martinel']);
  });
  it('every try not won makes that stage gentler by GENTLER the next time, GENTLE_MOST times at the most, until it is won, and two fifths of the rest after that', () => {
    let save = readSave({ stars: '333' });
    expect(gentle(save, 4)).toBe(1);
    save = applyRewards(save, { stage: 4, won: false, stars: 0 }).save;
    expect([save.lostAt, save.lostN]).toEqual([4, 1]);
    expect(gentle(save, 4)).toBeCloseTo(1 - GENTLER);
    // (only that stage)
    expect(gentle(save, 3)).toBe(1);
    expect(gentle(save, 0)).toBe(1);
    for (let i = 0; i < GENTLE_MOST - 1; i++) save = applyRewards(save, { stage: 4, won: false, stars: 0 }).save;
    expect(gentle(save, 4)).toBeCloseTo(1 - GENTLER * GENTLE_MOST);
    // a replay of another stage in between changes nothing; the count is kept through the save's reading
    save = applyRewards(save, { stage: 2, won: true, stars: 3 }).save;
    expect(gentle(readSave(JSON.parse(JSON.stringify(save))), 4)).toBeCloseTo(1 - GENTLER * GENTLE_MOST);
    // (a team left weak wins in the end: each try after those takes two fifths of what is left)
    expect(gentle({ lostAt: 4, lostN: GENTLE_MOST + 2, stars: '333' }, 4)).toBeCloseTo((1 - GENTLER * GENTLE_MOST) * 0.36);
    // a try not won elsewhere starts the count there
    expect(applyRewards(save, { stage: 3, won: false, stars: 0 }).save).toMatchObject({ lostAt: 3, lostN: 1 });
    // won: gone
    save = applyRewards(save, { stage: 4, won: true, stars: 1 }).save;
    expect([save.lostAt, save.lostN]).toEqual([0, 0]);
    expect(gentle(save, 4)).toBe(1);
    // (lost again after that: a replay for the stars is as hard as it was)
    for (let i = 0; i < 6; i++) save = applyRewards(save, { stage: 4, won: false, stars: 0 }).save;
    expect(gentle(save, 4)).toBe(1);
    // a broken count reads as none
    expect(readSave({ lostAt: 500, lostN: -3 })).toMatchObject({ lostAt: 0, lostN: 0 });
    expect(readSave({ lostAt: 5 })).toMatchObject({ lostAt: 0, lostN: 0 });
  });
});
