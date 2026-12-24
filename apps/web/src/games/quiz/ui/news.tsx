import type { ReactNode } from 'react';
import { selectGameTotals, selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import { LOOKS } from '../looks';
import { Swatch } from './Swatch';

/** What a round won has to tell: a line for its card, and for new cards a word over the table and a small picture. */
export interface News { line: string; call?: string; tile?: { label: string; value: ReactNode } }

const WORDS = {
  ro: {
    fresh: 'Nou',
    cards: (name: string) => `Cartonașe noi: ${name}!`,
    toCards: (n: number, name: string) => (n === 1 ? `Încă o stea până la cartonașele „${name}”.` : `Încă ${roCount(n, 'stea', 'stele')} până la cartonașele „${name}”.`),
  },
  en: {
    fresh: 'New',
    cards: (name: string) => `New cards: ${name}!`,
    toCards: (n: number, name: string) => `${enCount(n, 'more star', 'more stars')} to the “${name}” cards.`,
  },
} as const;

/**
 * After a round won: the cards its stars opened, or else how many stars the next ones are away. Asked as the round
 * ends, before the app has written the result down, so the stars it adds are counted here.
 */
export function newsOf(levelId: string, got: number, locale: Locale): News | null {
  const w = WORDS[locale];
  const data = useGamificationStore.getState().data;
  const had = selectGameTotals(data, 'istetii').stars;
  const stars = had + Math.max(0, got - (selectLevelRecord(data, 'istetii', levelId)?.stars ?? 0));
  const open = LOOKS.find((l) => l.stars > had && l.stars <= stars);
  if (open) { const call = w.cards(open.name[locale]); return { call, line: call, tile: { label: w.fresh, value: <span className="-my-1 block *:size-9!"><Swatch id={open.id} /></span> } }; }
  const next = LOOKS.find((l) => l.stars > stars);
  return next ? { line: w.toCards(next.stars - stars, next.name[locale]) } : null;
}
