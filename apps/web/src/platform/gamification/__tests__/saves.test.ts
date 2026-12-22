import { afterEach, describe, expect, it } from 'vitest';
import { MAX_SAVE_CHARS, STORAGE_KEY, STORAGE_VERSION } from '../constants';
import { setSave } from '../engine';
import { parseData } from '../schema';
import { selectSave } from '../selectors';
import { emptyData } from '../state';
import { useGamificationStore } from '../store';

/* A game's own save (D-194): kept whole in the record of the child's play, read back as plain data, bounded. */

const store = () => useGamificationStore.getState();

afterEach(() => {
  store().reset();
  localStorage.clear();
});

describe('setSave', () => {
  it('keeps a game\'s save under its id and leaves the others alone', () => {
    const a = setSave(emptyData(), 'eroii', { coins: 12, heroes: ['tup'] });
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const b = setSave(a.data, 'arena', { level: 3 });
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(selectSave(b.data, 'eroii')).toEqual({ coins: 12, heroes: ['tup'] });
    expect(selectSave(b.data, 'arena')).toEqual({ level: 3 });
    expect(selectSave(b.data, 'sarpele')).toBeUndefined();
  });

  it('keeps what a reload would read: a copy, through JSON', () => {
    const save = { list: [1, 2], when: new Date(0), skip: undefined };
    const r = setSave(emptyData(), 'eroii', save);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    save.list.push(3);
    expect(selectSave(r.data, 'eroii')).toEqual({ list: [1, 2], when: '1970-01-01T00:00:00.000Z' });
  });

  it('refuses what is not a plain object, a save without a game, and one that is too heavy', () => {
    const d = emptyData();
    for (const bad of [null, 7, 'text', [1, 2], undefined]) expect(setSave(d, 'eroii', bad)).toEqual({ ok: false });
    expect(setSave(d, '', { a: 1 })).toEqual({ ok: false });
    expect(setSave(d, 'eroii', { text: 'x'.repeat(MAX_SAVE_CHARS) })).toEqual({ ok: false });
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(setSave(d, 'eroii', loop)).toEqual({ ok: false });
  });
});

describe('the store and the stored record', () => {
  it('saves through the store and says whether it was kept', () => {
    expect(store().saveGame('eroii', { coins: 5 })).toBe(true);
    expect(store().saveGame('eroii', [1])).toBe(false);
    expect(selectSave(store().data, 'eroii')).toEqual({ coins: 5 });
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as { state: { data: { saves: unknown } }; version: number };
    expect(stored.version).toBe(STORAGE_VERSION);
    expect(stored.state.data.saves).toEqual({ eroii: { coins: 5 } });
  });

  it('a record from before the saves has none; a bad save is dropped and the rest is kept', () => {
    const old: Record<string, unknown> = { ...emptyData(), gems: 40 };
    delete old.saves;
    expect(parseData(old).saves).toEqual({});
    const d = parseData({ ...emptyData(), gems: 40, saves: { eroii: { coins: 3 }, arena: 'broken', racheta: [1], big: { t: 'x'.repeat(MAX_SAVE_CHARS) } } });
    expect(d.saves).toEqual({ eroii: { coins: 3 } });
    expect(d.gems).toBe(40);
    expect(parseData({ ...emptyData(), saves: 'nothing' }).saves).toEqual({});
  });

  it('deleting the progress deletes the saves', () => {
    store().saveGame('eroii', { coins: 5 });
    store().reset();
    expect(store().data.saves).toEqual({});
  });
});
