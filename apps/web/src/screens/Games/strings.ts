import type { Locale } from '@poiana/shared';
import type { AchievementLabels, PathLabels } from '@poiana/ui';
import { enCount, roCount } from '@/games/kit/strings';
import type { GameSort } from './progress';

/** The games pages' words (D-128), beside each game's own (the registry and its strings) and the gamification's. */
export interface GamesStrings {
  title: string;
  lead: string;
  /** The hub (`/jocuri`): every game as a card. */
  hub: {
    lead: string; gamesLabel: string; start: string; continue: string;
    levels: (done: number, total: number) => string; levelCount: (n: number) => string; stars: (n: number, max: number) => string; best: (n: number) => string;
    soonTitle: string; soonLead: string;
    /** A card's bookmark key, read with its pressed state (D-168). */
    favourite: (title: string) => string;
  };
  /** The hub's filters (D-168): the ages, the progress, the domain and the way to play in the drawer, the favourites beside it. */
  filters: {
    age: string; ages: Record<'3-6' | '7-10', string>;
    domain: string;
    domains: Record<'logic' | 'math' | 'reading' | 'nature', string>; none: string; noneLead: string; clear: string;
    title: string; close: string; clearAll: string; show: (n: number) => string;
    status: string; statuses: Record<'new' | 'progress' | 'done', string>; mode: string; modes: Record<'levels' | 'endless', string>;
    /** The favourites key beside „Filtre”: its word, and its whole name (read out, with its pressed state). */
    favourites: string; favouritesOnly: string;
    /** No favourite yet, with the favourites key on. */
    noFavourites: string; noFavouritesLead: string; showAll: string;
    /** How many games are shown: all of them, or some of all. */
    count: (shown: number, total: number) => string;
  };
  /** The hub's orders (D-168): the menu's key, its heading, and each order's name, short name and a line about it. */
  sort: { label: string; menu: string; names: Record<GameSort, string>; short: Record<GameSort, string>; about: Record<GameSort, string> };
  /** A game's own page: the way back and its progress. */
  game: { back: string; lead: string; /** For a game made of levels only (D-193). */ leadLevels: string; progress: string; levels: string; stars: string; best: string; guide: string; guideLevels: string; top: string };
  /** The dialog a claimed chest opens. */
  chest: { title: string; got: (gems: number) => string; gems: string; continue: string; close: string };
  /** What a key greyed for want of gems says. */
  short: (gems: number) => string;
  /** The counters, read out. */
  stats: Record<'streak' | 'gems' | 'hearts' | 'xp', (n: number) => string>;
  unit: (n: number) => string;
  level: (i: number, n: number) => string;
  boss: string;
  path: PathLabels;
  endless: { title: string; best: (n: number) => string; play: string; practice: string };
  goal: { title: string; done: string; left: (n: number) => string; change: string; earn: (n: number) => string };
  streak: { title: (n: number) => string; zero: string; atRisk: string; safe: string; freezes: string; freezesCount: (n: number, max: number) => string };
  hearts: { title: string; /** The refill's name on its line (the wait or „full” goes under it). */ refillTitle: string; full: string; next: (left: string) => string; refill: (cost: number) => string; freeze: (cost: number) => string; shop: string };
  league: { title: (tier: string) => string; endsIn: (left: string) => string; promote: string; demote: string; you: string; unranked: string; ack: string };
  quests: { title: string; claim: string; claimed: string; resets: (left: string) => string };
  /** The counters' popovers (hover, tap or Enter on a counter). */
  pop: { gemsTitle: string; gemsHave: (n: number) => string; gemsEarn: string; heartsTitle: string; heartsHave: (n: number, max: number) => string; heartsAbout: string; xpTitle: string; xpToday: (n: number) => string };
  /** The games' sections, one page each (a side list on a laptop, a bar at the bottom on a phone). */
  nav: { label: string; games: string; league: string; quests: string };
  /** The league's own page and its short card on the other pages. */
  leaguePage: {
    lead: string; tiers: string; see: string;
    promoteZone: string; demoteZone: string; middle: string;
    /** „Ești pe locul” before the place, which is drawn in its zone's colour. */
    placeIs: string;
    /** How many move up, under the league's name. */
    moveUp: (n: number) => string;
  };
  /** The quests' own page: today's quests and the achievements. */
  questsPage: { title: string; lead: string; seeAll: string };
  achievements: { title: string; tier: (t: number, n: number) => string; labels: AchievementLabels };
  noHearts: { title: string; lead: string; leadLevels: string; practice: string; refill: (cost: number) => string; short: (gems: number) => string; wait: (left: string) => string; back: string };
  rewards: { xp: (n: number) => string; streak: (n: number) => string; goal: string; heart: string; quest: string; achievement: string; promoted: (tier: string) => string };
  days: Array<{ label: string; name: string }>;
  dayStates: Record<'played' | 'today' | 'today-played' | 'not-played' | 'future', string>;
}

