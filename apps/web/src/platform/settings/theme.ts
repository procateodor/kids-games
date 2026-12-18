import { themeColor, type Theme } from '@poiana/tokens';

export type ThemeSetting = 'system' | Theme;

const mq = (q: string) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;

/** Resolves 'system' exactly as theme-init.js does before first paint (doc 20 §3.5). */
export function resolveTheme(setting: ThemeSetting): Theme {
  if (setting !== 'system') return setting;
  if (mq('(prefers-contrast: more)') || mq('(forced-colors: active)')) return 'contrast';
  return mq('(prefers-color-scheme: dark)') ? 'dark' : 'light';
}

export function applyTheme(setting: ThemeSetting): Theme {
  const theme = resolveTheme(setting);
  document.documentElement.setAttribute('data-theme', theme);
  // @poiana/ui keys its dark mode on the class (D-127); high contrast has no library twin yet and stays light there
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor[theme]);
  return theme;
}

/** Re-applies a 'system' theme when the OS preference changes. Returns an unsubscribe. */
export function watchSystemTheme(setting: ThemeSetting): () => void {
  if (setting !== 'system' || !window.matchMedia) return () => {};
  const queries = ['(prefers-color-scheme: dark)', '(prefers-contrast: more)', '(forced-colors: active)'].map((q) => window.matchMedia(q));
  const on = () => applyTheme('system');
  queries.forEach((q) => q.addEventListener?.('change', on));
  return () => queries.forEach((q) => q.removeEventListener?.('change', on));
}
