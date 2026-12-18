import type { Locale } from '@poiana/shared';
import type { PathLabels } from '@poiana/ui';

/** The games page's words (D-128), beside the game's own (games/snake/strings.ts) and the gamification's. */
export interface GamesStrings {
  title: string;
  lead: string;
  stats: { streak: string; gems: string; hearts: string; xp: string };
  unit: (n: number) => string;
  level: (i: number, n: number) => string;
  boss: string;
  path: PathLabels;
  endless: { title: string; lead: string; best: (n: number) => string; play: string; practice: string };
  goal: { title: string; done: string; left: (n: number) => string; change: string };
  streak: { title: (n: number) => string; zero: string; atRisk: string; safe: string; freezes: (n: number, max: number) => string };
  hearts: { title: string; full: string; next: (min: number) => string; refill: (cost: number) => string; freeze: (cost: number) => string; shop: string };
  league: { title: (tier: string) => string; endsIn: (days: number, hours: number) => string; promote: string; demote: string; you: string; unranked: string; ack: string };
  quests: { title: string; claim: string; claimed: string; resets: (h: number) => string };
  achievements: { title: string; tier: (t: number, n: number) => string };
  noHearts: { title: string; lead: string; practice: string; refill: (cost: number) => string; wait: (min: number) => string; back: string };
  rewards: { xp: (n: number) => string; streak: (n: number) => string; goal: string; heart: string; quest: string; achievement: string; promoted: (tier: string) => string };
  days: Array<{ label: string; name: string }>;
  dayStates: Record<'played' | 'today' | 'today-played' | 'not-played' | 'future', string>;
}

const ro: GamesStrings = {
  title: 'Jocuri',
  lead: 'Urcă pe potecă, păstrează-ți seria de zile și urcă în ligă.',
  stats: { streak: 'zile la rând', gems: 'pietre prețioase', hearts: 'inimi', xp: 'puncte XP azi' },
  unit: (n) => `Unitatea ${n}`,
  level: (i, n) => `Nivelul ${i} din ${n}`,
  boss: 'Provocarea unității',
  path: {
    start: 'Start', open: 'Deschide', replay: 'Joacă din nou', locked: 'Blocat',
    lockedHint: 'Termină nivelurile de dinainte și se deschide și acesta.', chestDetail: 'O surpriză te așteaptă',
    states: { locked: 'blocat', available: 'deschis', current: 'urmează acum', completed: 'terminat', perfect: 'terminat cu trei stele' },
  },
  endless: {
    title: 'Fără sfârșit',
    lead: 'Șarpele clasic: crește cât poți, prinde puterile speciale și bate-ți recordul.',
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    play: 'Joacă',
    practice: 'Un joc bun îți aduce o inimă înapoi.',
  },
  goal: { title: 'Ținta zilei', done: 'Ținta de azi e atinsă!', left: (n) => `Încă ${n} XP până la țintă`, change: 'Schimbă ținta' },
  streak: {
    title: (n) => (n === 1 ? 'O zi la rând' : `${n} zile la rând`),
    zero: 'Joacă azi și aprinzi flacăra.',
    atRisk: 'Joacă azi ca să nu pierzi seria!',
    safe: 'Ai jucat azi. Ne vedem mâine!',
    freezes: (n, max) => `Înghețări de serie: ${n} din ${max}`,
  },
  hearts: {
    title: 'Inimi',
    full: 'Ai toate inimile.',
    next: (m) => `Următoarea inimă în ${m} min`,
    refill: (c) => `Umple inimile · ${c}`,
    freeze: (c) => `Înghețare de serie · ${c}`,
    shop: 'Magazin',
  },
  league: {
    title: (tier) => `Liga ${tier}`,
    endsIn: (d, h) => (d > 0 ? `Se termină în ${d} z ${h} h` : `Se termină în ${h} h`),
    promote: 'Urcă în liga următoare',
    demote: 'Coboară în liga dinainte',
    you: 'Tu',
    unranked: 'Câștigă XP săptămâna asta ca să intri în clasament.',
    ack: 'Am înțeles',
  },
  quests: { title: 'Misiunile zilei', claim: 'Ia cufărul', claimed: 'Primit', resets: (h) => `Misiuni noi în ${h} h` },
  achievements: { title: 'Realizări', tier: (t, n) => `Treapta ${t} din ${n}` },
  noHearts: {
    title: 'Ai rămas fără inimi',
    lead: 'Fiecare nivel pierdut costă o inimă. Câștigă una jucând fără sfârșit, umple-le cu pietre sau așteaptă puțin.',
    practice: 'Joacă fără sfârșit',
    refill: (c) => `Umple inimile · ${c}`,
    wait: (m) => `O inimă nouă în ${m} min`,
    back: 'Înapoi la potecă',
  },
  rewards: {
    xp: (n) => `+${n} XP`,
    streak: (n) => `${n} zile la rând!`,
    goal: 'Ținta zilei atinsă',
    heart: '+1 inimă',
    quest: 'Misiune gata',
    achievement: 'Realizare nouă',
    promoted: (t) => `Ai urcat în liga ${t}!`,
  },
  days: [
    { label: 'L', name: 'luni' }, { label: 'Ma', name: 'marți' }, { label: 'Mi', name: 'miercuri' }, { label: 'J', name: 'joi' },
    { label: 'V', name: 'vineri' }, { label: 'S', name: 'sâmbătă' }, { label: 'D', name: 'duminică' },
  ],
  dayStates: { played: 'ai jucat', today: 'azi, încă nu ai jucat', 'today-played': 'azi, ai jucat', 'not-played': 'pauză', future: 'urmează' },
};

