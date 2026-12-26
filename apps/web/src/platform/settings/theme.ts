import { themeColor, type Theme } from '@poiana/tokens';
import { switchWithoutTransitions } from '@poiana/ui';

export type ThemeSetting = 'system' | Theme;

const mq = (q: string) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;

/** Resolves 'system' exactly as theme-init.js does before first paint (doc 20 §3.5). */
export function resolveTheme(setting: ThemeSetting): Theme {
  if (setting !== 'system') return setting;
  if (mq('(prefers-contrast: more)') || mq('(forced-colors: active)')) return 'contrast';
  return mq('(prefers-color-scheme: dark)') ? 'dark' : 'light';
}

/**
 * Sets the page's theme. A change lands whole in one frame (D-152): colour transitions are off while it is applied, or
 * every part with one (a field's border, a key's face) fades for 150 ms after the rest has already changed, and a
 * quick change back catches those fades half way.
 */
export function applyTheme(setting: ThemeSetting): Theme {
  const theme = resolveTheme(setting);
  const root = document.documentElement;
  const dark = theme === 'dark';
  const set = () => {
    root.setAttribute('data-theme', theme);
    // @poiana/ui keys its dark mode on the class (D-127); high contrast is its light mode with other values, set on the
    // attribute (design/ui.css), and black boards in the games (`contrastMix` below)
    root.classList.toggle('dark', dark);
  };
  // (the first call finds the theme already set, by theme-init.js before first paint)
  if (root.getAttribute('data-theme') === theme && root.classList.contains('dark') === dark) set();
  else switchWithoutTransitions(set, root);
  // the status bar takes the page's own background (D-176): the theme's token at once, then, a frame later once the new
  // theme is on, the colour the page is really painted (the library's white or night on the app's pages)
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', themeColor[theme]);
  requestAnimationFrame(() => {
    const page = document.body ? getComputedStyle(document.body).backgroundColor : '';
    if (page && page !== 'rgba(0, 0, 0, 0)') meta?.setAttribute('content', page);
  });
  return theme;
}

/** How long a choice of theme has to show itself before the page is painted anew (the choice's own change takes 150 ms). */
const CHOICE_MS = 160;
let chosenAt: number | null = null;
/** The child chose a theme on a key: the key answers first, the page follows (`applyThemeAfterChoice`). */
export const themeChosen = (): void => { chosenAt = performance.now(); };

/**
 * `applyTheme`, but after a choice just made on a key: painting the whole page anew takes a phone a good part of a second,
 * and the key pressed stood still until it was done (D-276). Any other change (another child, a saved setting) is at once.
 * Returns what gives it up.
 */
export function applyThemeAfterChoice(setting: ThemeSetting): () => void {
  const now = chosenAt === null || performance.now() - chosenAt > CHOICE_MS;
  chosenAt = null;
  if (now) { applyTheme(setting); return () => {}; }
  const t = window.setTimeout(() => applyTheme(setting), CHOICE_MS);
  return () => window.clearTimeout(t);
}

/** Re-applies a 'system' theme when the OS preference changes. Returns an unsubscribe. */
export function watchSystemTheme(setting: ThemeSetting): () => void {
  if (setting !== 'system' || !window.matchMedia) return () => {};
  const queries = ['(prefers-color-scheme: dark)', '(prefers-contrast: more)', '(forced-colors: active)'].map((q) => window.matchMedia(q));
  const on = () => applyTheme('system');
  queries.forEach((q) => q.addEventListener?.('change', on));
  return () => queries.forEach((q) => q.removeEventListener?.('change', on));
}

type Colour = readonly [number, number, number];

/**
 * The ground of every game's board in the high-contrast theme, and the night hue by which the games darken their things
 * there: black, but known by identity, so no other theme's colour is touched by `contrastMix`. (They live here, not in
 * games/kit/palette.ts, because this file is loaded anyway and every game's own size is counted.)
 */
export const CONTRAST_GROUND: Colour = [0, 0, 0];
const CONTRAST_NIGHT: Colour = [0, 0, 0];

/**
 * What a board reads in the high-contrast theme in place of the page's own properties, else null. It is each game's night
 * look on a black ground: its bright things (the one who plays, what to gather, what to avoid) stand out there without an
 * outline, where on a pale ground lime, gold and pink stay under 2:1. The orange is the games' wood, which must not be as
 * dark as the path it lies on.
 */
export const contrastColours = (): Record<string, Colour> | null => (document.documentElement.dataset.theme !== 'contrast' ? null : {
  '--card': CONTRAST_GROUND, '--foreground': [255, 255, 255], '--color-night-900': CONTRAST_NIGHT, '--color-orange-700': [255, 190, 125],
});

/**
 * A colour `t` of the way from `a` to `b` when either is the high-contrast ground, else null. From the ground the way is
 * bent: the games paint their scenery a short step from it, which gets shorter, and what stands in the way (a rock, a
 * storm) a long one, which gets longer, so the two part. Into the ground a colour sinks towards under black, so that one
 * half way in (the night look's own way with a scene) lands near black, not at mid grey.
 */
export function contrastMix(a: Colour, b: Colour, t: number): Colour | null {
  const from = a === CONTRAST_GROUND || a === CONTRAST_NIGHT;
  const night = b === CONTRAST_NIGHT;
  if (!from && !night && b !== CONTRAST_GROUND) return null;
  if (from && night) return CONTRAST_GROUND;
  // (greys are things sooner than colours are: a rock is a third of the way to white)
  const half = from && Math.min(...b) === 255 ? 0.3 : 0.5;
  const step = from || night ? 1 / (1 + (((1 - t) * half) / (t * (1 - half))) ** 2) : t;
  const mix = (i: 0 | 1 | 2) => (from ? b[i] * step : Math.max(0, a[i] - (a[i] + 160) * step));
  return [mix(0), mix(1), mix(2)];
}

const light = (c: Colour) => c.reduce((sum, v, i) => { const s = v / 255; return sum + (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]!; }, 0.05);

/**
 * A thing's colour in the high-contrast theme, made brighter, its hue kept as long as it can be, until it reads on the
 * dark ground it lies on (3:1 and a little for the rounding); in every other theme the colour itself. For the few things
 * the bend above leaves too near their ground: wood, water, stone.
 */
export function contrastLift(c: Colour, ground: Colour, least = 3.1): Colour {
  if (document.documentElement.dataset.theme !== 'contrast') return c;
  for (const enough = Math.min(1.05, least * light(ground)); light(c) < enough;) c = [Math.min(255, c[0] * 1.03 + 1), Math.min(255, c[1] * 1.03 + 1), Math.min(255, c[2] * 1.03 + 1)];
  return c;
}

/** The other way about: a scene's palest ground (a white cloud) made darker there, so that dark things stand out on it with little lift of their own. */
export function contrastSink(c: Colour, most = 0.5): Colour {
  if (document.documentElement.dataset.theme === 'contrast') while (light(c) > most) c = [c[0] * 0.97, c[1] * 0.97, c[2] * 0.97];
  return c;
}