const ro: GamesStrings = {
  title: 'Jocuri',
  lead: 'Urcă pe potecă, păstrează-ți seria de zile și urcă în ligă.',
  hub: {
    lead: 'Alege un joc. Fiecare nivel îți aduce XP, iar XP-ul te urcă în ligă.',
    gamesLabel: 'Toate jocurile',
    start: 'Începe',
    continue: 'Continuă',
    levels: (d, t) => `${d} din ${roCount(t, 'nivel', 'niveluri')}`,
    levelCount: (n) => roCount(n, 'nivel', 'niveluri'),
    stars: (n, m) => `${n} din ${roCount(m, 'stea', 'stele')}`,
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    soonTitle: 'Mai multe, în curând',
    soonLead: 'Pregătim și alte jocuri. Le vei găsi aici, cu potecile și recordurile lor.',
    favourite: (t) => `Favorit: ${t}`,
  },
  filters: {
    age: 'Vârstă', ages: { '3-6': '3–6 ani', '7-10': '7–10 ani' },
    domain: 'Domeniu',
    domains: { logic: 'Logică', math: 'Matematică', reading: 'Citit și scris', nature: 'Natură' },
    none: 'Încă nu avem un joc aici', noneLead: 'Pregătim jocuri și pentru asta. Până atunci, încearcă alte filtre.', clear: 'Șterge filtrele',
    title: 'Filtre', close: 'Închide', clearAll: 'Șterge tot', show: (n) => `Arată ${roCount(n, 'joc', 'jocuri')}`,
    status: 'Progres', statuses: { new: 'Neîncepute', progress: 'În curs', done: 'Terminate' }, mode: 'Mod de joc', modes: { levels: 'Cu niveluri', endless: 'Fără sfârșit' },
    favourites: 'Favorite', favouritesOnly: 'Doar jocurile favorite',
    noFavourites: 'Încă nu ai jocuri favorite', noFavouritesLead: 'Apasă semnul de carte de pe un joc și îl găsești aici.', showAll: 'Arată toate jocurile',
    count: (n, total) => (n === total ? roCount(n, 'joc', 'jocuri') : `${n} din ${roCount(total, 'joc', 'jocuri')}`),
  },
  sort: {
    label: 'Ordine', menu: 'Ordinea jocurilor',
    names: { progress: 'După progres', az: 'Alfabetic', newest: 'Cele mai noi' },
    short: { progress: 'Progres', az: 'A–Z', newest: 'Cele noi' },
    about: {
      progress: 'Jocurile începute sus, apoi cele noi',
      az: 'După nume, de la A la Z',
      newest: 'Jocurile venite de curând',
    },
  },
  game: { back: 'Toate jocurile', lead: 'Urcă pe potecă nivel cu nivel sau joacă fără sfârșit și bate-ți recordul.', leadLevels: 'Urcă pe potecă nivel cu nivel și adună toate stelele.', progress: 'Progresul tău', levels: 'Niveluri', stars: 'Stele', best: 'Record', guide: 'Ghid', guideLevels: 'Nivelurile unității', top: 'Înapoi sus' },
  chest: { title: 'Cufărul s-a deschis!', got: (n) => `Ai primit ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`, gems: 'pietre prețioase', continue: 'Continuă', close: 'Închide' },
  short: (n) => `Îți mai trebuie ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}`,
  stats: { streak: (n) => (n === 1 ? 'O zi la rând' : `${roCount(n, 'zi', 'zile')} la rând`), gems: (n) => roCount(n, 'piatră prețioasă', 'pietre prețioase'), hearts: (n) => roCount(n, 'inimă', 'inimi'), xp: (n) => `${roCount(n, 'punct', 'puncte')} XP azi` },
  unit: (n) => `Unitatea ${n}`,
  level: (i, n) => `Nivelul ${i} din ${n}`,
  boss: 'Provocarea unității',
  path: {
    start: 'Start', open: 'Deschide', replay: 'Joacă din nou', locked: 'Blocat',
    lockedHint: 'Termină nivelurile de dinainte și se deschide și acesta.', chestDetail: 'O surpriză te așteaptă', aim: 'Țintește 3 stele', stars: (n) => `${n} din 3 stele`,
    states: { locked: 'blocat', available: 'deschis', current: 'urmează acum', completed: 'terminat', perfect: 'terminat cu trei stele' },
  },
  endless: {
    title: 'Fără sfârșit',
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    play: 'Joacă',
    practice: 'Un joc bun îți aduce o inimă înapoi.',
  },
  goal: { title: 'Ținta zilei', done: 'Ținta de azi e atinsă!', left: (n) => `Încă ${n} XP până la țintă`, change: 'Schimbă ținta', earn: (n) => `Câștigă ${n} XP` },
  streak: {
    title: (n) => (n === 1 ? 'O zi la rând' : `${roCount(n, 'zi', 'zile')} la rând`),
    zero: 'Joacă azi și aprinzi flacăra.',
    atRisk: 'Joacă azi ca să nu pierzi seria!',
    safe: 'Ai jucat azi. Ne vedem mâine!',
    freezes: 'Înghețări de serie', freezesCount: (n, max) => `${n} din ${max}`,
  },
  hearts: {
    title: 'Inimi',
    refillTitle: 'Umple inimile',
    full: 'Toate sunt pline',
    next: (left) => `Următoarea: ${left}`,
    refill: (c) => `Umple inimile · ${c}`,
    freeze: (c) => `Înghețare de serie · ${c}`,
    shop: 'Magazin',
  },
  league: {
    title: (tier) => `Liga ${tier}`,
    endsIn: (left) => `Se termină în ${left}`,
    promote: 'Urcă în liga următoare',
    demote: 'Coboară în liga dinainte',
    you: 'Tu',
    unranked: 'Câștigă XP săptămâna asta ca să intri în clasament.',
    ack: 'Am înțeles',
  },
  quests: { title: 'Misiunile zilei', claim: 'Ia cufărul', claimed: 'Primit', resets: (left) => `Misiuni noi în ${left}` },
  achievements: { title: 'Realizări', tier: (t, n) => `Treapta ${t} din ${n}`, labels: { locked: 'Blocat', tiers: { bronze: 'Bronz', silver: 'Argint', gold: 'Aur', legendary: 'Legendar' } } },
  pop: {
    gemsTitle: 'Pietre prețioase',
    gemsHave: (n) => `Ai ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`,
    gemsEarn: 'Le câștigi din cuferele misiunilor și din clasament.',
    heartsTitle: 'Inimi',
    heartsHave: (n, max) => `${n} din ${max} inimi`,
    heartsAbout: 'Un nivel pierdut costă o inimă. Un joc bun fără sfârșit îți aduce una înapoi.',
    xpTitle: 'Puncte XP',
    xpToday: (n) => `${n} XP azi`,
  },
  nav: { label: 'Jocuri, clasament și misiuni', games: 'Jocuri', league: 'Clasament', quests: 'Misiuni' },
  leaguePage: {
    lead: 'Fiecare nivel îți aduce XP. Cu XP urci în clasament.',
    tiers: 'Ligile',
    see: 'Vezi liga',
    promoteZone: 'Ești în zona în care urci de ligă!',
    demoteZone: 'Mai joacă un nivel ca să ieși din zona de coborâre.',
    middle: 'Mai câștigă XP ca să urci în clasament.',
    placeIs: 'Ești pe locul',
    moveUp: (n) => `Primii ${n} urcă în liga următoare`,
  },
  questsPage: { title: 'Misiuni', lead: 'Termină misiunile și deschide cuferele. În fiecare zi vin altele noi.', seeAll: 'Vezi toate' },
  noHearts: {
    title: 'Ai rămas fără inimi',
    lead: 'Fiecare nivel pierdut costă o inimă. Câștigă una jucând fără sfârșit, umple-le cu pietre sau așteaptă puțin.',
    leadLevels: 'Fiecare nivel pierdut costă o inimă. Umple-le cu pietre sau așteaptă puțin.',
    practice: 'Joacă fără sfârșit',
    refill: (c) => `Umple inimile · ${c}`,
    short: (n) => `Ca să umpli inimile, îți mai trebuie ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`,
    wait: (left) => `O inimă nouă în ${left}`,
    back: 'Înapoi la potecă',
  },
  rewards: {
    xp: (n) => `+${n} XP`,
    streak: (n) => (n === 1 ? 'O zi la rând!' : `${roCount(n, 'zi', 'zile')} la rând!`),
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
  hub: {
    lead: 'Pick a game. Every level earns XP, and XP moves you up the league.',
    gamesLabel: 'All games',
    start: 'Start',
    continue: 'Continue',
    levels: (d, t) => `${d} of ${t} levels`,
    levelCount: (n) => `${n} ${n === 1 ? 'level' : 'levels'}`,
    stars: (n, m) => `${n} of ${m} stars`,
    best: (n) => `Best: ${n.toLocaleString('en-GB')}`,
    soonTitle: 'More on the way',
    soonLead: 'More games are on the way. You’ll find them here, with their paths and records.',
    favourite: (t) => `Favourite: ${t}`,
  },
  filters: {
    age: 'Age', ages: { '3-6': 'Ages 3–6', '7-10': 'Ages 7–10' },
    domain: 'Subject',
    domains: { logic: 'Logic', math: 'Maths', reading: 'Reading & writing', nature: 'Nature' },
    none: 'No game here yet', noneLead: 'Games for this are on the way. Meanwhile, try other filters.', clear: 'Clear filters',
    title: 'Filters', close: 'Close', clearAll: 'Clear all', show: (n) => `Show ${n} ${n === 1 ? 'game' : 'games'}`,
    status: 'Progress', statuses: { new: 'Not started', progress: 'In progress', done: 'Finished' }, mode: 'Way to play', modes: { levels: 'With levels', endless: 'Endless' },
    favourites: 'Favourites', favouritesOnly: 'Only favourites',
    noFavourites: 'No favourite games yet', noFavouritesLead: 'Tap the bookmark on a game and you’ll find it here.', showAll: 'Show all games',
    count: (n, total) => (n === total ? `${n} ${n === 1 ? 'game' : 'games'}` : `${n} of ${total} games`),
  },
  sort: {
    label: 'Order', menu: 'Order the games',
    names: { progress: 'By progress', az: 'A to Z', newest: 'Newest' },
    short: { progress: 'Progress', az: 'A–Z', newest: 'Newest' },
    about: {
      progress: 'Games you’ve started on top, then new ones',
      az: 'By name, from A to Z',
      newest: 'The games added most recently',
    },
  },
  game: { back: 'All games', lead: 'Climb the path level by level, or play Endless and beat your best.', leadLevels: 'Climb the path level by level and gather every star.', progress: 'Your progress', levels: 'Levels', stars: 'Stars', best: 'Best', guide: 'Guide', guideLevels: "The unit's levels", top: 'Back to top' },
  chest: { title: 'The chest is open!', got: (n) => `You got ${n} ${n === 1 ? 'gem' : 'gems'}.`, gems: 'gems', continue: 'Continue', close: 'Close' },
  short: (n) => `You need ${enCount(n, 'more gem', 'more gems')}`,
  stats: { streak: (n) => `${n} day streak`, gems: (n) => enCount(n, 'gem', 'gems'), hearts: (n) => enCount(n, 'heart', 'hearts'), xp: (n) => `${n} XP today` },
  unit: (n) => `Unit ${n}`,
  level: (i, n) => `Level ${i} of ${n}`,
  boss: 'The unit’s challenge',
  path: {
    start: 'Start', open: 'Open', replay: 'Play again', locked: 'Locked',
    lockedHint: 'Finish the levels before it and this one opens too.', chestDetail: 'A surprise is waiting', aim: 'Go for 3 stars', stars: (n) => `${n} of 3 stars`,
    states: { locked: 'locked', available: 'open', current: 'up next', completed: 'done', perfect: 'done with three stars' },
  },
  endless: {
    title: 'Endless',
    best: (n) => `Best: ${n.toLocaleString('en-GB')}`,
    play: 'Play',
    practice: 'A good run wins a heart back.',
  },
  goal: { title: 'Daily goal', done: 'Today’s goal reached!', left: (n) => `${n} XP to go`, change: 'Change goal', earn: (n) => `Earn ${n} XP` },
  streak: {
    title: (n) => (n === 1 ? '1 day streak' : `${n} day streak`),
    zero: 'Play today to light the flame.',
    atRisk: 'Play today to keep your streak!',
    safe: 'You played today. See you tomorrow!',
    freezes: 'Streak freezes', freezesCount: (n, max) => `${n} of ${max}`,
  },
  hearts: {
    title: 'Hearts',
    refillTitle: 'Refill hearts',
    full: 'All full',
    next: (left) => `Next in ${left}`,
    refill: (c) => `Refill hearts · ${c}`,
    freeze: (c) => `Streak freeze · ${c}`,
    shop: 'Shop',
  },
  league: {
    title: (tier) => `${tier} League`,
    endsIn: (left) => `Ends in ${left}`,
    promote: 'Promotion zone',
    demote: 'Demotion zone',
    you: 'You',
    unranked: 'Earn XP this week to join the table.',
    ack: 'Got it',
  },
  quests: { title: 'Daily quests', claim: 'Open the chest', claimed: 'Claimed', resets: (left) => `New quests in ${left}` },
  achievements: { title: 'Achievements', tier: (t, n) => `Level ${t} of ${n}`, labels: { locked: 'Locked', tiers: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', legendary: 'Legendary' } } },
  pop: {
    gemsTitle: 'Gems',
    gemsHave: (n) => `You have ${n} ${n === 1 ? 'gem' : 'gems'}.`,
    gemsEarn: 'You earn them from quest chests and the leaderboard.',
    heartsTitle: 'Hearts',
    heartsHave: (n, max) => `${n} of ${max} hearts`,
    heartsAbout: 'A lost level costs a heart. A good Endless run brings one back.',
    xpTitle: 'XP',
    xpToday: (n) => `${n} XP today`,
  },
  nav: { label: 'Games, leaderboard and quests', games: 'Games', league: 'Leaderboard', quests: 'Quests' },
  leaguePage: {
    lead: 'Every level brings XP. XP lifts you up the table.',
    tiers: 'The leagues',
    see: 'See league',
    promoteZone: "You're in the zone that moves up a league!",
    demoteZone: 'Play one more level to leave the zone that moves down.',
    middle: 'Earn more XP to climb the table.',
    placeIs: "You're ranked",
    moveUp: (n) => `The top ${n} move up to the next league`,
  },
  questsPage: { title: 'Quests', lead: 'Finish quests and open the chests. New ones come every day.', seeAll: 'See all' },
  noHearts: {
    title: 'You’re out of hearts',
    lead: 'Each lost level costs a heart. Win one back in Endless, refill them with gems or wait a little.',
    leadLevels: 'Each lost level costs a heart. Refill them with gems or wait a little.',
    practice: 'Play Endless',
    refill: (c) => `Refill hearts · ${c}`,
    short: (n) => `To refill your hearts you need ${enCount(n, 'more gem', 'more gems')}.`,
    wait: (left) => `A new heart in ${left}`,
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