const en: GamesStrings = {
  title: 'Games',
  lead: 'Climb the path, keep your streak alive and rise through the league.',
  stats: { streak: 'day streak', gems: 'gems', hearts: 'hearts', xp: 'XP today' },
  unit: (n) => `Unit ${n}`,
  level: (i, n) => `Level ${i} of ${n}`,
  boss: 'The unit’s challenge',
  path: {
    start: 'Start', open: 'Open', replay: 'Play again', locked: 'Locked',
    lockedHint: 'Finish the levels before it and this one opens too.', chestDetail: 'A surprise is waiting',
    states: { locked: 'locked', available: 'open', current: 'up next', completed: 'done', perfect: 'done with three stars' },
  },
  endless: {
    title: 'Endless',
    lead: 'Classic snake: grow as long as you can, grab the power-ups and beat your best.',
    best: (n) => `Best: ${n.toLocaleString('en-GB')}`,
    play: 'Play',
    practice: 'A good run wins a heart back.',
  },
  goal: { title: 'Daily goal', done: 'Today’s goal reached!', left: (n) => `${n} XP to go`, change: 'Change goal' },
  streak: {
    title: (n) => (n === 1 ? '1 day streak' : `${n} day streak`),
    zero: 'Play today to light the flame.',
    atRisk: 'Play today to keep your streak!',
    safe: 'You played today. See you tomorrow!',
    freezes: (n, max) => `Streak freezes: ${n} of ${max}`,
  },
  hearts: {
    title: 'Hearts',
    full: 'Your hearts are full.',
    next: (m) => `Next heart in ${m} min`,
    refill: (c) => `Refill hearts · ${c}`,
    freeze: (c) => `Streak freeze · ${c}`,
    shop: 'Shop',
  },
  league: {
    title: (tier) => `${tier} League`,
    endsIn: (d, h) => (d > 0 ? `Ends in ${d}d ${h}h` : `Ends in ${h}h`),
    promote: 'Promotion zone',
    demote: 'Demotion zone',
    you: 'You',
    unranked: 'Earn XP this week to join the table.',
    ack: 'Got it',
  },
  quests: { title: 'Daily quests', claim: 'Open the chest', claimed: 'Claimed', resets: (h) => `New quests in ${h}h` },
  achievements: { title: 'Achievements', tier: (t, n) => `Level ${t} of ${n}` },
  noHearts: {
    title: 'You’re out of hearts',
    lead: 'Each lost level costs a heart. Win one back in Endless, refill them with gems or wait a little.',
    practice: 'Play Endless',
    refill: (c) => `Refill hearts · ${c}`,
    wait: (m) => `A new heart in ${m} min`,
    back: 'Back to the path',
  },
  rewards: {
    xp: (n) => `+${n} XP`,
    streak: (n) => `${n} day streak!`,
    goal: 'Daily goal reached',
    heart: '+1 heart',
    quest: 'Quest complete',
    achievement: 'New achievement',
    promoted: (t) => `You moved up to the ${t} League!`,
  },
  days: [
    { label: 'M', name: 'Monday' }, { label: 'T', name: 'Tuesday' }, { label: 'W', name: 'Wednesday' }, { label: 'T', name: 'Thursday' },
    { label: 'F', name: 'Friday' }, { label: 'S', name: 'Saturday' }, { label: 'S', name: 'Sunday' },
  ],
  dayStates: { played: 'played', today: 'today, not played yet', 'today-played': 'today, played', 'not-played': 'a break', future: 'still to come' },
};

export const GAMES_STRINGS: Record<Locale, GamesStrings> = { ro, en };
