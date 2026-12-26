import type { Locale } from '../types';
import type { Tips } from './types';

const load: Record<Locale, () => Promise<{ TIPS_BOARD: Tips }>> = { ro: () => import('./tips.board.ro'), en: () => import('./tips.board.en') };
const known: Partial<Record<Locale, Tips>> = {};

/** The tips' words, asked for once a language (a file that has gone after a release leaves the signs and the showing). */
export const askTips = (locale: Locale): Promise<Tips> =>
  known[locale] ? Promise.resolve(known[locale]) : load[locale]().then((m) => (known[locale] = m.TIPS_BOARD), () => ({}));

/** A tip in the words of what the child plays with. */
export function wordsOf(tip: Tips[string] | undefined, by: 'touch' | 'keys' | 'pad'): string | null {
  if (!tip) return null;
  return typeof tip === 'string' ? tip : by === 'touch' ? tip.touch : by === 'pad' ? tip.pad ?? tip.touch : tip.keys;
}
