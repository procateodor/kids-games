import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { POSE_DEFS, type Expression, type Pose } from '@poiana/ui';
import { GAMES } from '@/games/registry';
import { Avatar, AvatarFace, PieceArt, Scene } from '../Avatar';
import { DrawerIcon, type SignId } from '../icons';
import { dressOf, specOf } from '../spec';
import { DRAWERS, STANCES, TINTS, isWish, type DrawerId, type Look } from '../types';
import { UNDER } from './clothes';
import { DRAWN, WARDROBE } from '.';

const { drawers, first, outfits, colours } = WARDROBE;
const kinds = drawers.kind.map((k) => k.id);
const wear = (pieces: Partial<Look['pieces']>, stance: Look['stance'] = 'idle'): Look => ({ ...first, pieces: { ...first.pieces, ...pieces }, stance });
const all = DRAWERS.flatMap((d) => drawers[d].map((x) => ({ drawer: d, ...x })));
/** Drawers a creature may leave empty. */
const OPTIONAL = DRAWERS.filter((d) => !['kind', 'eyes', 'mouth', 'scene'].includes(d));

/** How far a still drawing reaches (its curves' own points, so never less than the shape): left, top, right, bottom. */
function reach(svg: Element): [number, number, number, number] {
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  type M = [number, number, number, number, number, number];
  const mul = ([a, b, c, d, e, f]: M, [g, h, i, j, k, l]: M): M => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
  const nums = (s: string) => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);
  const matrix = (s: string | null): M => [...(s ?? '').matchAll(/(\w+)\(([^)]*)\)/g)].reduce<M>((m, [, name, args]) => {
    const [x = 0, y = 0, z = 0, ...rest] = nums(args!);
    if (name === 'matrix') return mul(m, [x, y, z, ...rest] as M);
    if (name === 'translate') return mul(m, [1, 0, 0, 1, x, y]);
    if (name === 'scale') return mul(m, [x, 0, 0, nums(args!).length > 1 ? y : x, 0, 0]);
    const t = (x * Math.PI) / 180;
    return mul(mul(mul(m, [1, 0, 0, 1, y, z]), [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]), [1, 0, 0, 1, -y, -z]);
  }, [1, 0, 0, 1, 0, 0]);
  const see = ([a, b, c, d, e, f]: M, x: number, y: number) => {
    const X = a * x + c * y + e, Y = b * x + d * y + f;
    box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y);
  };
  const path = (m: M, d: string) => {
    let x = 0, y = 0, sx = 0, sy = 0;
    for (const [, k, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const K = k!.toUpperCase(), rel = k !== K, n = nums(args!);
      if (K === 'Z') { x = sx; y = sy; continue; }
      const size = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, S: 4, C: 6, A: 7 }[K]!;
      expect(n.length % size, `${k} in ${d}`).toBe(0);
      for (let i = 0; i < n.length; i += size) {
        const v = n.slice(i, i + size), ox = rel ? x : 0, oy = rel ? y : 0;
        if (K === 'H') x = ox + v[0]!; else if (K === 'V') y = oy + v[0]!;
        else {
          if (K !== 'A') for (let j = 0; j < size - 2; j += 2) see(m, ox + v[j]!, oy + v[j + 1]!);
          x = ox + v[size - 2]!; y = oy + v[size - 1]!;
        }
        if (K === 'M' && i === 0) { sx = x; sy = y; }
        see(m, x, y);
      }
    }
  };
  const walk = (el: Element, m: M) => {
    const here = mul(m, matrix(el.getAttribute('transform')));
    const v = (name: string) => Number(el.getAttribute(name) ?? 0);
    if (el.tagName === 'path') path(here, el.getAttribute('d')!);
    if (el.tagName === 'rect') for (const x of [v('x'), v('x') + v('width')]) for (const y of [v('y'), v('y') + v('height')]) see(here, x, y);
    if (el.tagName === 'circle' || el.tagName === 'ellipse') {
      const rx = v('rx') || v('r'), ry = v('ry') || v('r');
      for (const [x, y] of [[rx, 0], [-rx, 0], [0, ry], [0, -ry]]) see(here, v('cx') + x!, v('cy') + y!);
    }
    for (const c of el.children) walk(c, here);
  };
  walk(svg, [1, 0, 0, 1, 0, 0]);
  return box;
}
const parsed = (markup: string) => { const div = document.createElement('div'); div.innerHTML = markup; return div.firstElementChild!; };

