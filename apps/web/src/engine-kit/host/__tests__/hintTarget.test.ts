import { afterEach, describe, expect, it } from 'vitest';
import { hintTarget } from '../hintTarget';

/** Review round 2: with every slot filled, any hint (slot, stone, picture, tile) points at the check control. */
function scene(states: string[], check: string | null) {
  const root = document.createElement('div');
  states.forEach((s, i) => {
    const b = document.createElement('button');
    b.dataset.testid = `slot-${i}`;
    b.dataset.state = s;
    root.append(b);
  });
  const anchors = new Map<string, HTMLElement>();
  if (check) { const c = document.createElement('button'); root.append(c); anchors.set(check, c); }
  document.body.append(root);
  return { root, lookup: (id: string) => anchors.get(id) ?? null };
}

describe('hintTarget', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('every slot filled and a check control on the stage: any hint points at it', () => {
    const { root, lookup } = scene(['filled', 'given', 'filled'], 'check');   // number path: „Sari!” is `check`
    for (const h of ['stone:2', 'slot:0', 'picture:0', 'tile:1', 'mascot']) expect(hintTarget(h, root, lookup)).toBe('check');
  });

  it('finds each engine\'s check control by its anchor (read, tie)', () => {
    const sil = scene(['filled', 'filled'], 'read');
    expect(hintTarget('picture:0', sil.root, sil.lookup)).toBe('read');
    const mod = scene(['filled'], 'tie');
    expect(hintTarget('slot:3', mod.root, mod.lookup)).toBe('tie');
  });

  it('a slot still empty, no slot row, or no check control (live checking): the hint keeps its target', () => {
    const open = scene(['filled', 'empty'], 'check');
    expect(hintTarget('stone:1', open.root, open.lookup)).toBe('stone:1');
    const none = scene([], 'run');                                         // the paths game has no slot row
    expect(hintTarget('command:right', none.root, none.lookup)).toBe('command:right');
    const live = scene(['filled', 'filled'], null);
    expect(hintTarget('tile:0', live.root, live.lookup)).toBe('tile:0');
  });
});
