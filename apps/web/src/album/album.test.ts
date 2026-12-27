import { describe, expect, it } from 'vitest';
import { openCloset } from '@/avatar/useCloset';
import { GAMES } from '@/games/registry';
import { PAGE_STICKERS, applyOutcome, emptyData, type GamificationData, type LevelRecord, type Outcome } from '@/platform/gamification';
import { ART, THINGS } from './art';
import { STICKERS, UNIT, judge, owed, pageOf, stickerById, wayTo } from './stickers';
import { goTo } from './way';
import { DRAWERS } from '@/avatar/types';
import { pieceKey } from '@/avatar/unlock';
import { PAGES_BRING } from './words';

const NOW = new Date('2026-12-28T10:00').getTime();
const levels = import.meta.glob<{ LEVELS: ReadonlyArray<{ id: string }> }>('../games/*/engine/levels.ts');
const rec = (over: Partial<LevelRecord> = {}): LevelRecord => ({ stars: 3, bestScore: 10, completed: true, plays: 1, ...over });
const having = (game: string, ids: string[], endlessBest: Record<string, number> = {}, over: Partial<LevelRecord> = {}): GamificationData =>
  ({ ...emptyData(), games: { [game]: { levels: Object.fromEntries(ids.map((id) => [id, rec(over)])), endlessBest } } });
const unit = (u: number, n = UNIT) => Array.from({ length: n }, (_, i) => `u${u}-${i + 1}`);
const ran = (gameId: string, over: Partial<Outcome> = {}): Outcome =>
  ({ gameId, mode: 'endless', difficulty: 'classic', won: false, stars: 0, score: 10, foodEaten: 0, maxLength: 0, durationMs: 60_000, powerUpsUsed: 0, xp: 5, maxCombo: 0, ...over });
const play = (d: GamificationData, o: Outcome) => applyOutcome(d, o, NOW, { stickers: judge });
const game = (id: string) => GAMES.find((g) => g.id === id)!;
const none = { levels: {}, endlessBest: {} };

describe('the pages of the album', () => {
  it('every game has four stickers of its own, each drawn, named and asked for in both languages', () => {
    for (const g of GAMES) expect([g.id, pageOf(g.id).length]).toEqual([g.id, PAGE_STICKERS]);
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(GAMES.length * PAGE_STICKERS);
    for (const s of STICKERS) {
      expect([s.id, !!ART[s.id]]).toEqual([s.id, true]);
      for (const said of [s.name.ro, s.name.en, s.ask.ro, s.ask.en]) expect(said.length).toBeGreaterThan(3);
      expect(s.ask.ro).toMatch(/\.$/);
    }
    expect(Object.keys(ART)).toHaveLength(STICKERS.length);
  });

  it('asks of a game only what it has: its units, the endless mode, and a small drawing for what it counts', () => {
    for (const s of STICKERS) {
      const g = game(s.game);
      if (s.rule.kind === 'boss' || s.rule.kind === 'full') expect([s.id, s.rule.unit * UNIT <= g.levelCount]).toEqual([s.id, true]);
      if (s.rule.kind === 'paces' || s.rule.kind === 'points') expect([s.id, g.facets.modes.includes('endless')]).toEqual([s.id, true]);
      if (s.rule.kind === 'many') expect([s.id, !!THINGS[s.game]]).toEqual([s.id, true]);
    }
  });

  it('every unit of every game has eight levels, named as the feats name them', async () => {
    expect(Object.keys(levels)).toHaveLength(GAMES.length);
    for (const [file, load] of Object.entries(levels)) {
      const ids = (await load()).LEVELS.map((l) => l.id);
      expect([file, ids]).toEqual([file, ids.map((_, i) => `u${Math.floor(i / UNIT) + 1}-${(i % UNIT) + 1}`)]);
    }
  });
});

describe('what full pages bring', () => {
  it('is what the wardrobe has for them, in the same words', async () => {
    const { WARDROBE } = await openCloset();
    const kept = DRAWERS.flatMap((d) => WARDROBE.drawers[d].flatMap((x) => (x.need && 'pages' in x.need ? [{ pages: x.need.pages, key: pieceKey(d, x.id), piece: x.name }] : [])));
    expect(PAGES_BRING).toEqual(kept.sort((a, b) => a.pages - b.pages));
  });
});

