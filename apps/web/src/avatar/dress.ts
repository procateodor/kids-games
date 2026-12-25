import type { Locale } from '@poiana/shared';
import type { Owns } from './unlock';
import { DRAWERS, TINTS, type DrawerId, type Look, type Outfit, type Stance, type TintId, type Wardrobe } from './types';

/** Dressing a character: each function takes a look and gives a new one, whole and made of pieces the wardrobe has. */

/** An empty place in a look. */
export const NONE = 'none';
/** The kind that is a child, and always wears clothes. */
export const CHILD = 'child';
/** A plain top and trousers. */
const PLAIN = 'shirt';
/** The drawers that may stay empty: every one but who it is, its eyes, its mouth and where it stands; for the child, not the clothes either. */
export const mayBeEmpty = (drawer: DrawerId, kind?: string): boolean =>
  drawer !== 'kind' && drawer !== 'eyes' && drawer !== 'mouth' && drawer !== 'scene' && !(drawer === 'clothes' && kind === CHILD);

/**
 * The child kind is never without clothes: where a look has none, or some the wardrobe does not know (`known`), it gets
 * the plain ones. The one place of this rule: every look made here goes through it, and so does the drawing itself
 * (spec.tsx), so no picture can come out otherwise.
 */
export const clothed = (look: Look, known: (id: string) => boolean): Look =>
  look.pieces.kind !== CHILD || known(look.pieces.clothes) ? look : { ...look, pieces: { ...look.pieces, clothes: PLAIN } };
/** The part of the look a drawer's colours paint (the colours of who it is paint the body). */
export const TINT_OF: Partial<Record<DrawerId, TintId>> = { kind: 'body', hair: 'hair', hat: 'hat', clothes: 'clothes', back: 'back' };

const has = (w: Wardrobe, drawer: DrawerId, id: string) => w.drawers[drawer].some((p) => p.id === id);
const dressed = (look: Look, w: Wardrobe) => clothed(look, (id) => has(w, 'clothes', id));

/**
 * The look as it can be drawn: an id the wardrobe does not have (another version, a value edited by hand) gives way to
 * the first look's, a colour its part does not come in to the part's first. The very same object when all is known, so what
 * is drawn from it is not drawn again.
 */
export function fitLook(look: Look | null, w: Wardrobe): Look {
  if (!look) return w.first;
  const pieces = { ...look.pieces };
  for (const d of DRAWERS) if (!(has(w, d, pieces[d]) || (pieces[d] === NONE && mayBeEmpty(d)))) pieces[d] = w.first.pieces[d];
  const fitted = dressed({ ...look, pieces }, w);
  const tints = { ...look.tints };
  for (const t of TINTS) {
    const colours = w.colours(t, fitted);
    if (colours.length && !colours.some((c) => c.id === tints[t])) tints[t] = colours.find((c) => c.id === w.first.tints[t])?.id ?? colours[0]!.id;
  }
  const same = DRAWERS.every((d) => fitted.pieces[d] === look.pieces[d]) && TINTS.every((t) => tints[t] === look.tints[t]);
  return same ? look : { ...fitted, tints };
}

/**
 * A piece put on. Another kind comes in its own colours (a fox has no use for a frog's green): the one the child gave
 * that kind before, if it was one of the last looks (`before`, the latest last), else the kind's first.
 */
export function putOn(look: Look, drawer: DrawerId, id: string, w: Wardrobe, before: readonly Look[] = []): Look {
  const next = dressed({ ...look, pieces: { ...look.pieces, [drawer]: id } }, w);
  if (drawer !== 'kind' || id === look.pieces.kind) return next;
  const colours = w.colours('body', next);
  const once = before.findLast((l) => l.pieces.kind === id && colours.some((c) => c.id === l.tints.body));
  const body = once?.tints.body ?? colours[0]?.id;
  // (a child comes with a head of hair, as most do; none is a choice of its own in that drawer)
  const hair = id === CHILD && next.pieces.hair === NONE ? (w.drawers.hair[0]?.id ?? NONE) : next.pieces.hair;
  return { ...next, pieces: { ...next.pieces, hair }, tints: { ...next.tints, body: body ?? next.tints.body } };
}

export const paint = (look: Look, tint: TintId, id: string): Look => ({ ...look, tints: { ...look.tints, [tint]: id } });
export const stand = (look: Look, stance: Stance): Look => ({ ...look, stance });

/** What a ready-made set takes off when it has nothing of its own there; who one is, the face, the glasses, the friend and the place stay. */
const CHANGED: readonly DrawerId[] = ['hat', 'clothes', 'back', 'hand'];

export function dressIn(look: Look, outfit: Outfit, w: Wardrobe): Look {
  const bare = Object.fromEntries(CHANGED.map((d) => [d, NONE]));
  return dressed({ ...look, pieces: { ...look.pieces, ...bare, ...outfit.pieces }, tints: { ...look.tints, ...outfit.tints } }, w);
}

/** How often „Surprinde-mă” leaves a drawer empty: a hat nearly always, all of it at once hardly ever. */
const EMPTY: Partial<Record<DrawerId, number>> = { marks: 0.5, hair: 0.1, hat: 0.15, glasses: 0.6, clothes: 0.1, back: 0.45, hand: 0.45, pal: 0.35 };
/** The stances a surprise comes in: awake, so its new eyes are seen. */
const AWAKE: readonly Stance[] = ['idle', 'wave', 'cheer', 'celebrate', 'point'];

/**
 * „Surprinde-mă”: a merry mix of what the child already has, never of what is still to be won. Two colours dress it, the
 * hat and the back in one and the clothes in the other, so it looks chosen and not spilled. It always comes out clearly
 * different from the look before it.
 */
export function surprise(look: Look, w: Wardrobe, owns: Owns, random: () => number = Math.random): Look {
  const one = <T,>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
  const other = <T,>(list: readonly T[], not: T): T => { const rest = list.filter((x) => x !== not); return one(rest.length ? rest : list); };
  let next = look;
  for (const d of DRAWERS) {
    if (random() < (EMPTY[d] ?? 0)) { next = putOn(next, d, NONE, w); continue; }
    const mine = w.drawers[d].filter((p) => owns(d, p)).map((p) => p.id);
    // never the piece it had: every drawer that is not empty is new
    if (mine.length) next = putOn(next, d, other(mine, look.pieces[d]), w);
  }
  const colour = (t: TintId, not?: string) => other(w.colours(t, next).map((c) => c.id), not ?? '');
  const accent = colour('hat');
  const tints: Look['tints'] = { ...next.tints, body: colour('body'), hair: colour('hair', next.tints.body), hat: accent, clothes: colour('clothes', accent) };
  tints.back = w.colours('back', next).some((c) => c.id === accent) ? accent : colour('back');
  return { ...next, tints, stance: other(AWAKE, look.stance) };
}

/** The look in words, for whoever cannot see it: „Vulpe, pălărie de paie, ochelari rotunzi”. */
export function describeLook(look: Look, w: Wardrobe, locale: Locale): string {
  const said: readonly DrawerId[] = ['kind', 'hat', 'glasses', 'clothes', 'back', 'hand', 'pal', 'scene'];
  const words = said.flatMap((d) => w.drawers[d].find((p) => p.id === look.pieces[d])?.name[locale] ?? []);
  return words.map((n, i) => (i ? n.charAt(0).toLocaleLowerCase(locale) + n.slice(1) : n)).join(', ');
}
