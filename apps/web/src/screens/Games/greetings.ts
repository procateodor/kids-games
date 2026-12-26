import { CHARACTER_IDS, type CharacterId, type Pose } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { dayCount, skyAt, type ThingId } from './growth';

/**
 * What a friend says as a child comes to the games on an ordinary day: three each, one after another by the calendar.
 * The friend is the one of the game played last, so on most days it is neither the same face nor the same words. They
 * are glad of the child; none has waited, missed them or counts their days.
 */
const LINES: Record<CharacterId, Record<Locale, readonly [string, string, string]>> = {
  tup: { ro: ['Hop și noi la joacă!', 'Ce zi bună pentru joacă!', 'Un salt și pornim!'], en: ['Hop, let’s play!', 'What a good day to play!', 'One hop and off we go!'] },
  martinel: { ro: ['Bună! Ce jucăm azi?', 'Pas de urs și hai la joacă!', 'Mă bucur că ne jucăm!'], en: ['Hello! What shall we play?', 'Big bear steps, off to play!', 'I’m glad we’re playing!'] },
  ilinca: { ro: ['Ce frumos e azi în poiană!', 'Pășim încet și ajungem sus!', 'Bună! Ți-am găsit o frunză!'], en: ['How lovely the meadow is today!', 'Little steps take us far!', 'Hello! I found you a leaf!'] },
  oac: { ro: ['Oac, oac! La joacă!', 'Oac! Sărim mai departe?', 'Azi sărim cel mai sus!'], en: ['Ribbit! Time to play!', 'Ribbit! Shall we hop on?', 'Today we jump the highest!'] },
  mimi: { ro: ['Bună! Azi ne iese tot!', 'O îmbrățișare și începem!', 'Hai să ne distrăm!'], en: ['Hello! Today is our day!', 'A hug, and off we go!', 'Let’s have some fun!'] },
  nori: { ro: ['Plutim spre joacă?', 'De aici de sus se vede tot!', 'Puf! Hai la joacă!'], en: ['Shall we float off and play?', 'I can see it all from up here!', 'Puff! Let’s play!'] },
  sori: { ro: ['Bună! Azi strălucim!', 'Îți trimit o rază! Pornim?', 'Ce lumină bună de joacă!'], en: ['Hello! Today we shine!', 'Here’s a ray for you! Ready?', 'What good light to play in!'] },
};

export const greeting = (who: CharacterId, now: number, locale: Locale): string => LINES[who][locale][dayCount(now) % 3]!;

export interface Guest { who: CharacterId; pose: Pose; side: 'left' | 'right'; /** The sun and the cloud stay up in the sky. */ up: boolean }
/** The things that stand low at the meadow's two edges (Meadow.tsx, PLACE), where a guest would stand. */
const AT_LEFT: readonly ThingId[] = ['hive', 'mushroom', 'birdhouse', 'apples', 'squirrel', 'hedgehog', 'puppy', 'fox', 'lamb', 'snail', 'rooster'];
const AT_RIGHT: readonly ThingId[] = ['pond', 'bridge', 'swing', 'treehouse', 'ducklings', 'owl', 'turtle', 'fish', 'pony'];
const DOING: readonly Pose[] = ['wave', 'cheer', 'think', 'point', 'idle'];

/** Who else is in the meadow today, beside the friend who speaks: another one each day, somewhere else, asleep once it is night; never over `next`, what comes to the meadow next, with its number. */
export function guestOf(host: CharacterId, now: number, next?: ThingId): Guest {
  const day = dayCount(now);
  const night = skyAt(now).phase === 'night';
  // (no sun by night)
  const others = CHARACTER_IDS.filter((c) => c !== host && !(night && c === 'sori'));
  const who = others[day % others.length]!;
  return { who, pose: night ? 'sleep' : DOING[day % DOING.length]!, side: next && AT_LEFT.includes(next) ? 'right' : (next && AT_RIGHT.includes(next)) || day % 2 ? 'left' : 'right', up: who === 'sori' || who === 'nori' };
}
