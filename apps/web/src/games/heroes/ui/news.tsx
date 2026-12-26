import type { ReactNode } from 'react';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import { advise } from '../engine/advice';
export { teamWaits } from '../engine/advice';
import { LEVELS } from '../engine/levels';
import { HERO_NAMES } from '../engine/names';
import { clearedCount, owns, starsOf, totalStars, type Rewards, type Save } from '../engine/save';
import { nextChoiceAt } from '../engine/shop';
import type { Role } from '../engine/types';
import type { HeroesStrings } from '../strings';
import { HeroArt } from './Art';

/** What a stage won has to tell: a line for its card, and for a new friend a word over the field and a small picture. */
export interface News { line: string; call?: string; tile?: { label: string; value: ReactNode } }

const WORDS = {
  ro: {
    fresh: 'Nou', choice: 'Alegi un erou nou!', level: (n: number) => `Echipa: nivelul ${n}!`,
    joined: (hero: string) => `${hero} vine în echipă!`, offer: 'Tabăra îți oferă un erou la alegere!', road: (n: number) => `Echipa a ajuns pe drum la nivelul ${n}!`,
    badge: (hero: string, n: number) => (n > 1 ? `${n} insigne pentru ${hero}` : `O insignă pentru ${hero}`),
    toChoice: (n: number) => (n === 1 ? 'Încă o stea și alegi un erou nou.' : `Încă ${roCount(n, 'stea', 'stele')} și alegi un erou nou.`),
    toFriend: (n: number, name: string) => (n === 1 ? `Încă o etapă și vine ${name}.` : `Încă ${roCount(n, 'etapă', 'etape')} și vine ${name}.`),
  },
  en: {
    fresh: 'New', choice: 'Choose a new hero!', level: (n: number) => `Team level ${n}!`,
    joined: (hero: string) => `${hero} joins the team!`, offer: 'The camp offers you a hero of your choice!', road: (n: number) => `The road has brought the team to level ${n}!`,
    badge: (hero: string, n: number) => (n > 1 ? `${n} badges for ${hero}` : `A badge for ${hero}`),
    toChoice: (n: number) => `${enCount(n, 'more star', 'more stars')} and you choose a new hero.`,
    toFriend: (n: number, name: string) => `${enCount(n, 'more stage', 'more stages')} and ${name} joins.`,
  },
} as const;

/** What the camp would do next, named from the save (engine/advice.ts): kind words, one thing at a time. (They load with this file: a start does not wait for them.) */
interface Advice {
  hero: string; star: (hero: string, to: number, badges: number, have: number) => string; talent: (points: number, have: number) => string;
  level: (to: number, coins: number, have: number) => string; gear: (role: string, coins: number, have: number) => string;
  replay: (stage: string, coins: number) => string; saving: (coins: number, have: number) => string;
  /** The roles as the gear's line names them: „pentru paznici”. */
  roles: Record<Role, string>;
}
export const ADVICE: Record<Locale, Advice> = {
  ro: {
    hero: 'Tabăra îți oferă un erou la alegere: ia-l în echipă.',
    star: (hero, to, badges, have) => `Ridică prietenia cu ${hero} la ${to} stele: ${roCount(badges, 'insignă', 'insigne')}, ai ${have}.`,
    talent: (points, have) => `Ia un talent din prăvălia taberei: ${roCount(points, 'punct de talent', 'puncte de talent')}, ai ${have}.`,
    level: (to, coins, have) => `Urcă echipa la nivelul ${to}: ${roCount(coins, 'bănuț', 'bănuți')}, ai ${have}.`,
    gear: (role, coins, have) => `Ia echipament mai bun pentru ${role}: ${roCount(coins, 'bănuț', 'bănuți')}, ai ${have}.`,
    replay: (stage, coins) => `Etapa „${stage}” îți dă cei mai mulți bănuți când o joci din nou: ${coins}.`,
    saving: (coins, have) => `Tabăra te ajută de la ${roCount(coins, 'bănuț', 'bănuți')}, ai ${have}.`,
    roles: { guard: 'paznici', cheer: 'veselitori', toss: 'aruncători', help: 'ajutoare', trick: 'șotioși' },
  },
  en: {
    hero: 'The camp offers you a hero to choose: take one into the team.',
    star: (hero, to, badges, have) => `Raise ${hero}’s friendship to ${to} stars: ${enCount(badges, 'badge', 'badges')}, you have ${have}.`,
    talent: (points, have) => `Take a talent in the camp’s shop: ${enCount(points, 'talent point', 'talent points')}, you have ${have}.`,
    level: (to, coins, have) => `Raise the team to level ${to}: ${enCount(coins, 'coin', 'coins')}, you have ${have}.`,
    gear: (role, coins, have) => `Get better gear for the ${role}: ${enCount(coins, 'coin', 'coins')}, you have ${have}.`,
    replay: (stage, coins) => `The stage “${stage}” gives the most coins when you play it again: ${coins}.`,
    saving: (coins, have) => `The camp can help from ${enCount(coins, 'coin', 'coins')}, you have ${have}.`,
    roles: { guard: 'guards', cheer: 'cheerers', toss: 'tossers', help: 'helpers', trick: 'tricksters' },
  },
};

