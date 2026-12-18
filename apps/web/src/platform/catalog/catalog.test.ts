import { availableGrades, bandOf, filterGames, games, getGame, levelIndex, levelsOf, levelsOfBand } from './catalog';
import { quickLaunchTarget } from './quickLaunch';
import { NO_FILTERS, type LevelIndexEntry } from './types';
import { emptyProgress } from '@/platform/progress/progressStore';
import { suggestedNext, competencyCoverage, difficulties } from '@/platform/progress/report';
import type { AttemptRecord, ProgressState } from '@/platform/progress/types';

const nav = getGame('drumul-lui-tup')!;
const bal = getGame('balanta-lui-martinel')!;

// Games are discovered from src/content/games/*.json: the test follows the files instead of counting them.
const gameFiles = Object.keys(import.meta.glob('/src/content/games/*.json')).map((p) => p.replace(/.*\/|\.json$/g, ''));

it('loads every game file, in order, and the level index of all of them', () => {
  expect(games.map((g) => g.id).sort()).toEqual([...gameFiles].sort());
  expect(games.slice(0, 2).map((g) => g.id)).toEqual(['drumul-lui-tup', 'balanta-lui-martinel']);
  expect(games.map((g) => g.order)).toEqual([...games.map((g) => g.order)].sort((a, b) => a - b));
  expect(levelIndex).toHaveLength(games.reduce((n, g) => n + levelsOf(g.id).length, 0));
  for (const g of games) expect(levelsOf(g.id).map((l) => l.order)).toEqual(Array.from({ length: levelsOf(g.id).length }, (_, i) => i + 1));
  expect(levelsOf(nav.id)).toHaveLength(31);
});

describe('filterGames', () => {
  it('each group alone', () => {
    expect(filterGames({ ...NO_FILTERS, ages: ['3-6'] })).toHaveLength(games.length);
    expect(filterGames({ ...NO_FILTERS, subjects: ['orientare-spatiala'] }).map((g) => g.id)).toEqual(['drumul-lui-tup']);
    expect(filterGames({ ...NO_FILTERS, grades: ['clasa-3'] }).map((g) => g.id)).toEqual(['drumul-lui-tup']);
    expect(filterGames({ ...NO_FILTERS, competency: 'ro.mem.cp.1.4' }).map((g) => g.id)).toEqual(['balanta-lui-martinel']);
    expect(filterGames({ ...NO_FILTERS, subjects: ['limba-romana'] }).map((g) => g.id)).toEqual(['cuvintele-ilincai']);
  });
  it('combines groups per level (AND across groups)', () => {
    // No level is both for ages 3–6 and clasa a II-a (doc 12 §B.5 acceptance 2).
    expect(filterGames({ ...NO_FILTERS, ages: ['3-6'], grades: ['clasa-2'] })).toEqual([]);
    expect(filterGames({ ...NO_FILTERS, ages: ['3-6', '7-10'], subjects: ['numeratie'] }).map((g) => g.id)).toEqual(['balanta-lui-martinel']);
  });
});

it('availableGrades lists only grades with levels (no clasa a IV-a)', () => {
  expect(availableGrades()).toEqual(['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare', 'clasa-1', 'clasa-2', 'clasa-3']);
  const extra = [...levelIndex, { ...levelIndex[0]!, id: 'nav-99', grades: ['clasa-4'] } as LevelIndexEntry];
  expect(availableGrades(extra)).toContain('clasa-4');
});

it('bandOf follows fromOrder, so a level past the last one joins the last band', () => {
  for (const g of [nav, bal]) {
    g.bands.forEach((b, i) => {
      expect(bandOf(g, b.fromOrder)).toBe(i);
      if (i > 0) expect(bandOf(g, b.fromOrder - 1)).toBe(i - 1);
      const next = g.bands[i + 1]?.fromOrder ?? levelsOf(g.id).length + 1;
      expect(levelsOfBand(g, i)).toHaveLength(next - b.fromOrder);
    });
    expect(bandOf(g, 99)).toBe(g.bands.length - 1);
  }
  // the stretches of D-120: five to six levels each
  for (const g of [nav, bal]) g.bands.forEach((_, i) => expect(levelsOfBand(g, i).length).toBeGreaterThanOrEqual(5));
});

const rec = (levelId: string, outcome: AttemptRecord['outcome'], i: number): AttemptRecord => ({
  id: `r${i}`, levelId, gameId: levelId.startsWith('nav') ? 'drumul-lui-tup' : 'balanta-lui-martinel', startedAt: new Date(1e12 + i).toISOString(),
  durationMs: 1000, outcome, moves: 1, runs: 0, retries: 0, hintsShown: 0, restarts: 0,
});
/** History newest first; `levels` derived from it. */
function stateOf(...records: Array<[string, AttemptRecord['outcome']]>): ProgressState {
  const s = emptyProgress();
  records.forEach(([id, o], i) => {
    const r = rec(id, o, i);
    s.history.unshift(r);
    const prev = s.levels[id] ?? { levelId: id, gameId: r.gameId, completions: 0, firstCompletedAt: null, lastPlayedAt: r.startedAt, totals: { attempts: 0, retries: 0, hintsShown: 0, abandons: 0, durationMs: 0 } };
    s.levels[id] = { ...prev, completions: prev.completions + (o === 'completed' ? 1 : 0), totals: { ...prev.totals, attempts: prev.totals.attempts + 1, abandons: prev.totals.abandons + (o === 'abandoned' ? 1 : 0) } };
  });
  return s;
}

