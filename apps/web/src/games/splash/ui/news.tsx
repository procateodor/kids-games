import type { ReactNode } from 'react';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import { drawItem } from '../camp/itemArt';
import { HERO_NAMES, ITEM_NAMES } from '../engine/names';
import { STAGES, campWaits, stageHero, stageItem, type Rewards, type Save } from '../engine/save';
import { HERO_AT_EASE, drawHero } from '../render/art';
import { Art } from './Art';

/** What a trail won has to tell: a line for its card, and for something new a word over the room and a small picture. */
export interface News { line: string; call?: string; tile?: { label: string; value: ReactNode } }

const NEAR = 2;

const WORDS = {
  ro: {
    fresh: 'Nou',
    gift: (n: string) => `Ai primit: ${n}.`, friend: (n: string) => `${n} vine cu tine de acum.`, joins: (n: string) => `${n} vine cu tine!`,
    toItem: (n: number, name: string) => (n === 1 ? `Încă o potecă și primești: ${name}.` : `Încă ${roCount(n, 'potecă', 'poteci')} și primești: ${name}.`),
    toFriend: (n: number, name: string) => (n === 1 ? `Încă o potecă și vine cu tine ${name}.` : `Încă ${roCount(n, 'potecă', 'poteci')} și vine cu tine ${name}.`),
    camp: 'Ai destui stropi pentru ceva nou în tabără.',
  },
  en: {
    fresh: 'New',
    gift: (n: string) => `You got: ${n}.`, friend: (n: string) => `${n} comes along from now on.`, joins: (n: string) => `${n} comes along!`,
    toItem: (n: number, name: string) => `${enCount(n, 'more trail', 'more trails')} and you get: ${name}.`,
    toFriend: (n: number, name: string) => `${enCount(n, 'more trail', 'more trails')} and ${name} comes along.`,
    camp: 'You have the drops for something new in the camp.',
  },
} as const;

/** After a trail won: the friend or the gear it brought, or else the one thing nearest to look forward to. */
export function newsOf(before: Save, after: Save, won: Rewards, locale: Locale): News | null {
  const w = WORDS[locale];
  const hero = won.heroes[0];
  const item = won.items[0];
  const call = hero ? w.joins(HERO_NAMES[hero][locale]) : item ? `${ITEM_NAMES[item][locale]}!` : '';
  if (call) {
    return {
      call, line: hero ? w.friend(HERO_NAMES[hero][locale]) : w.gift(ITEM_NAMES[item!][locale]),
      tile: {
        label: w.fresh,
        value: (
          <Art size={36} className="-my-1" draw={(ctx, size, pal) => {
            if (item && !hero) { drawItem(ctx, item, size, pal); return; }
            ctx.translate(0, size * 0.06);
            drawHero(ctx, hero!, size * 0.4, { ...HERO_AT_EASE, aim: Math.PI / 2 }, pal);
          }} />
        ),
      },
    };
  }
  let at = after.cleared + 1;
  while (at <= STAGES && !stageHero(at) && !stageItem(at)) at++;
  const friend = stageHero(at);
  const gear = stageItem(at);
  const n = at - after.cleared;
  const next = friend ? w.toFriend(n, HERO_NAMES[friend][locale]) : gear ? w.toItem(n, ITEM_NAMES[gear][locale]) : '';
  // (said once, as the drops first come to enough: the camp's key keeps its small sign after that)
  const line = campWaits(after) && !campWaits(before) && !(next && n <= NEAR) ? w.camp : next;
  return line ? { line } : null;
}
