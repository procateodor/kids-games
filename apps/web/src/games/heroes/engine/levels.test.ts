import { describe, expect, it } from 'vitest';
import { botMove, carelessMove } from './bot';
import { ENDLESS, configForEndless, configFromLevel } from './config';
import { HEROES_LEVEL_COUNT as HEADLINE } from '../count';
import { GRUMPS, GRUMP_IDS, HERO_IDS, JOINS, STARTERS } from './data';
import { createGame, tick } from './game';
import { LEVELS, STAGES, UNITS, UNIT_COUNT, freshKinds, great, levelById, stageNumber } from './levels';
import { BOSS_NAMES, BOSS_TIPS, FAMILY_NAMES, FORM_TIPS, GRUMP_HABIT, GRUMP_NAMES, HERO_NAMES, MOMENT_TIP, SPECIAL_NAMES, STAGE_NAMES, UNIT_ABOUT, UNIT_NAMES } from './names';
import { HERO_WHAT } from '../camp/strings';
import { EMPTY_SAVE, applyRewards, type Save } from './save';
import { endlessStars } from './scoring';
import { playStage, spend } from './sim';
import type { LevelDef, Text } from './types';

const both = (t: Text | undefined): boolean => !!t && t.ro.length > 0 && t.en.length > 0;

describe('the road', () => {
  it('has twelve lands of eight stages, the eighth of each its boss', () => {
    expect(LEVELS).toHaveLength(STAGES);
    expect(HEADLINE).toBe(STAGES);
    expect(UNITS).toHaveLength(UNIT_COUNT);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(STAGES);
    LEVELS.forEach((l, i) => {
      expect(l.id).toBe(`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`);
      expect(stageNumber(l.id)).toBe(i + 1);
      expect(!!l.boss).toBe(l.index === 8);
      expect(l.bossId).toBe(l.boss ? l.unit - 1 : -1);
      expect(l.rivals.some((r) => r.kind === 'boss')).toBe(!!l.boss);
      expect(both(l.title)).toBe(true);
      expect(l.parSec).toBeLessThan(l.clockSec);
      expect(l.coins).toBeGreaterThan(0);
      // nobody shares a cell
      expect(new Set(l.rivals.map((r) => `${r.col},${r.lane}`)).size).toBe(l.rivals.length);
      for (const r of l.rivals) { expect(r.col).toBeGreaterThanOrEqual(0); expect(r.col).toBeLessThan(3); expect(r.lane).toBeGreaterThanOrEqual(0); expect(r.lane).toBeLessThan(3); }
    });
    expect(levelById('u7-3')?.unit).toBe(7);
    expect(levelById('nope')).toBeUndefined();
  });

  it('gets harder along the way, and pays more', () => {
    for (let i = 8; i < STAGES; i++) {
      expect(LEVELS[i]!.rivalK).toBeGreaterThan(LEVELS[i - 8]!.rivalK);
      expect(LEVELS[i]!.power).toBeGreaterThan(LEVELS[i - 8]!.power);
      expect(LEVELS[i]!.coins).toBeGreaterThan(LEVELS[i - 8]!.coins);
    }
  });

  it('brings the sixteen kinds of Grump one at a time, each with a word about its habit', () => {
    const seen = new Set<string>();
    for (const l of LEVELS) {
      const fresh = l.rivals.map((r) => r.kind).filter((k) => k !== 'boss' && !seen.has(k));
      const news = new Set(fresh);
      // the first land teaches by hand; after it a stage brings one new kind at most, and says so
      if (l.unit > 1) {
        expect(news.size, l.id).toBeLessThanOrEqual(1);
        if (news.size) { expect(freshKinds(l.unit)).toContain(fresh[0]); expect(both(l.tip), l.id).toBe(true); }
      }
      for (const k of news) seen.add(k);
    }
    expect([...seen].sort()).toEqual([...GRUMP_IDS].sort());
    expect(LEVELS[0]!.rivals.map((r) => r.kind)).toEqual(['mof', 'mof']);
    for (let i = 0; i < 8; i++) expect(both(LEVELS[i]!.tip), `u1-${i + 1}`).toBe(true);
    for (const l of LEVELS) if (l.boss) expect(l.tip).toBe(BOSS_TIPS[l.unit - 1]);
  });

  /** What the tip of a stage with a way of its own says, held against who stands where. */
  const SAYS: Record<keyof typeof FORM_TIPS, (l: LevelDef, at: (col: number, lane: number) => string) => boolean> = {
    same: (l) => new Set(l.rivals.map((r) => r.kind)).size === 1,
    sides: (l) => l.rivals.every((r) => r.lane !== 1) && l.rivals.some((r) => r.lane === 0) && l.rivals.some((r) => r.lane === 2),
    near: (l) => l.rivals.every((r) => r.col < 2),
    wall: (l) => l.rivals.filter((r) => r.col === 0).length === 3 && l.rivals.length > 3,
    few: (l) => l.rivals.length === 3 && (l.heft ?? 1) > 1,
    pairs: (l, at) => l.rivals.length === 6 && [0, 1, 2].every((lane) => at(0, lane) !== '' && at(0, lane) === at(2, lane)),
    middle: (l, at) => at(1, 1) === 'ghem' && l.rivals.length >= 6,
    arrow: (l) => l.rivals.filter((r) => r.col === 0).length === 1 && l.rivals.length >= 5,
    far: (l) => l.rivals.every((r) => r.col > 0),
    corners: (l) => l.rivals.length === 4 && l.rivals.every((r) => r.col !== 1 && r.lane !== 1),
    row: (l) => l.rivals.length === 3 && l.rivals.every((r) => r.lane === 1),
    full: (l) => l.rivals.length === 9 && (l.heft ?? 1) < 1,
    meadow: (l) => l.rivals.every((r) => GRUMPS[r.kind].fam === 0),
    pond: (l) => l.rivals.every((r) => GRUMPS[r.kind].fam === 1),
    forest: (l) => l.rivals.every((r) => GRUMPS[r.kind].fam === 2),
    sky: (l) => l.rivals.every((r) => GRUMPS[r.kind].fam === 3),
  };

  it('has another kind of Grump, a great move or a way of its own in every stage: none holds only what the two before it held, stood as they were', () => {
    const kinds = (l: LevelDef): string[] => l.rivals.map((r) => r.kind);
    const wayOf = (l: LevelDef): string => (Object.keys(FORM_TIPS) as Array<keyof typeof FORM_TIPS>).find((k) => l.tip?.ro.startsWith(FORM_TIPS[k].ro)) ?? '';
    const used = new Set<string>();
    LEVELS.forEach((l, i) => {
      const way = wayOf(l);
      if (way) {
        used.add(way);
        expect(SAYS[way as keyof typeof SAYS](l, (col, lane) => l.rivals.find((r) => r.col === col && r.lane === lane)?.kind ?? ''), `${l.id} ${way}`).toBe(true);
        expect(l.tip!.en.startsWith(FORM_TIPS[way as keyof typeof FORM_TIPS].en), l.id).toBe(true);
        // once a land
        for (const o of LEVELS) if (o !== l && o.unit === l.unit) expect(wayOf(o), `${l.id} ${o.id}`).not.toBe(way);
        return;
      }
      // the first land teaches by hand and the second's second stage brings the good moments; the others bring a great move or a kind the two before did not have
      if (l.unit === 1 || l.boss || l.great || l.id === 'u2-2') return;
      const before = new Set(LEVELS.slice(i - 2, i).flatMap(kinds));
      expect(kinds(l).some((k) => !before.has(k)), l.id).toBe(true);
    });
    expect(used.size).toBe(Object.keys(FORM_TIPS).length);
  });

  it('marks the stages with a great move (none before the third land, two a land and then three, never a boss’s) and says so before they begin', () => {
    const marked = LEVELS.filter((l) => l.great);
    expect(marked).toHaveLength(26);
    for (const l of LEVELS) {
      expect(!!l.great, l.id).toBe(great(l.unit, l.index));
      if (!l.great) continue;
      expect(l.boss, l.id).toBeFalsy();
      expect(l.unit, l.id).toBeGreaterThanOrEqual(3);
      expect(l.tip?.ro, l.id).toMatch(/bosumflare mare/);
      expect(l.tip?.en, l.id).toMatch(/big sulk/);
      expect(configFromLevel(l).great, l.id).toBe(true);
    }
    for (let unit = 3; unit <= 12; unit++) expect(marked.filter((l) => l.unit === unit)).toHaveLength(unit < 7 ? 2 : 3);
    // where the good moments begin, the start panel says what they are
    expect(levelById('u2-2')!.tip).toBe(MOMENT_TIP);
  });

  it('says who joins after each of the first ten bosses, and whose badge every stage gives', () => {
    const bosses = LEVELS.filter((l) => l.boss);
    expect(bosses.map((l) => l.joins).filter(Boolean)).toEqual([...JOINS]);
    expect(LEVELS.filter((l) => !l.boss && l.joins)).toHaveLength(0);
    const got = new Map<string, number>();
    LEVELS.forEach((l) => {
      expect(HERO_IDS).toContain(l.badge);
      // never the badge of a hero who joins later along the road
      const at = JOINS.indexOf(l.badge);
      if (at >= 0) expect(l.unit, l.id).toBeGreaterThan(at + 1);
      got.set(l.badge, (got.get(l.badge) ?? 0) + 2);
    });
    // two badges a stage: enough for the first three friends to reach five stars (nine badges)
    for (const id of STARTERS) expect(got.get(id)).toBeGreaterThanOrEqual(9);
  });

  it('names everything in both languages', () => {
    for (const id of HERO_IDS) { expect(both(HERO_NAMES[id]), id).toBe(true); expect(both(HERO_WHAT[id]), id).toBe(true); expect(both(SPECIAL_NAMES[id]), id).toBe(true); }
    for (const id of GRUMP_IDS) { expect(both(GRUMP_NAMES[id]), id).toBe(true); expect(both(GRUMP_HABIT[id as keyof typeof GRUMP_HABIT]), id).toBe(true); }
    expect(BOSS_NAMES).toHaveLength(12);
    expect(BOSS_TIPS).toHaveLength(12);
    expect(UNIT_NAMES).toHaveLength(12);
    expect(UNIT_ABOUT).toHaveLength(12);
    expect(FAMILY_NAMES).toHaveLength(4);
    for (const row of STAGE_NAMES) { expect(row).toHaveLength(7); for (const t of row) expect(both(t)).toBe(true); }
    expect(new Set(LEVELS.map((l) => l.title.ro)).size).toBe(STAGES);
    for (const l of LEVELS) for (const title of [l.title.ro, l.title.en]) expect(title[0], title).toBe(title[0]!.toUpperCase());
  });

  it('uses no word of a rough game', () => {
    const rough = /\b(fight|kill|enemy|enemies|weapon|damage|die|dies|dead|attack|hurt|luptă|lupta|omoară|dușman|inamic|armă|moare|atac|rănit)\w*/i;
    const all: Text[] = [...Object.values(HERO_NAMES), ...Object.values(HERO_WHAT), ...Object.values(SPECIAL_NAMES), ...Object.values(GRUMP_NAMES), ...Object.values(GRUMP_HABIT), ...BOSS_NAMES, ...BOSS_TIPS, ...Object.values(FORM_TIPS), ...UNIT_NAMES, ...UNIT_ABOUT, ...STAGE_NAMES.flat(), ...LEVELS.flatMap((l) => (l.tip ? [l.tip] : []))];
    for (const t of all) { expect(t.ro).not.toMatch(rough); expect(t.en).not.toMatch(rough); }
  });
});

