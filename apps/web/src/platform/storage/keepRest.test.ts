import { beforeEach, describe, expect, it, vi } from 'vitest';
import { win } from '@/platform/gamification/__tests__/helpers';
import { keepRest } from './keepRest';

describe('what a newer version wrote and this one does not know', () => {
  it('stays beside what this one changes, at every depth', () => {
    const theirs = { a: 1, trophy: 'gold', deep: { x: 1, extra: [1, 2] }, tier: 9 };
    const base = { a: 1, deep: { x: 1 }, tier: 0, added: 'default' };
    expect(keepRest(theirs, base, { a: 2, deep: { x: 5 }, tier: 0, added: 'default' })).toEqual({ a: 2, trophy: 'gold', deep: { x: 5, extra: [1, 2] }, tier: 9, added: 'default' });
  });
  it('what this version read and took away is gone; what it changed is as it says', () => {
    expect(keepRest({ m: { a: 1, b: 2 }, x: 1 }, { m: { a: 1, b: 2 } }, { m: { b: 3 } })).toEqual({ m: { b: 3 }, x: 1 });
    expect(keepRest([1, 2, 'new'], [1, 2], [1, 2, 3])).toEqual([1, 2, 3]);
  });
});

/** A page of the app as it is now, opening on whatever is on the device. */
const open = async () => {
  vi.resetModules();
  const [game, settings, avatar, progress, hub, medals, del, save] = await Promise.all([import('@/platform/gamification'), import('@/platform/settings/settingsStore'), import('@/avatar/store'),
    import('@/platform/progress/progressStore'), import('@/platform/hub/hubStore'), import('@/medals/store'), import('@/ui/deleteProgress'), import('@/games/kit/save')]);
  return { game: game.useGamificationStore, settings: settings.useSettings, avatar: avatar.useAvatar, progress: progress.useProgress, hub: hub.useHub, medals: medals.useMedalStore, ...del, ...save };
};
const kept = (key: string) => JSON.parse(localStorage.getItem(key)!) as { version: number; state: Record<string, unknown> & { data: Record<string, Record<string, unknown>> } };
const change = (key: string, f: (r: ReturnType<typeof kept>) => void) => { const r = kept(key); f(r); localStorage.setItem(key, JSON.stringify(r)); };
const GAME = 'poiana.gamification.v1';

describe('an older copy opened offline on the records of a newer version', () => {
  beforeEach(() => localStorage.clear());

  it('the child plays on, and the newer version finds what it had written', async () => {
    (await open()).game.getState().recordOutcome(win({ levelId: 'u1-l1', xp: 25 }));
    const xp = kept(GAME).state.data.xp!.total as number;
    change(GAME, (r) => { Object.assign(r.state.data, { trophies: { cup: 2 } }); Object.assign(r.state.data.league!, { tier: 99, badge: 'moon' }); });

    const old = await open();
    old.game.getState().recordOutcome(win({ levelId: 'u1-l2', xp: 25 }));
    expect(kept(GAME).state.data).toMatchObject({ trophies: { cup: 2 }, league: { tier: 99, badge: 'moon' } });
    expect(kept(GAME).state.data.xp!.total).toBeGreaterThan(xp);
    expect(Object.keys((kept(GAME).state.data.games!.sarpele as { levels: object }).levels)).toEqual(['u1-l1', 'u1-l2']);
    // and a second time, on what the older one wrote itself
    (await open()).game.getState().recordOutcome(win({ levelId: 'u1-l3', xp: 25 }));
    expect(kept(GAME).state.data).toMatchObject({ trophies: { cup: 2 }, league: { tier: 99, badge: 'moon' } });
  });

  it('a record of a newer number is not made an old one by being opened', async () => {
    (await open()).game.getState().recordOutcome(win({ levelId: 'u1-l1', xp: 25 }));
    change(GAME, (r) => { r.version = 7; Object.assign(r.state.data, { trophies: { cup: 2 } }); });
    const before = localStorage.getItem(GAME);
    const old = await open();
    expect(JSON.parse(localStorage.getItem(GAME)!)).toEqual(JSON.parse(before!));
    old.game.getState().recordOutcome(win({ levelId: 'u1-l2', xp: 25 }));
    expect(kept(GAME)).toMatchObject({ version: 7, state: { data: { trophies: { cup: 2 }, games: { sarpele: { levels: { 'u1-l1': {}, 'u1-l2': {} } } } } } });
  });

  it('every other record of a child as well', async () => {
    const first = await open();
    const write = (p: Awaited<ReturnType<typeof open>>, n: number) => {
      p.settings.getState().set('className', `clasa ${n}`);
      p.hub.getState().notePlayed(`joc${n}`, n);
      p.avatar.getState().tellWon([`palarie${n}`]);
      p.progress.getState().setProfileName(`grupa ${n}`);
      p.medals.setState((m) => ({ told: { ...m.told, [`m${n}`]: 1 } }));
    };
    write(first, 1);
    const keys = ['poiana.settings.v1', 'poiana.hub.v1', 'poiana.avatar.v1', 'poiana.progress.v1', 'poiana.medals.v1'];
    for (const k of keys) change(k, (r) => { r.state.nou = { ceva: k }; });
    change('poiana.settings.v1', (r) => { r.state.locale = 'hu'; });
    const old = await open();
    expect(old.settings.getState().locale).toBe('ro');
    write(old, 2);
    for (const k of keys) expect(kept(k).state.nou).toEqual({ ceva: k });
    expect(kept('poiana.settings.v1').state).toMatchObject({ locale: 'hu', className: 'clasa 2' });
    expect(kept('poiana.avatar.v1').state.won).toEqual(['palarie1', 'palarie2']);
  });

  it('a game’s own save keeps what its older self does not read', async () => {
    const p = await open();
    const { renderHook, act } = await import('@testing-library/react');
    p.game.getState().saveGame('eroii', { coins: 5, dragon: { age: 3 } });
    const readSave = (raw: unknown) => ({ coins: (raw as { coins?: number } | undefined)?.coins ?? 0 });
    const { result } = renderHook(() => p.useGameSave('eroii', readSave));
    act(() => { result.current[1]((s) => ({ coins: s.coins + 1 })); });
    expect(kept(GAME).state.data.saves!.eroii).toEqual({ coins: 6, dragon: { age: 3 } });
  });

  it('„Șterge progresul” takes the newer version’s part too', async () => {
    (await open()).game.getState().recordOutcome(win({ levelId: 'u1-l1', xp: 25 }));
    change(GAME, (r) => { Object.assign(r.state.data, { trophies: { cup: 2 } }); });
    const old = await open();
    old.deleteProgress();
    expect(kept(GAME).state.data.trophies).toBeUndefined();
    expect(kept(GAME).state.data.games).toEqual({});
  });
});