describe('the wardrobe', () => {
  it('has a kind for every taste and well over a hundred and fifty pieces', () => {
    expect(kinds.length).toBeGreaterThanOrEqual(11);
    expect(all.length - kinds.length).toBeGreaterThanOrEqual(150);
  });

  it('names every piece, colour and set in both languages, each id and name once in its place', () => {
    const once = (list: readonly { id: string; name: { ro: string; en: string } }[], place: string) => {
      for (const key of [(x) => x.id, (x) => x.name.ro, (x) => x.name.en] as ((x: (typeof list)[number]) => string)[]) {
        const values = list.map(key);
        expect(values.filter((v, i) => !v.trim() || values.indexOf(v) !== i), place).toEqual([]);
      }
      // the Romanian comma below, never the cedilla
      expect(list.filter((x) => /[şţŞŢ]/.test(x.name.ro)), place).toEqual([]);
      expect(list.filter((x) => x.id === 'none'), place).toEqual([]);
    };
    for (const d of DRAWERS) once(drawers[d], d);
    for (const t of TINTS) for (const kind of kinds) once(colours(t, wear({ kind })), t);
    once(outfits, 'outfits');
  });

  it('leaves two thirds of every drawer free, and shows the free ones first', () => {
    for (const d of DRAWERS) {
      const free = drawers[d].filter((x) => !x.need).length;
      expect(free / drawers[d].length, d).toBeGreaterThanOrEqual(2 / 3);
      expect(drawers[d].slice(0, free).every((x) => !x.need), d).toBe(true);
    }
    // whom the child is, is never behind a price or a prize
    expect(drawers.kind.some((x) => x.need)).toBe(false);
  });

  it('gives every game one piece of its own', () => {
    const won = all.flatMap((x) => (x.need && 'game' in x.need ? [x.need.game] : []));
    expect([...won].sort()).toEqual(GAMES.map((g) => g.id).sort());
    const inAll = all.flatMap((x) => (x.need && 'stars' in x.need && !('game' in x.need) ? [x.drawer] : []));
    expect(new Set(inAll).size).toBe(8);
  });

  it('gives the album’s full pages four pieces, further and further on, and no more pages than it has', () => {
    const pages = all.flatMap((x) => (x.need && 'pages' in x.need ? [x.need.pages] : [])).sort((a, b) => a - b);
    expect(pages).toEqual([1, 3, 6, 10]);
    expect(pages.at(-1)).toBeLessThanOrEqual(GAMES.length);
  });

  it('has six long wishes, each in a drawer of its own and the last thing in it, none dearer than 1,500 gems', () => {
    const wishes = all.filter(isWish);
    expect(wishes.map((x) => x.drawer).sort()).toEqual(['back', 'clothes', 'hand', 'hat', 'pal', 'scene']);
    for (const x of wishes) expect(drawers[x.drawer].at(-1)!.id).toBe(x.id);
    const prices = wishes.map((x) => (x.need && 'gems' in x.need ? x.need.gems : 0)).sort((a, b) => a - b);
    expect(new Set(prices).size).toBe(6);
    expect([prices[0]! >= 500, prices.at(-1)]).toEqual([true, 1500]);
  });

  it('dresses twelve sets from free pieces and the colours there are', () => {
    expect(outfits).toHaveLength(12);
    for (const set of outfits) {
      const look = wear(set.pieces);
      for (const [d, id] of Object.entries(set.pieces)) expect(drawers[d as DrawerId].find((x) => x.id === id && !x.need), `${set.id}: ${id}`).toBeDefined();
      for (const [t, id] of Object.entries(set.tints ?? {})) expect(colours(t as 'hat', look).some((c) => c.id === id), `${set.id}: ${id}`).toBe(true);
    }
    for (const d of DRAWERS) expect(first.pieces[d] === 'none' || drawers[d].some((x) => x.id === first.pieces[d] && !x.need), d).toBe(true);
  });
});

describe.each(DRAWERS.map((d) => [d] as const))('every piece of the drawer „%s”', (drawer) => {
  // the kinds in two halves, so that no single test is a long one
  it.each([['first', 0], ['second', 1]] as const)('is drawn on every kind of the %s half, inside the box, in a group that is free to move', (_, half) => {
    for (const kind of kinds.filter((_k, i) => i % 2 === half)) for (const x of drawers[drawer]) {
      if (drawer === 'kind' && x.id !== kind) continue;
      const svg = parsed(renderToStaticMarkup(<Avatar look={wear({ kind, [drawer]: x.id })} />));
      const name = `${x.id} on ${kind}`;
      expect(svg.outerHTML, name).not.toMatch(/NaN|undefined|Infinity/);
      const layers = [...svg.querySelectorAll('[data-piece]')];
      if (drawer !== 'kind' && drawer !== 'scene') expect(layers.some((g) => g.getAttribute('data-piece') === drawer), name).toBe(true);
      expect(layers.filter((g) => g.hasAttribute('transform') || g.hasAttribute('style')), name).toEqual([]);
      const [left, top, right, bottom] = reach(svg);
      expect(left, name).toBeGreaterThanOrEqual(-8); expect(right, name).toBeLessThanOrEqual(128);
      expect(top, name).toBeGreaterThanOrEqual(-10); expect(bottom, name).toBeLessThanOrEqual(120);
    }
  });

  it('has a key of its own', () => {
    const keys = drawers[drawer].map((x) => renderToStaticMarkup(<PieceArt drawer={drawer} id={x.id} look={first} />));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.join('')).not.toMatch(/NaN|undefined/);
  });
});

