import type { Locale } from '@poiana/shared';
import type { PathLabels } from '@poiana/ui';
import { roCount } from '@/games/snake/strings';

/** The games page's words (D-128), beside the game's own (games/snake/strings.ts) and the gamification's. */
export interface GamesStrings {
  title: string;
  lead: string;
  /** The hub (`/jocuri`): every game as a card. */
  hub: {
    lead: string; gamesLabel: string; start: string; continue: string;
    levels: (done: number, total: number) => string; stars: (n: number, max: number) => string; best: (n: number) => string;
    soonTitle: string; soonLead: string; snakeTag: string;
  };
  /** The hub's filters: the age and the domain. */
  filters: {
    age: string; allAges: string; ages: Record<'3-6' | '7-10', string>; domain: string;
    domains: Record<'logic' | 'math' | 'reading' | 'nature', string>; none: string; noneLead: string; clear: string;
    title: string; close: string; clearAll: string; show: (n: number) => string;
    status: string; statuses: Record<'new' | 'progress' | 'done', string>; mode: string; modes: Record<'levels' | 'endless', string>;
    anyDomain: string; anyStatus: string; anyMode: string;
  };
  /** A game's own page: the way back and its progress. */
  game: { back: string; lead: string; progress: string; levels: string; stars: string; best: string; guide: string; guideLevels: string; top: string };
  /** The dialog a claimed chest opens. */
  chest: { title: string; got: (gems: number) => string; gems: string; continue: string; close: string };
  stats: { streak: string; gems: string; hearts: string; xp: string };
  unit: (n: number) => string;
  level: (i: number, n: number) => string;
  boss: string;
  path: PathLabels;
  endless: { title: string; lead: string; best: (n: number) => string; play: string; practice: string };
  goal: { title: string; done: string; left: (n: number) => string; change: string; earn: (n: number) => string };
  streak: { title: (n: number) => string; zero: string; atRisk: string; safe: string; freezes: string; freezesCount: (n: number, max: number) => string };
  hearts: { title: string; full: string; next: (min: number) => string; refill: (cost: number) => string; freeze: (cost: number) => string; shop: string };
  league: { title: (tier: string) => string; endsIn: (days: number, hours: number) => string; promote: string; demote: string; you: string; unranked: string; ack: string };
  quests: { title: string; claim: string; claimed: string; resets: (h: number) => string };
  /** The counters' popovers (hover, tap or Enter on a counter). */
  pop: { gemsTitle: string; gemsHave: (n: number) => string; gemsEarn: string; heartsTitle: string; heartsHave: (n: number, max: number) => string; heartsAbout: string; xpTitle: string; xpToday: (n: number) => string };
  /** The games' sections, one page each (a side list on a laptop, a bar at the bottom on a phone). */
  nav: { label: string; games: string; league: string; quests: string };
  /** The league's own page and its short card on the other pages. */
  leaguePage: {
    lead: string; tiers: string; whatTitle: string; what: (promote: number, demote: number, later: number) => string; see: string;
    promoteZone: string; demoteZone: string; middle: string;
    /** „Ești pe locul” before the place, which is drawn in its zone's colour. */
    placeIs: string;
    /** How many move up, under the league's name. */
    moveUp: (n: number) => string;
  };
  /** The quests' own page: today's quests and the achievements. */
  questsPage: { title: string; lead: string; seeAll: string };
  achievements: { title: string; tier: (t: number, n: number) => string };
  noHearts: { title: string; lead: string; practice: string; refill: (cost: number) => string; wait: (min: number) => string; back: string };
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
    stars: (n, m) => `${n} din ${m} stele`,
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    soonTitle: 'Mai multe, în curând',
    snakeTag: '24 de niveluri · Fără sfârșit',
    soonLead: 'Pregătim și alte jocuri. Le vei găsi aici, cu potecile și recordurile lor.',
  },
  filters: {
    age: 'Vârstă', allAges: 'Toate vârstele', ages: { '3-6': '3–6 ani', '7-10': '7–10 ani' }, domain: 'Domeniu',
    domains: { logic: 'Logică', math: 'Matematică', reading: 'Citit și scris', nature: 'Natură' },
    none: 'Încă nu avem un joc aici', noneLead: 'Pregătim jocuri și pentru asta. Până atunci, încearcă alte filtre.', clear: 'Șterge filtrele',
    title: 'Filtre', close: 'Închide', clearAll: 'Șterge tot', show: (n) => `Arată ${roCount(n, 'joc', 'jocuri')}`,
    status: 'Progres', statuses: { new: 'Neîncepute', progress: 'În curs', done: 'Terminate' }, mode: 'Mod de joc', modes: { levels: 'Cu niveluri', endless: 'Fără sfârșit' },
    anyDomain: 'Toate domeniile', anyStatus: 'Oricare', anyMode: 'Oricare',
  },
  game: { back: 'Toate jocurile', lead: 'Urcă pe potecă nivel cu nivel sau joacă fără sfârșit și bate-ți recordul.', progress: 'Progresul tău', levels: 'Niveluri', stars: 'Stele', best: 'Record', guide: 'Ghid', guideLevels: 'Nivelurile unității', top: 'Înapoi sus' },
  chest: { title: 'Cufărul s-a deschis!', got: (n) => `Ai primit ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`, gems: 'pietre prețioase', continue: 'Continuă', close: 'Închide' },
  stats: { streak: 'zile la rând', gems: 'pietre prețioase', hearts: 'inimi', xp: 'puncte XP azi' },
  unit: (n) => `Unitatea ${n}`,
  level: (i, n) => `Nivelul ${i} din ${n}`,
  boss: 'Provocarea unității',
  path: {
    start: 'Start', open: 'Deschide', replay: 'Joacă din nou', locked: 'Blocat',
    lockedHint: 'Termină nivelurile de dinainte și se deschide și acesta.', chestDetail: 'O surpriză te așteaptă', aim: 'Țintește 3 stele',
    states: { locked: 'blocat', available: 'deschis', current: 'urmează acum', completed: 'terminat', perfect: 'terminat cu trei stele' },
  },
  endless: {
    title: 'Fără sfârșit',
    lead: 'Șarpele clasic: crește cât poți, prinde puterile speciale și bate-ți recordul.',
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    play: 'Joacă',
    practice: 'Un joc bun îți aduce o inimă înapoi.',
  },
  goal: { title: 'Ținta zilei', done: 'Ținta de azi e atinsă!', left: (n) => `Încă ${n} XP până la țintă`, change: 'Schimbă ținta', earn: (n) => `Câștigă ${n} XP` },
  streak: {
    title: (n) => (n === 1 ? 'O zi la rând' : `${n} zile la rând`),
    zero: 'Joacă azi și aprinzi flacăra.',
    atRisk: 'Joacă azi ca să nu pierzi seria!',
    safe: 'Ai jucat azi. Ne vedem mâine!',
    freezes: 'Înghețări de serie', freezesCount: (n, max) => `${n} din ${max}`,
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
  pop: {
    gemsTitle: 'Pietre prețioase',
    gemsHave: (n) => `Ai ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`,
    gemsEarn: 'Le câștigi din cuferele misiunilor și din clasament.',
    heartsTitle: 'Inimi',
    heartsHave: (n, max) => `${n} din ${max} inimi`,
    heartsAbout: 'O inimă te apără când te lovești. Un joc bun îți aduce una înapoi.',
    xpTitle: 'Puncte XP',
    xpToday: (n) => `${n} XP azi`,
  },
  nav: { label: 'Jocuri, clasament și misiuni', games: 'Jocuri', league: 'Clasament', quests: 'Misiuni' },
  leaguePage: {
    lead: 'Fiecare nivel îți aduce XP. Cu XP urci în clasament.',
    tiers: 'Ligile',
    whatTitle: 'Ce este clasamentul?',
    what: (p, d, later) => `Joci, câștigi XP și urci în clasament. La sfârșitul săptămânii, primii ${p} trec în liga următoare${d ? `, iar ultimii ${d} coboară în liga dinainte.` : `. Din liga aceasta nu coboară nimeni, e prima; din liga următoare în sus, ultimii ${later} coboară.`}`,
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
    practice: 'Joacă fără sfârșit',
    refill: (c) => `Umple inimile · ${c}`,
    wait: (m) => `O inimă nouă în ${m} min`,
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
    stars: (n, m) => `${n} of ${m} stars`,
    best: (n) => `Best: ${n.toLocaleString('en-GB')}`,
    soonTitle: 'More on the way',
    snakeTag: '24 levels · Endless',
    soonLead: 'More games are on the way. You’ll find them here, with their paths and records.',
  },
  filters: {
    age: 'Age', allAges: 'All ages', ages: { '3-6': 'Ages 3–6', '7-10': 'Ages 7–10' }, domain: 'Subject',
    domains: { logic: 'Logic', math: 'Maths', reading: 'Reading & writing', nature: 'Nature' },
    none: 'No game here yet', noneLead: 'Games for this are on the way. Meanwhile, try other filters.', clear: 'Clear filters',
    title: 'Filters', close: 'Close', clearAll: 'Clear all', show: (n) => `Show ${n} ${n === 1 ? 'game' : 'games'}`,
    status: 'Progress', statuses: { new: 'Not started', progress: 'In progress', done: 'Finished' }, mode: 'Way to play', modes: { levels: 'With levels', endless: 'Endless' },
    anyDomain: 'All subjects', anyStatus: 'Any', anyMode: 'Any',
  },
  game: { back: 'All games', lead: 'Climb the path level by level, or play Endless and beat your best.', progress: 'Your progress', levels: 'Levels', stars: 'Stars', best: 'Best', guide: 'Guide', guideLevels: "The unit's levels", top: 'Back to top' },
  chest: { title: 'The chest is open!', got: (n) => `You got ${n} ${n === 1 ? 'gem' : 'gems'}.`, gems: 'gems', continue: 'Continue', close: 'Close' },
  stats: { streak: 'day streak', gems: 'gems', hearts: 'hearts', xp: 'XP today' },
  unit: (n) => `Unit ${n}`,
  level: (i, n) => `Level ${i} of ${n}`,
  boss: 'The unit’s challenge',
  path: {
    start: 'Start', open: 'Open', replay: 'Play again', locked: 'Locked',
    lockedHint: 'Finish the levels before it and this one opens too.', chestDetail: 'A surprise is waiting', aim: 'Go for 3 stars',
    states: { locked: 'locked', available: 'open', current: 'up next', completed: 'done', perfect: 'done with three stars' },
  },
  endless: {
    title: 'Endless',
    lead: 'Classic snake: grow as long as you can, grab the power-ups and beat your best.',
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
  pop: {
    gemsTitle: 'Gems',
    gemsHave: (n) => `You have ${n} ${n === 1 ? 'gem' : 'gems'}.`,
    gemsEarn: 'You earn them from quest chests and the leaderboard.',
    heartsTitle: 'Hearts',
    heartsHave: (n, max) => `${n} of ${max} hearts`,
    heartsAbout: 'A heart protects you when you bump. A good game brings one back.',
    xpTitle: 'XP',
    xpToday: (n) => `${n} XP today`,
  },
  nav: { label: 'Games, leaderboard and quests', games: 'Games', league: 'Leaderboard', quests: 'Quests' },
  leaguePage: {
    lead: 'Every level brings XP. XP lifts you up the table.',
    tiers: 'The leagues',
    whatTitle: 'What is the leaderboard?',
    what: (p, d, later) => `Play, earn XP and climb the table. At the end of the week, the top ${p} move up a league${d ? ` and the bottom ${d} move down one.` : `. Nobody moves down from this first league; from the next one up, the bottom ${later} move down.`}`,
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