describe('what wins a sticker', () => {
  it('in one run: so many gathered, so many in a row, so many powers, and never one under', () => {
    expect(play(emptyData(), ran('sarpele', { foodEaten: 19 })).summary.stickers).toEqual([]);
    expect(play(emptyData(), ran('sarpele', { foodEaten: 20 })).summary.stickers).toEqual(['sarpele/mere']);
    expect(play(emptyData(), ran('sarpele', { maxCombo: 14 })).summary.stickers).toEqual([]);
    expect(play(emptyData(), ran('sarpele', { maxCombo: 15 })).summary.stickers).toEqual(['sarpele/fulger']);
    expect(play(emptyData(), ran('autostrada', { powerUpsUsed: 4 })).summary.stickers).toEqual([]);
    expect(play(emptyData(), ran('autostrada', { powerUpsUsed: 5 })).summary.stickers).toEqual(['autostrada/puteri']);
    expect(play(emptyData(), ran('livada', { powerUpsUsed: 3 })).summary.stickers).toEqual([]);
    expect(play(emptyData(), ran('livada', { powerUpsUsed: 4 })).summary.stickers).toEqual(['livada/struguri']);
  });

  it('counts a feat of a run that was lost as well: nothing asks for a win but the cup and the stars', () => {
    expect(play(emptyData(), ran('sarpele', { mode: 'adventure', levelId: 'u1-3', foodEaten: 25 })).summary.stickers).toEqual(['sarpele/mere']);
  });

  it('the last level of a unit, won', () => {
    const d = having('sarpele', [...unit(1), ...unit(2, 7)]);
    const end = (won: boolean) => play(d, ran('sarpele', { mode: 'adventure', levelId: 'u2-8', won, stars: won ? 1 : 0 })).summary.stickers;
    expect([end(false), end(true)]).toEqual([[], ['sarpele/portal']]);
  });

  it('all the stars of a unit, the last of them', () => {
    const d = having('autostrada', unit(1, 7));
    expect(play(d, ran('autostrada', { mode: 'adventure', levelId: 'u1-8', won: true, stars: 2 })).summary.stickers).toEqual([]);
    expect(play(d, ran('autostrada', { mode: 'adventure', levelId: 'u1-8', won: true, stars: 3 })).summary.stickers).toEqual(['autostrada/volan']);
  });

  it('the third of the three paces, whatever the order', () => {
    const d = having('sarpele', [], { calm: 5, turbo: 5 });
    expect(play(d, ran('sarpele', { difficulty: 'calm' })).summary.stickers).toEqual([]);
    expect(play(d, ran('sarpele', { difficulty: 'classic' })).summary.stickers).toEqual(['sarpele/trei']);
  });

  it('so many points, at the pace it names and no other', () => {
    const at = (difficulty: string, score: number) => play(emptyData(), ran('racheta', { difficulty, score })).summary.stickers;
    expect([at('turbo', 1999), at('classic', 5000), at('turbo', 2000)]).toEqual([[], [], ['racheta/cometa']]);
  });

  it('three stars at a level played before, not at the first go', () => {
    const three = ran('cosurile', { mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    const first = play(emptyData(), three);
    expect(first.summary.stickers).toEqual([]);
    expect(play(first.data, { ...three, stars: 2 }).summary.stickers).toEqual([]);
    expect(play(first.data, three).summary.stickers).toEqual(['cosurile/miere']);
  });

  it('gives each once, and keeps the order they came in', () => {
    const one = play(emptyData(), ran('sarpele', { maxCombo: 15 }));
    const two = play(one.data, ran('sarpele', { maxCombo: 15, foodEaten: 20 }));
    expect(two.summary.stickers).toEqual(['sarpele/mere']);
    expect(two.data.stickers).toEqual(['sarpele/fulger', 'sarpele/mere']);
  });
});

describe('a child who played before there was an album', () => {
  const old = having('sarpele', [...unit(1), ...unit(2)], { calm: 9, classic: 9, turbo: 9 });

  it('has already earned what the record tells of, and nothing it does not', () => {
    expect(owed(old)).toEqual(['sarpele/trei', 'sarpele/portal']);
    expect(owed(emptyData())).toEqual([]);
  });

  it('gets them at the next run without a word; the run tells only its own', () => {
    const r = play(old, ran('racheta', { foodEaten: 40 }));
    expect(r.summary.stickers).toEqual(['racheta/licurici']);
    expect(r.data.stickers).toEqual(['sarpele/trei', 'sarpele/portal', 'racheta/licurici']);
    expect(owed(r.data)).toEqual([]);
  });

  it('a run without the album’s judge changes nothing in it', () => {
    expect(applyOutcome(old, ran('sarpele', { foodEaten: 99 }), NOW).data.stickers).toEqual([]);
  });
});

describe('the way to a sticker', () => {
  it('leads to a run that can win it, on a level already open', () => {
    const to = (id: string, r = none as Parameters<typeof goTo>[2]) => goTo(stickerById(id)!, game(id.split('/')[0]!), r, 'calm');
    const r = having('sarpele', unit(1), { calm: 3 }).games.sarpele!;
    expect(to('sarpele/mere')).toMatch(/\/joaca\/sarpele\/fara-sfarsit\/calm\/?$/);
    expect(to('sarpele/trei', r)).toMatch(/fara-sfarsit\/classic\/?$/);
    expect(to('racheta/cometa')).toMatch(/fara-sfarsit\/turbo\/?$/);
    // the cup of unit 2: the next level until its door is open
    expect(to('sarpele/portal', r)).toMatch(/nivel\/u2-1\/?$/);
    expect(to('sarpele/portal', having('sarpele', [...unit(1), ...unit(2, 7)]).games.sarpele!)).toMatch(/nivel\/u2-8\/?$/);
    // all the stars of a unit: its first level that has one to give
    const seven = having('autostrada', unit(1)).games.autostrada!;
    expect(to('autostrada/volan', { ...seven, levels: { ...seven.levels, 'u1-4': rec({ stars: 1 }) } })).toMatch(/nivel\/u1-4\/?$/);
    // a game with no endless mode: the next level
    expect(to('istetii/bufnita')).toMatch(/nivel\/u1-1\/?$/);
    for (const s of STICKERS) expect(goTo(s, game(s.game), none, 'calm')).toMatch(/^\/.*joaca\//);
  });

  it('tells how far it is only when the record knows', () => {
    const r = having('sarpele', [], { calm: 3 }).games.sarpele!;
    expect(wayTo({ kind: 'paces' }, r)).toEqual({ have: 1, of: 3 });
    expect(wayTo({ kind: 'points', pace: 'calm', n: 500 }, r)).toEqual({ have: 3, of: 500 });
    expect(wayTo({ kind: 'row', n: 5 }, r)).toBeNull();
  });
});
