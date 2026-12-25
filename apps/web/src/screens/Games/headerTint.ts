import { useLayoutEffect } from 'react';

/*
 * The header is one solid colour up to the very top of the screen, in the browser and as the app on the Home Screen (the
 * owner, D-232): the page's own colour under the app's bar, a unit's colour while a game's unit bar is pinned, and a short
 * blend from any of them to the next. What stands over the page there (the browser's status bar, or the phone's) takes it
 * from three places, all set here in the same frame:
 *  - the theme colour (Chrome, Android, older Safari);
 *  - a strip fixed at the very top (Safari 26 and up ignores the theme colour, takes the colour of such an element, and
 *    keeps it until a new element is there: so a new strip for every colour). It paints nothing over the page: its
 *    background is clipped to its text, and it has none;
 *  - inside the strip, a ground as high as the phone's own status bar where the page reaches under it (on the Home Screen):
 *    that one is painted. In a browser's tab it has no height.
 * The clock's and the signal's colour is not ours: the phone draws them black or white by the colour's brightness.
 * Kept outside React, so the page is not drawn again on every frame of a blend.
 */
const STRIP = 'pointer-events-none fixed inset-x-0 top-0 z-30 h-[max(11px,env(safe-area-inset-top))] text-transparent [-webkit-background-clip:text] [background-clip:text]';
const GROUND = 'h-[env(safe-area-inset-top)]';

type Rgb = [number, number, number];
const rgbOf = (c: string): Rgb | null => {
  const m = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const between = (a: Rgb, b: Rgb, k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * k)).join(', ')})`;

/** The page's own colour: the first of the body and the root that is painted (in WebKit the body reads as clear). */
const pageColour = (): string => {
  for (const el of [document.body, document.documentElement]) {
    const c = getComputedStyle(el).backgroundColor;
    if (c && !/^rgba\(.*,\s*0\)$/.test(c) && c !== 'transparent') return c;
  }
  return 'rgb(255, 255, 255)';
};

/** The unit bar's growth as it pins (its 200 ms `ease-out`, Tailwind's cubic-bezier(0, 0, 0.2, 1)), as a share of the way at `t`. */
function easeOut(t: number): number {
  // x(s) = 0.6 s²(1 − s) + s³, y(s) = 3 s²(1 − s) + s³: find s for x = t by halving, then read y
  let lo = 0, hi = 1, s = t;
  for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; const x = 0.6 * s * s * (1 - s) + s * s * s; if (x < t) lo = s; else hi = s; }
  return 3 * s * s * (1 - s) + s * s * s;
}

/** How long the bar takes to pin or let go, and how long its colour is followed after any change (its own colour fades over 300 ms). */
const BLEND_MS = 200;
const FOLLOW_MS = 400;

let bars = 0;
let strip: HTMLElement | null = null;
let shown = '';
/** The pinned unit bar, read as it is painted, so the two are the same on every frame of its own fade; none: the page. */
let pinnedBar: HTMLElement | null = null;
let blend: { from: Rgb; start: number } | null = null;
let frame = 0;

function paint(colour: string): void {
  shown = colour;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
  if (!bars) return;
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.dataset.headerTint = '';
  el.className = STRIP;
  el.style.backgroundColor = colour;
  const ground = document.createElement('div');
  ground.className = GROUND;
  ground.style.backgroundColor = colour;
  el.append(ground);
  if (strip) strip.replaceWith(el); else document.body.append(el);
  strip = el;
}

/** Brings the header to the colour it should have now and keeps it there while that colour is still moving. */
function follow(): void {
  cancelAnimationFrame(frame);
  const began = performance.now();
  const step = (now: number) => {
    const goal = pinnedBar ? getComputedStyle(pinnedBar).backgroundColor : pageColour();
    const k = blend ? Math.min(1, Math.max(0, (now - blend.start) / BLEND_MS)) : 1;
    const to = rgbOf(goal);
    const colour = blend && k < 1 && to ? between(blend.from, to, easeOut(k)) : goal;
    if (k >= 1) blend = null;
    if (colour !== shown || (bars && !strip)) paint(colour);
    if (blend || now - began < FOLLOW_MS) frame = requestAnimationFrame(step);
  };
  step(began);
}

/** The app's bar is on the page: the header is solid, in the page's colour until a unit bar pins, and follows the theme. */
export function useSolidHeader(): void {
  useLayoutEffect(() => {
    bars += 1;
    // (the page takes its ground in an effect that runs after this one: it is followed for a moment)
    follow();
    const theme = new MutationObserver(follow);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => {
      theme.disconnect();
      bars -= 1;
      if (bars) return;
      cancelAnimationFrame(frame);
      blend = null;
      strip?.remove();
      strip = null;
    };
  }, []);
}

/**
 * A game's unit bar, on a phone or a tablet: while it is pinned the header is its colour. It blends in as the bar grows to
 * the screen's edges and out as it lets go, and keeps step with the bar's own fade from one unit's colour to the next; with
 * motion off each change is at once.
 */
export function usePinnedTint(pinned: boolean, bar: { current: HTMLElement | null }, tone: string, still: boolean): void {
  useLayoutEffect(() => {
    const phone = !!window.matchMedia?.('(max-width: 1023.98px)').matches;
    const next = pinned && phone ? bar.current?.querySelector<HTMLElement>('[data-slot="unit-banner"]') ?? null : null;
    if (!next !== !pinnedBar) {
      const from = rgbOf(shown);
      blend = still || !from ? null : { from, start: performance.now() };
      pinnedBar = next;
    }
    follow();
  }, [pinned, tone, bar, still]);
  // the page is left: the header is the page's again, at once
  useLayoutEffect(() => () => { pinnedBar = null; blend = null; paint(pageColour()); }, []);
}
