import { NONE } from '@/avatar/dress';
import { DRAWERS, TINTS, type DrawerId, type Look } from '@/avatar/types';

/**
 * How the character answers a choice: each kind of thing comes on in its own small way. Every layer of a piece is a
 * group of the drawing with `data-piece` and no transform of its own, so the browser moves it (`translate`, `rotate`,
 * `scale`, opacity) over the figure's own breathing, and a new choice cuts the last one short. Lengths are in units of
 * the drawing (120 by 120), and each move turns about a point of it.
 */
interface Move { about: string; ms: number; frames: Keyframe[] }

const FALL = 'cubic-bezier(.45, .05, .85, .55)';
const REST: Keyframe = { opacity: 1, translate: '0px 0px', rotate: '0deg', scale: '1 1' };
const rise = 'ease-out';

const COMES: Record<Exclude<DrawerId, 'kind' | 'scene'>, Move> = {
  // falls from above, lands squashed, bounces once
  hat: { about: '60px 32px', ms: 400, frames: [
    { opacity: 0, translate: '0px -46px', rotate: '-12deg', scale: '1 1', easing: FALL }, { opacity: 1, translate: '0px -38px', rotate: '-9deg', scale: '1 1', offset: 0.14, easing: FALL },
    { translate: '0px 0px', rotate: '0deg', scale: '1 1', offset: 0.44, easing: rise }, { translate: '0px 1px', scale: '1.12 .82', offset: 0.56, easing: rise },
    { translate: '0px -5px', scale: '.97 1.05', offset: 0.78, easing: 'ease-in' }, REST] },
  // springs up from the head
  hair: { about: '60px 46px', ms: 320, frames: [{ opacity: 0, scale: '.82 .5', easing: rise }, { opacity: 1, scale: '1.05 1.12', offset: 0.55, easing: 'ease-in-out' }, { scale: '.99 .97', offset: 0.8 }, REST] },
  // slide on from the side, a touch too far, and back
  glasses: { about: '60px 57px', ms: 340, frames: [{ opacity: 0, translate: '46px -8px', rotate: '18deg', easing: rise }, { opacity: 1, translate: '20px -3px', rotate: '8deg', offset: 0.3, easing: rise }, { translate: '-3px 0px', rotate: '-3deg', offset: 0.72, easing: 'ease-in-out' }, REST] },
  // pulled straight with a tug, there from the first moment: nobody stands undressed, not even for a blink
  clothes: { about: '60px 104px', ms: 320, frames: [{ scale: '1 1', easing: rise }, { scale: '1.12 1.06', offset: 0.35, easing: 'ease-in-out' }, { scale: '.99 .98', offset: 0.7, easing: rise }, { scale: '1 1' }] },
  // unfurls, catches the wind, falls back
  back: { about: '60px 78px', ms: 460, frames: [{ opacity: 0, scale: '.2 .5', rotate: '0deg', easing: rise }, { opacity: 1, scale: '1.14 1.06', rotate: '5deg', offset: 0.42, easing: 'ease-in-out' }, { scale: '.96 1', rotate: '-4deg', offset: 0.72, easing: 'ease-in-out' }, REST] },
  // swings up into the hand
  hand: { about: '44px 96px', ms: 360, frames: [{ opacity: 0, scale: '.2 .2', rotate: '-70deg', easing: rise }, { opacity: 1, scale: '1.14 1.14', rotate: '14deg', offset: 0.55, easing: 'ease-in-out' }, REST] },
  // comes hopping from the side
  pal: { about: '104px 107px', ms: 460, frames: [
    { opacity: 0, translate: '30px 0px', easing: rise }, { opacity: 1, translate: '20px -13px', offset: 0.26, easing: 'ease-in' }, { translate: '10px 0px', scale: '1.12 .86', offset: 0.48, easing: rise },
    { translate: '4px -7px', scale: '.98 1.04', offset: 0.68, easing: 'ease-in' }, { translate: '0px 0px', scale: '1.08 .92', offset: 0.86 }, REST] },
  eyes: { about: '60px 57px', ms: 240, frames: [{ scale: '1 .08', easing: rise }, { scale: '1.1 1.16', offset: 0.6, easing: 'ease-in-out' }, REST] },
  mouth: { about: '60px 68px', ms: 240, frames: [{ scale: '.3 .3', easing: rise }, { scale: '1.25 1.25', offset: 0.6, easing: 'ease-in-out' }, REST] },
  marks: { about: '60px 58px', ms: 240, frames: [{ opacity: 0, scale: '.8 .8', easing: rise }, { opacity: 1, scale: '1.08 1.08', offset: 0.6, easing: 'ease-in-out' }, REST] },
};
/** A new colour: the piece that took it swells for a moment. */
const PAINTED = (about: string): Move => ({ about, ms: 220, frames: [{ scale: '1 1' }, { scale: '1.09 1.09', offset: 0.45, easing: 'ease-in-out' }, { scale: '1 1' }] });