describe('a match always ends', () => {
  it('no stage runs past its clock, whoever plays and however weak the team', () => {
    let strong: Save = EMPTY_SAVE;
    for (let i = 0; i < STAGES; i++) strong = spend(applyRewards(strong, { stage: i + 1, won: true, stars: 3 }).save);
    for (const i of [0, 7, 20, 47, 71, 95]) {
      const def = LEVELS[i]!;
      for (const save of [EMPTY_SAVE, strong]) for (const bot of [botMove, carelessMove]) {
        const s = playStage(def, save, bot);
        expect(s.status, def.id).not.toBe('playing');
        expect(s.step, def.id).toBeLessThanOrEqual(def.clockSec * 60);
      }
    }
  }, 60_000);

  it('a stage is the same stage every time', () => {
    const run = () => { const s = createGame(configFromLevel(LEVELS[30]!)); for (let i = 0; i < 3000 && s.status === 'playing'; i++) { botMove(s); tick(s); } return `${s.step} ${s.score} ${s.status}`; };
    expect(run()).toBe(run());
  });
});

describe('the Cloud Tower, each way', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('%s: the bot climbs, the run ends, the first star is within reach', (difficulty) => {
    let best = 0;
    for (const seed of [11, 12]) {
      const s = createGame(configForEndless(difficulty, seed));
      const cap = 40 * (ENDLESS[difficulty].clockSec * 60 + 200);
      for (let i = 0; i < cap && s.status === 'playing'; i++) { botMove(s); tick(s); }
      expect(s.status).toBe('lost');
      expect(s.floor).toBeGreaterThan(1);
      best = Math.max(best, endlessStars(s));
    }
    expect(best).toBeGreaterThanOrEqual(difficulty === 'turbo' ? 0 : 1);
    expect(ENDLESS[difficulty].starsAt[0]).toBeLessThan(ENDLESS[difficulty].starsAt[1]);
  }, 60_000);

  it('is harder the harder it is called', () => {
    expect(ENDLESS.calm.base).toBeLessThan(ENDLESS.classic.base);
    expect(ENDLESS.classic.climb).toBeLessThan(ENDLESS.turbo.climb);
    expect(ENDLESS.calm.rest).toBeGreaterThan(ENDLESS.turbo.rest);
  });
});
