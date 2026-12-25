import { afterEach, describe, expect, it } from 'vitest';
import { openPage, playOnce, tell, toFront, type Page } from '@/test/pages';
import { testWardrobe as w } from '@/test/wardrobe';
import { DRAWERS, TINTS, type Look } from './types';

/** Several children on one device: whose character it is, who pays, and who has the piece. */
const KEY = 'poiana.avatar.v1';
const PIECE = 'glasses/threeD';
const look = (kind: string): Look => ({
  pieces: { ...(Object.fromEntries(DRAWERS.map((d) => [d, 'none'])) as Look['pieces']), kind, eyes: 'dots', mouth: 'smile', scene: 'meadow' },
  tints: Object.fromEntries(TINTS.map((t) => [t, 'red'])) as Look['tints'], stance: 'idle',
});
const stops: (() => void)[] = [];
afterEach(() => { stops.splice(0).forEach((stop) => stop()); });
const tab = async (): Promise<Page> => { const p = await openPage(); stops.push(p.follow.startFollowing()); return p; };
const be = (p: Page, kind: string) => p.avatar.useAvatar.getState().wear(look(kind), look('fox'));
const rich = (p: Page, gems: number) => p.game.setState((s) => ({ data: { ...s.data, gems } }));
const buy = (p: Page) => p.buyPiece(w, 'glasses', 'threeD');
const has = (p: Page) => { const { look: l, won } = p.avatar.useAvatar.getState(); return { kind: l?.pieces.kind ?? null, won, gems: p.game.getState().data.gems }; };
const kept = (key: string) => (JSON.parse(localStorage.getItem(key) ?? 'null') as { state: { look: Look | null; won: string[] } } | null)?.state;
/** The first child is a fox with 100 gems; the second one, just added, has the turn. */
async function two() {
  const first = await tab();
  playOnce(first); be(first, 'fox'); rich(first, 100);
  const { id } = first.family.addKid('mimi') as { id: string };
  await first.family.play(id);
  return { first, id };
}

describe('a character for each child', () => {
  it('the first keeps the one already on the device; a new child has none, no pieces and no gems', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { look: look('fox'), name: { noun: 'fox', word: 'brave' }, past: [], future: [], won: [PIECE] }, version: 1 }));
    const first = await tab();
    expect(has(first)).toMatchObject({ kind: 'fox', won: [PIECE] });
    const { id } = first.family.addKid('mimi') as { id: string };
    await first.family.play(id);
    const second = await tab();
    expect(has(second)).toMatchObject({ kind: null, won: [] });
    be(second, 'frog');
    expect([kept(KEY)?.look?.pieces.kind, kept(`${KEY}@${id}`)?.look?.pieces.kind]).toEqual(['fox', 'frog']);
    await second.family.play('');
    expect(has(await tab())).toMatchObject({ kind: 'fox', won: [PIECE] });
  });

  it('a purchase after a switch is the one’s who plays: their gems, their piece, and nothing of the other’s', async () => {
    const { first, id } = await two();
    expect(buy(first)).toBe('bought');                 // (on the page still open for the first)
    const second = await tab();
    be(second, 'frog');
    expect(buy(second)).toBe('short');                 // the first one's gems and piece are not theirs
    rich(second, 70);
    expect(buy(second)).toBe('bought');
    expect(has(second)).toEqual({ kind: 'frog', won: [PIECE], gems: 10 });
    await second.family.play('');
    expect(has(await tab())).toEqual({ kind: 'fox', won: [PIECE], gems: 40 });
    expect([kept(KEY)?.won, kept(`${KEY}@${id}`)?.won]).toEqual([[PIECE], [PIECE]]);
  });

  it('a piece the present child’s record has no room for is not paid, though the other child has it', async () => {
    const { first, id } = await two();
    expect(buy(first)).toBe('bought');
    const second = await tab();
    rich(second, 70);
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { if (key === `${KEY}@${id}`) throw new DOMException('full', 'QuotaExceededError'); real.call(this, key, value); };
    try { expect(buy(second)).toBe('not-kept'); } finally { Storage.prototype.setItem = real; }
    expect(has(second)).toMatchObject({ won: [], gems: 70 });
  });

  it('two tabs: with the same child they share it, with another neither takes nor writes over the other’s', async () => {
    const { first, id } = await two();
    const second = await tab();
    be(second, 'frog'); tell(`${KEY}@${id}`);
    expect(has(first).kind).toBe('fox');
    be(first, 'robot'); tell(KEY); toFront();
    expect([has(first).kind, has(second).kind]).toEqual(['robot', 'frog']);
    const beside = await tab();
    rich(beside, 60); tell(`poiana.gamification.v1@${id}`);
    expect(buy(beside)).toBe('bought');
    tell(`${KEY}@${id}`); tell(`poiana.gamification.v1@${id}`);
    expect(has(second)).toEqual({ kind: 'frog', won: [PIECE], gems: 0 });
    expect(buy(second)).toBe('owned');                 // and is not paid twice
  });

  it('is read for the page where one chooses who plays, whoever’s page it is, and a broken one is nobody', async () => {
    const { id } = await two();
    const second = await tab();
    be(second, 'frog');
    expect(['', id].map((c) => second.avatar.avatarOf(c).look?.pieces.kind)).toEqual(['fox', 'frog']);
    localStorage.setItem(KEY, '{broken');
    expect(second.avatar.avatarOf('').look).toBeNull();
    expect(second.avatar.avatarOf('nobody').look).toBeNull();
  });

  it('goes with the child, and with all of them, and with nobody else', async () => {
    const { id } = await two();
    const second = await tab();
    be(second, 'frog');
    expect(second.family.removeKid(id)).toBeNull();
    be(second, 'child');                               // (the page about to go keeps nothing more)
    expect([kept(KEY)?.look?.pieces.kind, kept(`${KEY}@${id}`)]).toEqual(['fox', undefined]);
    const first = await tab();
    expect(first.family.removeAll()).toBeNull();
    expect(Object.keys(localStorage).filter((k) => k.startsWith(KEY))).toEqual([]);
    expect(has(await tab())).toEqual({ kind: null, won: [], gems: 0 });
  });
});