/** What the whole figure does, about its feet. */
const FEET = '50% 90%';
const DIP: Move = { about: FEET, ms: 220, frames: [{ scale: '1 1' }, { scale: '1.025 .965', offset: 0.4, easing: 'ease-in-out' }, { scale: '1 1' }] };
const SHRUG: Move = { about: FEET, ms: 260, frames: [{ rotate: '0deg' }, { rotate: '-2.500deg', offset: 0.35 }, { rotate: '2deg', offset: 0.7 }, { rotate: '0deg' }] };
const SWELL: Move = { about: FEET, ms: 220, frames: [{ scale: '1 1' }, { scale: '1.04 1.04', offset: 0.45, easing: 'ease-in-out' }, { scale: '1 1' }] };
/** Somebody else: pops up out of the ground. */
const POP: Move = { about: FEET, ms: 340, frames: [{ opacity: 0.4, scale: '.7 .5', easing: rise }, { opacity: 1, scale: '.96 1.1', offset: 0.5, easing: 'ease-in-out' }, { scale: '1.03 .97', offset: 0.78 }, { opacity: 1, scale: '1 1' }] };
/** „Surprinde-mă”: turns once about itself, and has changed. */
const TWIRL: Move = { about: FEET, ms: 460, frames: [{ scale: '1 1', easing: 'ease-in' }, { scale: '0 1.05', offset: 0.24, easing: 'linear' }, { scale: '-1 1.05', offset: 0.44, easing: 'linear' }, { scale: '0 1.03', offset: 0.64, easing: rise }, { scale: '1 1' }] };
/** This many things changed at once are not a hat put on: the whole figure turns. */
const MANY = 6;
/** The things of a set come on one after another. */
const APART = 60;

let playing: Animation[] = [];
function play(el: Element, { about, ms, frames }: Move, delay = 0): void {
  const it = el as SVGElement;
  if (typeof it.animate !== 'function') return;
  if (it.dataset.piece) it.style.transformBox = 'view-box';
  it.style.transformOrigin = about;
  playing.push(it.animate(frames, { duration: ms, delay, fill: 'backwards' }));
}
/** Cuts short whatever is still coming on. */
export function settle(): void {
  for (const a of playing) a.cancel();
  playing = [];
}

/** The drawers in which two looks differ. */
export const changedIn = (a: Look, b: Look): DrawerId[] => DRAWERS.filter((d) => a.pieces[d] !== b.pieces[d]);

/** The figure goes from one look to another: a hat put on, a set, a step back, a surprise (the drawing already shows the new one). */
export function dressUp(figure: Element, before: Look, after: Look): void {
  settle();
  const layers = (d: DrawerId) => figure.querySelectorAll(`[data-piece="${d}"]`);
  const changed = changedIn(before, after).filter((d) => d !== 'scene');
  if (changed.length >= MANY) { play(figure, TWIRL); return; }
  if (changed.includes('kind')) { play(figure, POP); return; }
  const put = changed.filter((d) => after.pieces[d] !== NONE) as (keyof typeof COMES)[];
  put.forEach((d, i) => { for (const el of layers(d)) if (d !== 'clothes' || !el.closest('[data-part^="arm"]')) play(el, COMES[d], i * APART); }); // (a sleeve goes with its arm)
  if (put.includes('hat')) play(figure, DIP, 170);
  else if (changed.length && !put.length) play(figure, SHRUG);
  if (changed.length) return;
  for (const t of TINTS) {
    if (before.tints[t] === after.tints[t]) continue;
    if (t === 'body') play(figure, SWELL);
    else for (const el of layers(t)) play(el, PAINTED(COMES[t].about));
  }
}

/** The rays behind the figure when a long wish comes true: they open, turn a little and go. */
export const WISH_MS = 2800;
export function shine(rays: Element): void {
  if (typeof rays.animate === 'function') rays.animate([{ opacity: 0, scale: '.3', rotate: '-14deg', easing: rise }, { opacity: 1, scale: '1', rotate: '0deg', offset: 0.18 }, { opacity: 1, scale: '1.04', rotate: '16deg', offset: 0.8 }, { opacity: 0, scale: '1.1', rotate: '20deg' }], { duration: WISH_MS, fill: 'forwards' });
}

/** The place comes up behind the figure, over the one before it. */
export function arrive(place: Element): void {
  if (typeof place.animate === 'function') place.animate([{ opacity: 0, scale: '1.08' }, { opacity: 1, scale: '1' }], { duration: 320, easing: 'ease-out' });
}
