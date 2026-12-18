import { DEFAULT_THEME, isThemeId, setBrandTheme, switchWithoutTransitions, type ThemeId } from '@poiana/ui';

export type ThemeChoice = 'light' | 'dark' | 'system';
const KEY = 'poiana-runbook-theme';
export const storedTheme = (): ThemeChoice => (localStorage.getItem(KEY) as ThemeChoice | null) ?? 'system';
const media = () => matchMedia('(prefers-color-scheme: dark)');
let unlisten: (() => void) | null = null;
export function applyTheme(choice: ThemeChoice) {
  localStorage.setItem(KEY, choice);
  unlisten?.();
  unlisten = null;
  const set = () => {
    const dark = choice === 'dark' || (choice === 'system' && media().matches);
    const root = document.documentElement;
    if (root.classList.contains('dark') !== dark) switchWithoutTransitions(() => root.classList.toggle('dark', dark));
  };
  set();
  if (choice === 'system') {
    const m = media();
    m.addEventListener('change', set);
    unlisten = () => m.removeEventListener('change', set);
  }
}

/* The brand theme (D-126), separate from light/dark: Poiana by default. */
const BRAND_KEY = 'poiana-runbook-brand';
export const storedBrand = (): ThemeId => {
  const v = localStorage.getItem(BRAND_KEY);
  return isThemeId(v) ? v : DEFAULT_THEME;
};
export function applyBrand(brand: ThemeId) {
  localStorage.setItem(BRAND_KEY, brand);
  setBrandTheme(brand);
}