/** What the camp would do next, in words (engine/advice.ts): one thing, with its price and what the child has. Empty when there is nothing to name. */
export function adviceText(save: Save, t: HeroesStrings, locale: Locale): string {
  const a = advise(save);
  const w = ADVICE[locale];
  switch (a.kind) {
    case 'hero': return w.hero;
    case 'seat': return t.place.room(a.n);
    case 'star': return w.star(HERO_NAMES[a.hero][locale], a.to, a.price, a.have);
    case 'talent': return w.talent(a.price, a.have);
    case 'level': return w.level(a.to, a.price, a.have);
    case 'gear': return w.gear(w.roles[a.role], a.price, a.have);
    case 'replay': return `${w.replay(LEVELS[a.stage - 1]!.title[locale], a.coins)}${a.wants ? ` ${w.saving(a.wants, a.have)}` : ''}`;
    default: return '';
  }
}

/** After a stage won: the friend who joined, the hero to choose or the level the road gave, or else the badges and who may join next. */
export function newsOf(after: Save, won: Rewards, locale: Locale): News | null {
  const w = WORDS[locale];
  const level = won.level ? w.road(won.level) : '';
  if (won.joined) {
    const call = w.joined(HERO_NAMES[won.joined][locale]);
    return { call, line: [call, level].filter(Boolean).join(' '), tile: { label: w.fresh, value: <HeroArt id={won.joined} size={36} className="-my-1" /> } };
  }
  if (won.choice) return { call: w.choice, line: [w.offer, level].filter(Boolean).join(' ') };
  if (level) return { call: w.level(won.level), line: level };
  const badge = won.badge ? `${w.badge(HERO_NAMES[won.badge][locale], won.badges)}. ` : '';
  // whoever is nearer: the friend at the end of the land, or the hero to choose (three stars a stage)
  const at = LEVELS.findIndex((l, i) => l.joins && !owns(after, l.joins) && !starsOf(after, i + 1));
  const joins = at < 0 ? undefined : LEVELS[at]!.joins;
  const stages = joins ? Math.max(1, at + 1 - clearedCount(after)) : Infinity;
  const choiceAt = nextChoiceAt(after);
  const stars = choiceAt ? choiceAt - totalStars(after) : Infinity;
  const line = stars > 0 && stars / 3 <= stages && stars < Infinity ? w.toChoice(stars) : joins ? w.toFriend(stages, HERO_NAMES[joins][locale]) : '';
  return badge || line ? { line: `${badge}${line}`.trim() } : null;
}