describe('suggestedNext (doc 10 §5.4)', () => {
  const G = 'drumul-lui-tup';
  it('no history: the first level, or the first of the band for a grade', () => {
    expect(suggestedNext(emptyProgress(), levelIndex, G)).toBe('nav-01');
    expect(suggestedNext(emptyProgress(), levelIndex, G, { grade: 'clasa-1' })).toBe('nav-09');
    expect(suggestedNext(emptyProgress(), levelIndex, G, { ageBand: '7-10' })).toBe('nav-09');
  });
  it('step 1: the level after the most recently completed one', () => {
    expect(suggestedNext(stateOf(['nav-09', 'completed']), levelIndex, G)).toBe('nav-10');
  });
  it('step 1 follows the last completed level even after an abandon elsewhere', () => {
    expect(suggestedNext(stateOf(['nav-09', 'completed'], ['nav-10', 'completed'], ['nav-03', 'abandoned']), levelIndex, G)).toBe('nav-11');
  });
  it('step 4 inside a band when everything is completed', () => {
    const all = levelsOf(G).filter((l) => l.ageBand === '3-6').map((l) => [l.id, 'completed'] as [string, 'completed']);
    expect(suggestedNext(stateOf(...all), levelIndex, G, { ageBand: '3-6' })).toBe('nav-23');   // the last 3–6 level, played 16th
  });
  it('step 2: after a jump ahead, back to the band the child has been playing (tie: the earlier band)', () => {
    // level 1, then the finale: the 3–6 levels 2–8 are still open, so level 2, not level 9 (review round 1)
    expect(suggestedNext(stateOf(['nav-01', 'completed'], ['nav-31', 'completed']), levelIndex, G)).toBe('nav-02');
    // most plays in the older band: its first open level
    expect(suggestedNext(stateOf(['nav-01', 'completed'], ['nav-10', 'completed'], ['nav-11', 'abandoned'], ['nav-31', 'completed']), levelIndex, G)).toBe('nav-09');
    // the band the child plays is complete: the first open level anywhere (step 3)
    const young = levelsOf(G).filter((l) => l.ageBand === '3-6').map((l) => [l.id, 'completed'] as [string, 'completed']);
    expect(suggestedNext(stateOf(...young, ['nav-31', 'completed']), levelIndex, G)).toBe('nav-09');
  });
  it('step 2: first uncompleted level of the band being played', () => {
    // nav-12 is played 20th and ends its stretch's run up to the boss, nav-24 (D-120)
    expect(suggestedNext(stateOf(['nav-11', 'completed'], ['nav-12', 'completed'], ['nav-12', 'abandoned']), levelIndex, G)).toBe('nav-24');
    expect(suggestedNext(stateOf(['nav-31', 'completed']), levelIndex, G)).toBe('nav-09');   // only the finale: the first open level of its age group
  });
  it('skips levels that are not playable', () => {
    expect(suggestedNext(stateOf(['nav-04', 'completed']), levelIndex, G, { isPlayable: (id) => id !== 'nav-05' })).toBe('nav-06');
  });
});

describe('quickLaunchTarget (doc 04 §B)', () => {
  const G = 'balanta-lui-martinel';
  it('uses suggestedNext without filters, per band with one age', () => {
    expect(quickLaunchTarget(emptyProgress(), levelIndex, G, NO_FILTERS)).toBe('bal-01');
    expect(quickLaunchTarget(emptyProgress(), levelIndex, G, { ...NO_FILTERS, ages: ['7-10'] })).toBe('bal-08');
  });
  it('one grade and nothing played: the first level of the band that serves the grade', () => {
    expect(quickLaunchTarget(emptyProgress(), levelIndex, G, { ...NO_FILTERS, grades: ['clasa-2'] })).toBe('bal-08');
  });
  it('other combinations: the first matching uncompleted level, or the last matching one', () => {
    expect(quickLaunchTarget(emptyProgress(), levelIndex, G, { ...NO_FILTERS, competency: 'ro.mem.c1.1.6' })).toBe('bal-10');
    const s = stateOf(['bal-10', 'completed'], ['bal-12', 'completed'], ['bal-14', 'completed'], ['bal-15', 'completed']);
    expect(quickLaunchTarget(s, levelIndex, G, { ...NO_FILTERS, competency: 'ro.mem.c1.1.6' })).toBe('bal-21');   // bal-21 trains it too (D-120)
  });
});

it('competency coverage and the trouble rule', () => {
  const s = stateOf(['nav-06', 'completed']);
  const cov = competencyCoverage(s, levelIndex).find((c) => c.ref === 'ro.mem.cp.2.1')!;
  expect(cov).toMatchObject({ levelsCompleted: 1, alignment: 'direct' });
  const t = stateOf(['nav-07', 'abandoned'], ['nav-07', 'abandoned']);
  expect(difficulties(t)).toEqual([{ levelId: 'nav-07', reasons: ['abandons'] }]);
});
