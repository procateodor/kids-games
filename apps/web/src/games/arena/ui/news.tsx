import type { ReactNode } from 'react';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import { CAMP_STRINGS as CAMP } from '../camp/strings';
import { HATS } from '../engine/data';
import { CHAMPIONS } from '../engine/names';
import { levelOfSave, pointsLeft, type Rewards, type Save } from '../engine/save';
import { drawHat } from '../render/art';
import { Art } from './Art';

/** What a match won has to tell: a line for its card, and for something new a word over the log and a small picture. */
export interface News { line: string; call?: string; tile?: { label: string; value: ReactNode } }

/** A league's matches; the last one is its champion's. */
const LEAGUE = 8;
const LEAGUES = 12;

const WORDS = {
  ro: {
    fresh: 'Nou',
    league: (n: number) => `Liga ${n} câștigată!`, hat: (name: string) => `Nou în prăvălie: ${name}.`,
    level: (n: number, points: number) => `Campionul tău are nivelul ${n}: ${roCount(points, 'punct', 'puncte')} de pus în tabără.`,
    next: (name: string) => `Urmează campionul ligii: ${name}!`,
    toChampion: (n: number, name: string) => (n === 1 ? `Încă un meci până la campionul ligii, ${name}.` : `Încă ${roCount(n, 'meci', 'meciuri')} până la campionul ligii, ${name}.`),
  },
  en: {
    fresh: 'New',
    league: (n: number) => `League ${n} won!`, hat: (name: string) => `New in the shop: ${name}.`,
    level: (n: number, points: number) => `Your champion is level ${n}: ${enCount(points, 'point', 'points')} to place in the camp.`,
    next: (name: string) => `Next comes the league’s champion: ${name}!`,
    toChampion: (n: number, name: string) => `${enCount(n, 'more match', 'more matches')} to the league’s champion, ${name}.`,
  },
} as const;

/** After a match won: the league won with its champion's hat, a new level, or else how far the league's champion is. */
export function newsOf(before: Save, after: Save, won: Rewards, locale: Locale): News | null {
  const w = WORDS[locale];
  const league = Math.floor(after.cleared / LEAGUE);
  if (league > Math.floor(before.cleared / LEAGUE)) {
    const hat = HATS.find((h) => h.league === league);
    const call = w.league(league);
    return {
      call, line: hat ? `${call} ${w.hat(CAMP[locale].hats.name[hat.id - 1]!)}` : call,
      tile: hat && { label: w.fresh, value: <Art size={36} className="-my-1 rounded-lg bg-[color-mix(in_oklab,var(--color-blue-400)_38%,var(--color-card))]" draw={(ctx, size, pal) => drawHat(ctx, hat.kind, size, pal)} /> },
    };
  }
  if (won.levels > 0) return { line: w.level(levelOfSave(after), pointsLeft(after)) };
  if (league >= LEAGUES) return null;
  const name = CHAMPIONS[league]!.name[locale];
  const n = (league + 1) * LEAGUE - after.cleared - 1;
  return { line: n > 0 ? w.toChampion(n, name) : w.next(name) };
}