describe('a look', () => {
  it('keeps every expression in every pair of eyes and every mouth', () => {
    const says: Expression[] = ['happy', 'excited', 'wink', 'surprised', 'sad', 'sleepy'];
    const face = (look: Look, part: 'eyes' | 'mouth') => says.map((x) => {
      const spec = specOf(look);
      return renderToStaticMarkup(<svg>{part === 'eyes' ? spec.eyes.draw!(x, [0, 0], false) : spec.mouth.draw!(x, undefined, false)}</svg>);
    });
    for (const x of drawers.eyes) {
      const [open, , wink, , , shut] = face(wear({ eyes: x.id }), 'eyes');
      expect(shut, x.id).not.toBe(open);
      if (x.id !== 'happy') expect(wink, x.id).not.toBe(open);
    }
    for (const x of drawers.mouth) expect(new Set(face(wear({ mouth: x.id }), 'mouth')).size, x.id).toBeGreaterThanOrEqual(4);
  });

  it('stands in every pose with something from every drawer', () => {
    for (const pose of [...new Set([...STANCES, ...(Object.keys(POSE_DEFS) as Pose[])])]) for (const [i, kind] of kinds.entries()) {
      const pieces = Object.fromEntries(OPTIONAL.map((d) => [d, drawers[d][i % drawers[d].length]!.id]));
      expect(renderToStaticMarkup(<Avatar look={wear({ kind, ...pieces })} pose={pose} />)).toContain(`data-pose="${pose}"`);
    }
  });

  it('that names pieces nobody knows is still drawn', () => {
    const odd = wear(Object.fromEntries(DRAWERS.map((d) => [d, 'gone'])));
    for (const el of [<Avatar key="a" look={odd} />, <AvatarFace key="b" look={odd} />, <Scene key="c" look={odd} />]) expect(() => renderToStaticMarkup(el)).not.toThrow();
  });

  it('has a sign for every drawer', () => {
    const signs = ([...DRAWERS, 'sets', 'stance', 'name'] as SignId[]).map((id) => renderToStaticMarkup(<DrawerIcon id={id} />));
    expect(new Set(signs).size).toBe(15);
  });

  it('of a child is drawn with clothes on, whatever is stored, and the plain ones are free', () => {
    expect(WARDROBE.drawers.clothes.find((p) => p.id === 'shirt')).toMatchObject({ id: 'shirt' });
    expect(WARDROBE.drawers.clothes.find((p) => p.id === 'shirt')?.need).toBeUndefined();
    for (const clothes of ['none', 'toga']) {
      expect(renderToStaticMarkup(<Avatar look={wear({ kind: 'child', clothes })} />)).toContain('data-piece="clothes"');
    }
  });

  it('of a child has a garment and shoes with every piece of clothing, a scarf or a swimming ring too', () => {
    const skin = specOf(wear({ kind: 'child' })).colors.body;
    const plain = renderToStaticMarkup(<>{UNDER.art(dressOf(wear({ kind: 'child' })))}</>);
    for (const x of DRAWN.clothes) {
      const look = wear({ kind: 'child', clothes: x.id });
      expect(x.foot || x.sleeve || x.over, x.id).toBeTruthy();
      // (one is barefoot in the judo suit, as one should be)
      if (x.id !== 'judo') expect([skin, dressOf(look).body.d], x.id).not.toContain(specOf(look).colors.shade);
      expect(renderToStaticMarkup(<Avatar look={look} />).includes(plain), x.id).toBe(x.over === true);
      expect(renderToStaticMarkup(<PieceArt drawer="clothes" id={x.id} look={look} />).includes(plain), x.id).toBe(x.over === true);
      // an animal wears the scarf alone
      expect(renderToStaticMarkup(<Avatar look={{ ...look, pieces: { ...look.pieces, kind: 'fox' } }} />)).not.toContain(plain);
    }
    expect(DRAWN.clothes.filter((x) => x.over).map((x) => x.id).sort()).toEqual(['bowtie', 'ring', 'scarf']);
  });

  it('shows all of a head on the key of who it is, and the eyes and the mouth near enough to tell apart', () => {
    const box = (el: ReactElement) => parsed(renderToStaticMarkup(el)).getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number];
    for (const kind of kinds) {
      const el = <PieceArt drawer="kind" id={kind} look={first} />;
      const [x, y, side] = box(el);
      const [left, top, right] = reach(parsed(renderToStaticMarkup(el)));
      for (const over of [x - left, y - top, right - x - side]) expect(over, kind).toBeLessThan(1);
      for (const drawer of ['eyes', 'mouth'] as const) expect(box(<PieceArt drawer={drawer} id={drawers[drawer][0]!.id} look={wear({ kind })} />)[2], kind).toBeLessThanOrEqual(44);
    }
  });
});
