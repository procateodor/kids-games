import type { Locale } from '@poiana/shared';
import { formatCount, type AchievementLabels, type PathLabels } from '@poiana/ui';
import { enCount, roCount } from '@/games/kit/strings';
import { roDe } from '@/platform/gamification/strings';
import type { AchievementId } from '@/platform/gamification';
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
  /** The hub's first card: what to play now, in one tap, and how the day stands. */
  today: {
    label: string;
    titles: Record<'first' | 'back' | 'rest' | 'done' | 'again' | 'new' | 'go', string>;
    first: (game: string) => string; back: string; rest: (points: number) => string; done: string; /** Tried, not won yet. */ again: string; new: string; /** After losses alone: a game that cannot be lost. */ soft: string; goal: (xp: number) => string;
    level: (n: number, total: number) => string; endless: string; best: (n: number) => string; play: string;
    /** One of the day's quests, still to do. */
    quest: (title: string) => string;
    /** Back after weeks: an easy start, a level already won. */
    warm: (level: number) => string;
  };
  /** The child's own meadow: what has come to it, and what comes next. */
  meadow: { title: string; lead: string; grew: (things: readonly string[]) => string; next: (stars: number, thing: string) => string; full: string; here: string; /** The friend's key, that says the line aloud. */ say: string };
  /** The picture of a week just gone. */
  week: { title: string; /** The same picture for a child back after some days away. */ back: string; days: (n: number) => string; games: string; stars: string; levels: string; xp: string; ack: string };
  /** Three games for today. */
  three: { title: string; lead: string; new: string; friend: string };
  /** A game not played yet, on its own page. */
  meet: { new: string; play: string; watch: (game: string) => string };
  /** The day's goal reached, on the way out of a run: a proud moment, and a good place to stop. */
  dayDone: { title: string; xp: (n: number) => string; chests: (n: number) => string; lead: string; more: string; stop: string };
  /** After „Gata pe azi”: a goodbye, with no promise and no hurry back. */
  bye: { title: string; lead: string };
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
  game: { back: string; /** Over the looks a game's stars win. */ prizes: string; lead: string; /** For a game made of levels only (D-193). */ leadLevels: string; progress: string; levels: string; stars: string; best: string; guide: string; guideLevels: string; top: string; /** Every level done: what is left to do (stars still to gather, an endless mode). */ finished: (starsLeft: number, endless: boolean) => string; /** What to play next on a finished game's page: the first level with a star to win, another game. */ starAt: (level: string) => string; another: (game: string) => string; whatNext: string };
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
  endless: { title: string; /** The key at the page's top that leads down to it. */ down: string; best: (n: number) => string; play: string; practice: (points: number) => string; beat: (best: number) => string };
  goal: { title: string; done: string; left: (n: number) => string; change: string; earn: (n: number) => string };
  streak: { title: (n: number) => string; zero: string; atRisk: (next: number) => string; safe: string; best: (n: number) => string; freezes: string; freezesAbout: string; freezesCount: (n: number, max: number) => string };
  hearts: { title: string; /** The refill's name on its line (the wait or „full” goes under it). */ refillTitle: string; full: string; next: (left: string) => string; refill: (cost: number) => string; freeze: (cost: number) => string; shop: string };
  league: { title: (tier: string) => string; ends: string; /** On Friday, on Saturday, on Sunday. */ endsInTwo: string; endsTomorrow: string; endsToday: string; /** Beside `endsToday`, by day. */ hoursLeft: (n: number) => string; promote: string; you: string; unranked: string; ack: string; ackUp: string; finished: (place: number) => string; /** Among the first three of the last league, where nobody moves up. */ podium: (place: number, tier: string) => string; gems: (n: number) => string };
  quests: { title: string; claim: string; claimed: string; resets: string; /** The key to the game a quest is done in. */ play: (game: string) => string; /** The key to the child's character. */ dress: string; /** All three chests open. */ allDone: string; ready: (n: number) => string; /** Yesterday's unopened chests gave their gems by themselves. */ late: (gems: number) => string };
  /** The counters' popovers (hover, tap or Enter on a counter). */
  pop: { gemsTitle: string; gemsHave: (n: number) => string; gemsEarn: string; /** The boosts of the endless runs, the third thing gems buy. */ boosts: string; boostsAbout: string; boostsPlay: (game: string) => string; heartsTitle: string; heartsHave: (n: number, max: number) => string; heartsAbout: string; xpTitle: string; xpToday: (n: number) => string };
  /** The games' sections, one page each (a side list on a laptop, a bar at the bottom on a phone). */
  nav: { label: string; games: string; league: string; quests: string; me: string };
  /** The league's own page and its short card on the other pages. */
  leaguePage: {
    tiers: string; see: string;
    /** Who is just ahead and what passes them; the first place; who was passed since the last look; and who they all are. */
    next: (xp: number, name: string) => string; first: string; /** In the first place the child's own last week is what is left to pass. */ lastWeek: (xp: number) => string; lastWeekPassed: string; passed: (name: string) => string; invented: string; /** Why the table is a fair one. */ matched: string; /** The last league: nobody moves up from it, nor down. */ top: string; /** What there is to play for in it. */ topNext: string;
    /** „Ești pe locul” before the place, which is drawn in its zone's colour. */
    placeIs: string;
    /** How many move up, under the league's name. */
    moveUp: (n: number) => string;
  };
  /** The quests' own page: today's quests and the achievements. */
  questsPage: { title: string; lead: string; seeAll: string; /** The way to what is already won, on the child's own page. */ mine: string };
  /** What the child has gathered in every game. */
  collection: { title: string; stars: string; levels: string; prizes: string; empty: string; records: string; record: (game: string, n: number) => string };
  achievements: { title: string; /** Every tier reached: the count, which goes on growing. */ top: Record<AchievementId, (n: number) => string>; labels: AchievementLabels };
  noHearts: { title: string; lead: (points: number) => string; leadLevels: string; practice: string; other: string; /** A game whose levels need no hearts. */ gentle: (game: string) => string; refill: (cost: number) => string; wait: (left: string) => string; back: string };
  rewards: { xp: (n: number) => string; streak: (n: number) => string; goal: string; heart: string; quest: string; achievement: string; passed: (name: string) => string; promoted: (tier: string) => string };
  days: Array<{ label: string; name: string }>;
  dayStates: Record<'played' | 'today' | 'today-played' | 'not-played' | 'future', string>;
}

/** A Romanian count with its thousands apart („28.800 de gustări”). */
const count = (n: number, one: string, many: string) => roCount(n, one, many).replace(String(n), n.toLocaleString('ro-RO'));

/** All that came, in one breath: „un zmeu, o băncuță și un stup”; of more than four, the first three and how many others. */
const listed = (all: readonly string[], and: string, more: (n: number) => string) => {
  const said = all.length > 4 ? [...all.slice(0, 3), more(all.length - 3)] : all;
  return said.length < 2 ? said.join('') : `${said.slice(0, -1).join(', ')} ${and} ${said.at(-1)}`;
};

const ro: GamesStrings = {
  title: 'Jocuri',
  lead: 'Urcă pe potecă, păstrează-ți seria de zile și urcă în ligă.',
  hub: {
    lead: 'Alege un joc și hai la joacă!',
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
  today: {
    label: 'Joacă acum',
    titles: { first: 'Bun venit! Hai să ne jucăm!', back: 'Bine ai revenit!', rest: 'Inimile se odihnesc', done: 'Ținta de azi e atinsă!', again: 'Mai încercăm o dată?', new: 'Încercăm un joc nou?', go: 'Mergem mai departe?' },
    first: (game) => `Începem cu ${game}.`,
    back: 'Nivelurile și stelele tale sunt toate aici.',
    rest: (n) => `Joacă fără sfârșit: la ${roDe(n)} puncte primești o inimă.`,
    done: 'Te poți opri aici sau mai joci, cum vrei tu.',
    again: 'Sau alege alt joc de mai jos, cum vrei tu.',
    new: 'Ai terminat jocurile începute. Bravo!',
    soft: 'La jocul acesta nu poți pierde.',
    goal: (xp) => `Încă ${roDe(xp)} XP până la ținta de azi.`,
    level: (n, total) => `Nivelul ${n} din ${total}`,
    endless: 'Fără sfârșit',
    best: (n) => `Poți trece de ${formatCount(n, 'ro')}?`,
    play: 'Joacă',
    quest: (title) => `Misiune: ${title}`,
    warm: (n) => `Întâi o încălzire? Nivelul ${n}, îl știi deja`,
  },
  meadow: {
    title: 'Poiana ta',
    lead: 'Crește cu fiecare stea și tot ce vine în ea rămâne al tău.',
    grew: (t) => `Uite ce e nou în poiana ta: ${listed(t, 'și', (n) => `încă ${n}`)}!`,
    next: (n, t) => `Încă ${n === 1 ? 'o stea' : roCount(n, 'stea', 'stele')} și poiana ta primește ${t}!`,
    full: 'Poiana ta le are pe toate. Ce frumos ai crescut-o!',
    here: 'Au venit în poiană', say: 'Ascultă',
  },
  week: {
    title: 'Ce săptămână frumoasă!', back: 'Bine ai revenit! Uite ce frumos ai jucat!', days: (n) => (n === 1 ? 'Ai jucat o zi' : `Ai jucat ${roCount(n, 'zi', 'zile')}`),
    games: 'Jocurile jucate', stars: 'Stele', levels: 'Niveluri', xp: 'XP', ack: 'Super!',
  },
  three: { title: 'Trei jocuri pentru azi', lead: 'Mâine vin altele.', new: 'Nou', friend: 'Îl știi' },
  meet: { new: 'Joc nou', play: 'Joacă', watch: (g) => `Așa se joacă ${g}` },
  dayDone: {
    title: 'Ținta de azi e atinsă!',
    xp: (n) => `Ai strâns ${roDe(n)} XP azi`,
    chests: (n) => (n === 1 ? 'Ai un cufăr de deschis la Misiuni' : `Ai ${n} cufere de deschis la Misiuni`),
    lead: 'Te poți opri aici sau mai joci, cum vrei tu.',
    more: 'Mai departe', stop: 'Gata pe azi',
  },
  bye: { title: 'Pe curând!', lead: 'Ai jucat frumos azi. Jocurile nu pleacă nicăieri.' },
  filters: {
    age: 'Vârstă', ages: { '3-6': '3–6 ani', '7-10': '7–10 ani' },
    domain: 'Domeniu',
    domains: { logic: 'Logică', math: 'Matematică', reading: 'Citit și scris', nature: 'Natură' },
    none: 'Niciun joc nu se potrivește', noneLead: 'Alege alte filtre sau șterge-le, ca să vezi din nou jocurile.', clear: 'Șterge filtrele',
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
  game: { back: 'Toate jocurile', prizes: 'Premiile tale', lead: 'Urcă pe potecă nivel cu nivel sau joacă fără sfârșit și bate-ți recordul.', leadLevels: 'Urcă pe potecă nivel cu nivel și adună toate stelele.', progress: 'Progresul tău', levels: 'Niveluri', stars: 'Stele', best: 'Record', guide: 'Ghid', guideLevels: 'Nivelurile unității', top: 'Înapoi sus',
    finished: (left, endless) => `Ai terminat toate nivelurile! ${left > 0 ? `${left === 1 ? 'Mai e o stea' : `Mai sunt ${roCount(left, 'stea', 'stele')}`} de adunat.` : endless ? 'Ai și toate stelele. Hai la un record nou!' : 'Ai și toate stelele. Bravo!'}`,
    whatNext: 'Ce facem acum?', starAt: (level) => `O stea de câștigat: ${level}`, another: (game) => `Un joc nou: ${game}` },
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
    later: { state: 'te așteaptă, îl joci când vrei', line: 'Te așteaptă aici, îl joci când vrei' },
  },
  endless: {
    title: 'Fără sfârșit',
    down: 'Mergi la „Fără sfârșit”',
    best: (n) => `Record: ${n.toLocaleString('ro-RO')}`,
    play: 'Joacă',
    practice: (n) => `La ${roDe(n)} puncte primești o inimă înapoi.`,
    beat: (n) => `Poți trece de ${formatCount(n, 'ro')}?`,
  },
  goal: { title: 'Ținta zilei', done: 'Ținta de azi e atinsă!', left: (n) => `Încă ${roDe(n)} XP până la țintă`, change: 'Schimbă ținta', earn: (n) => `Câștigă ${roDe(n)} XP` },
  streak: {
    title: (n) => (n === 1 ? 'O zi la rând' : `${roCount(n, 'zi', 'zile')} la rând`),
    zero: 'Joacă azi și aprinzi flacăra.',
    atRisk: (n) => `Joacă azi și flacăra ajunge la ${n}!`,
    safe: 'Ai jucat azi. Ne vedem mâine!',
    best: (n) => `Recordul tău: ${roCount(n, 'zi', 'zile')} la rând`,
    freezes: 'Scuturi pentru flacără', freezesAbout: 'Un scut ține flacăra aprinsă într-o zi în care nu joci.', freezesCount: (n, max) => `${n} din ${max}`,
  },
  hearts: {
    title: 'Inimi',
    refillTitle: 'Umple inimile',
    full: 'Toate sunt pline',
    next: (left) => `Următoarea: ${left}`,
    refill: (c) => `Umple inimile · ${c}`,
    freeze: (c) => `Scut pentru flacără · ${c}`,
    shop: 'Magazin',
  },
  league: {
    title: (tier) => `Liga de ${tier}`,
    ends: 'Se termină duminică seara', endsInTwo: 'Se termină peste 2 zile', endsTomorrow: 'Se termină mâine seară', endsToday: 'Se termină în seara asta',
    hoursLeft: (n) => (n === 1 ? 'încă o oră' : `încă ${roCount(n, 'oră', 'ore')}`),
    promote: 'Urcă în liga următoare',
    you: 'Tu',
    unranked: 'Termină un nivel și intri în clasament.',
    ack: 'Bine!', ackUp: 'Super!', finished: (n) => `Ai terminat săptămâna pe locul ${n}.`, podium: (n, t) => (n === 1 ? `Bravo! Ai câștigat săptămâna în Liga de ${t}!` : `Bravo! Ai urcat pe podium în Liga de ${t}!`), gems: (n) => roCount(n, 'piatră prețioasă', 'pietre prețioase'),
  },
  quests: { title: 'Misiunile zilei', claim: 'Ia cufărul', claimed: 'Primit', resets: 'Mâine vin misiuni noi.', play: (game) => `Joacă ${game}`, dress: 'Mergi la personaj', allDone: 'Gata cu misiunile de azi! Mâine vin altele noi.', ready: (n) => (n === 1 ? 'un cufăr de deschis' : `${n} cufere de deschis`), late: (n) => `Din cuferele rămase ai primit ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.` },
  achievements: { title: 'Realizări', top: {
    length: (n) => `Cel mai lung șarpe al tău: ${n.toLocaleString('ro-RO')}`,
    levels: (n) => `Ai terminat ${count(n, 'nivel', 'niveluri')}`,
    perfect: (n) => `Ai 3 stele la ${count(n, 'nivel', 'niveluri')}`,
    streak: (n) => `Recordul tău: ${count(n, 'zi', 'zile')} la rând`,
    xp: (n) => `Ai adunat ${count(n, 'XP', 'XP')}`,
    food: (n) => `Ai mâncat ${count(n, 'gustare', 'gustări')}`,
    powerUps: (n) => `Ai folosit ${count(n, 'putere specială', 'puteri speciale')}`,
    games: (n) => `Ai jucat ${count(n, 'joc', 'jocuri')}`,
    endless: (n) => `Ai jucat fără sfârșit în ${count(n, 'joc', 'jocuri')}`,
    combo: (n) => `Cel mai mare combo al tău: x${n.toLocaleString('ro-RO')}`,
    stickers: (n) => `Ai ${count(n, 'abțibild', 'abțibilduri')} în album`,
  }, labels: { locked: 'Spre bronz', fresh: 'Nou!', tiers: { bronze: 'Bronz', silver: 'Argint', gold: 'Aur', legendary: 'Legendar' } } },
  pop: {
    gemsTitle: 'Pietre prețioase',
    gemsHave: (n) => `Ai ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`,
    gemsEarn: 'Le câștigi cu stelele de la niveluri, din cuferele misiunilor și din clasament.',
    boosts: 'Ajutoare la joaca fără sfârșit', boostsAbout: 'Le alegi înainte de start', boostsPlay: (game) => `Alege ajutoare în ${game}`,
    heartsTitle: 'Inimi',
    heartsHave: (n, max) => `${n} din ${max} inimi`,
    heartsAbout: 'Prima dată când pierzi un nivel nu te costă nimic, apoi fiecare pierdere ia o inimă. Inimile se întorc singure sau le câștigi jucând fără sfârșit.',
    xpTitle: 'Puncte XP',
    xpToday: (n) => `${n} XP azi`,
  },
  nav: { label: 'Jocuri, clasament, misiuni și profil', games: 'Jocuri', league: 'Clasament', quests: 'Misiuni', me: 'Eu' },
  leaguePage: {
    tiers: 'Ligile',
    see: 'Vezi liga',
    next: (xp, name) => `Încă ${roDe(xp)} XP și treci de ${name}.`,
    first: 'Bravo! Ești în fruntea clasamentului.',
    lastWeek: (xp) => `Încă ${roDe(xp)} XP și treci și de săptămâna ta trecută.`,
    lastWeekPassed: 'Ai trecut și de săptămâna ta trecută!',
    passed: (name) => `Ai trecut de ${name}!`,
    invented: 'Animalele din ligă sunt prieteni inventați, nu copii adevărați.',
    matched: 'Strâng cam atâta XP cât strângi și tu.',
    top: 'Ai ajuns în cea mai înaltă ligă!', topNext: 'Aici, în fiecare luni începe o cursă nouă pentru podium.',
    placeIs: 'Ești pe locul',
    moveUp: (n) => `Primii ${n} urcă în liga următoare`,
  },
  collection: {
    title: 'Colecția ta', stars: 'Stele', levels: 'Niveluri', prizes: 'Premii',
    empty: 'Joacă un nivel și aici vine prima ta stea!',
    records: 'Recordurile tale', record: (game, n) => `${game}, record: ${n.toLocaleString('ro-RO')}`,
  },
  questsPage: { title: 'Misiuni', lead: 'Termină misiunile și deschide cuferele.', seeAll: 'Vezi toate', mine: 'Colecția și realizările tale' },
  noHearts: {
    title: 'Inimile se odihnesc',
    lead: (n) => `Hai la o joacă fără sfârșit! La ${roDe(n)} puncte primești o inimă înapoi.`,
    leadLevels: 'Până se întorc, hai la alt joc!',
    practice: 'Joacă fără sfârșit',
    other: 'Alege alt joc',
    gentle: (g) => `${g} · nu\u00a0cere\u00a0inimi`,
    refill: (c) => `Umple inimile · ${c}`,
    wait: (left) => `O inimă se întoarce singură în ${left}`,
    back: 'Înapoi la potecă',
  },
  rewards: {
    xp: (n) => `+${n} XP`,
    streak: (n) => (n === 1 ? 'O zi la rând!' : `${roCount(n, 'zi', 'zile')} la rând!`),
    goal: 'Ținta zilei atinsă',
    heart: '+1 inimă',
    quest: 'Misiune gata',
    achievement: 'Realizare nouă',
    passed: (name) => `Ai trecut de ${name}!`,
    promoted: (t) => `Ai urcat în liga ${t}!`,
  },
  days: [
    { label: 'L', name: 'luni' }, { label: 'Ma', name: 'marți' }, { label: 'Mi', name: 'miercuri' }, { label: 'J', name: 'joi' },
    { label: 'V', name: 'vineri' }, { label: 'S', name: 'sâmbătă' }, { label: 'D', name: 'duminică' },
  ],
  dayStates: { played: 'ai jucat', today: 'azi, încă nu ai jucat', 'today-played': 'azi, ai jucat', 'not-played': 'pauză', future: 'urmează' },
};

const enTotal = (n: number, one: string, many: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

const en: GamesStrings = {
  title: 'Games',
  lead: 'Climb the path, keep your streak alive and rise through the league.',
  hub: {
    lead: 'Pick a game and let’s play!',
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
  today: {
    label: 'Play now',
    titles: { first: 'Welcome! Let’s play!', back: 'Welcome back!', rest: 'Your hearts are resting', done: 'Today’s goal reached!', again: 'Shall we try again?', new: 'Shall we try a new game?', go: 'Shall we go on?' },
    first: (game) => `We’ll start with ${game}.`,
    back: 'Your levels and stars are all here.',
    rest: (n) => `Play Endless: ${n} points bring a heart back.`,
    done: 'You can stop here or play some more, as you like.',
    again: 'Or pick another game below, as you like.',
    new: 'You finished the games you started. Well done!',
    soft: 'In this game you cannot lose.',
    goal: (xp) => `${xp} XP to today’s goal.`,
    level: (n, total) => `Level ${n} of ${total}`,
    endless: 'Endless',
    best: (n) => `Can you pass ${formatCount(n, 'en')}?`,
    play: 'Play',
    quest: (title) => `Quest: ${title}`,
    warm: (n) => `A warm-up first? Level ${n}, you know it already`,
  },
  meadow: {
    title: 'Your meadow',
    lead: 'It grows with every star, and all that comes to it stays yours.',
    grew: (t) => `Look what’s new in your meadow: ${listed(t, 'and', (n) => `${n} more`)}!`,
    next: (n, t) => `${enCount(n, 'more star', 'more stars')} and your meadow gets ${t}!`,
    full: 'Your meadow has everything. How beautifully you grew it!',
    here: 'Now in your meadow', say: 'Listen',
  },
  week: {
    title: 'What a lovely week!', back: 'Welcome back! Look how well you played!', days: (n) => `You played on ${enCount(n, 'day', 'days')}`,
    games: 'Games you played', stars: 'Stars', levels: 'Levels', xp: 'XP', ack: 'Great!',
  },
  three: { title: 'Three games for today', lead: 'New ones come tomorrow.', new: 'New', friend: 'You know it' },
  meet: { new: 'New game', play: 'Play', watch: (g) => `How ${g} is played` },
  dayDone: {
    title: 'Today’s goal reached!',
    xp: (n) => `You earned ${n} XP today`,
    chests: (n) => (n === 1 ? 'You have a chest to open in Quests' : `You have ${n} chests to open in Quests`),
    lead: 'You can stop here or play some more, as you like.',
    more: 'Go on', stop: 'Done for today',
  },
  bye: { title: 'See you soon!', lead: 'You played well today. The games are not going anywhere.' },
  filters: {
    age: 'Age', ages: { '3-6': 'Ages 3–6', '7-10': 'Ages 7–10' },
    domain: 'Subject',
    domains: { logic: 'Logic', math: 'Maths', reading: 'Reading & writing', nature: 'Nature' },
    none: 'No game matches', noneLead: 'Choose other filters or clear them to see the games again.', clear: 'Clear filters',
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
  game: { back: 'All games', prizes: 'Your prizes', lead: 'Climb the path level by level, or play Endless and beat your best.', leadLevels: 'Climb the path level by level and gather every star.', progress: 'Your progress', levels: 'Levels', stars: 'Stars', best: 'Best', guide: 'Guide', guideLevels: "The unit's levels", top: 'Back to top',
    finished: (left, endless) => `You finished every level! ${left > 0 ? `${enCount(left, 'star', 'stars')} left to gather.` : endless ? 'You have every star too. Let’s go for a new best!' : 'You have every star too. Well done!'}`,
    whatNext: 'What shall we do next?', starAt: (level) => `A star to win: ${level}`, another: (game) => `A new game: ${game}` },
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
    later: { state: 'waiting for you, play it any time', line: 'Waiting for you here, play it any time' },
  },
  endless: {
    title: 'Endless',
    down: 'Go to “Endless”',
    best: (n) => `Best: ${n.toLocaleString('en-GB')}`,
    play: 'Play',
    practice: (n) => `${n} points bring a heart back.`,
    beat: (n) => `Can you pass ${formatCount(n, 'en')}?`,
  },
  goal: { title: 'Daily goal', done: 'Today’s goal reached!', left: (n) => `${n} XP to go`, change: 'Change goal', earn: (n) => `Earn ${n} XP` },
  streak: {
    title: (n) => (n === 1 ? '1 day streak' : `${n} day streak`),
    zero: 'Play today to light the flame.',
    atRisk: (n) => `Play today and the flame grows to ${n}!`,
    safe: 'You played today. See you tomorrow!',
    best: (n) => `Your best: ${n} days in a row`,
    freezes: 'Flame shields', freezesAbout: 'A shield keeps the flame lit on a day you don’t play.', freezesCount: (n, max) => `${n} of ${max}`,
  },
  hearts: {
    title: 'Hearts',
    refillTitle: 'Refill hearts',
    full: 'All full',
    next: (left) => `Next in ${left}`,
    refill: (c) => `Refill hearts · ${c}`,
    freeze: (c) => `Flame shield · ${c}`,
    shop: 'Shop',
  },
  league: {
    title: (tier) => `${tier} League`,
    ends: 'Ends on Sunday evening', endsInTwo: 'Ends in 2 days', endsTomorrow: 'Ends tomorrow evening', endsToday: 'Ends this evening',
    hoursLeft: (n) => `${enCount(n, 'hour', 'hours')} left`,
    promote: 'Moves up to the next league',
    you: 'You',
    unranked: 'Finish a level to join the table.',
    ack: 'OK!', ackUp: 'Great!', finished: (n) => `You finished the week in place ${n}.`, podium: (n, t) => (n === 1 ? `Well done! You won the week in the ${t} League!` : `Well done! You’re on the podium in the ${t} League!`), gems: (n) => enCount(n, 'gem', 'gems'),
  },
  quests: { title: 'Daily quests', claim: 'Open the chest', claimed: 'Claimed', resets: 'New quests come tomorrow.', play: (game) => `Play ${game}`, dress: 'Go to your character', allDone: 'Today’s quests are done! New ones come tomorrow.', ready: (n) => (n === 1 ? 'a chest to open' : `${n} chests to open`), late: (n) => `The chests you left gave you ${n} ${n === 1 ? 'gem' : 'gems'}.` },
  achievements: { title: 'Achievements', top: {
    length: (n) => `Your longest snake: ${n.toLocaleString('en-GB')}`,
    levels: (n) => `You finished ${enTotal(n, 'level', 'levels')}`,
    perfect: (n) => `You have 3 stars on ${enTotal(n, 'level', 'levels')}`,
    streak: (n) => `Your best: ${enTotal(n, 'day', 'days')} in a row`,
    xp: (n) => `You earned ${n.toLocaleString('en-GB')} XP`,
    food: (n) => `You ate ${enTotal(n, 'snack', 'snacks')}`,
    powerUps: (n) => `You used ${enTotal(n, 'power-up', 'power-ups')}`,
    games: (n) => `You played ${enTotal(n, 'game', 'games')}`,
    endless: (n) => `You played the endless mode of ${enTotal(n, 'game', 'games')}`,
    combo: (n) => `Your best combo: x${n.toLocaleString('en-GB')}`,
    stickers: (n) => `You have ${enTotal(n, 'sticker', 'stickers')} in the album`,
  }, labels: { locked: 'On to bronze', fresh: 'New!', tiers: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', legendary: 'Legendary' } } },
  pop: {
    gemsTitle: 'Gems',
    gemsHave: (n) => `You have ${n} ${n === 1 ? 'gem' : 'gems'}.`,
    gemsEarn: 'You earn them with the stars you win in levels, from quest chests and the leaderboard.',
    boosts: 'Boosts for Endless', boostsAbout: 'You pick them before the start', boostsPlay: (game) => `Pick boosts in ${game}`,
    heartsTitle: 'Hearts',
    heartsHave: (n, max) => `${n} of ${max} hearts`,
    heartsAbout: 'The first time you lose a level is free; after that each loss takes a heart. Hearts come back by themselves, or you win them in Endless.',
    xpTitle: 'XP',
    xpToday: (n) => `${n} XP today`,
  },
  nav: { label: 'Games, leaderboard, quests and profile', games: 'Games', league: 'Leaderboard', quests: 'Quests', me: 'Me' },
  leaguePage: {
    tiers: 'The leagues',
    see: 'See league',
    next: (xp, name) => `${xp} XP more and you pass ${name}.`,
    first: 'Well done! You’re at the top of the table.',
    lastWeek: (xp) => `${xp} XP more and you beat your own last week too.`,
    lastWeekPassed: 'You beat your own last week too!',
    passed: (name) => `You passed ${name}!`,
    invented: 'The animals in the league are made-up friends, not real children.',
    matched: 'They earn about as much XP as you do.',
    top: 'You reached the highest league!', topNext: 'Here a new race for the podium starts every Monday.',
    placeIs: "You're ranked",
    moveUp: (n) => `The top ${n} move up to the next league`,
  },
  collection: {
    title: 'Your collection', stars: 'Stars', levels: 'Levels', prizes: 'Prizes',
    empty: 'Play a level and your first star lands here!',
    records: 'Your best scores', record: (game, n) => `${game}, best: ${n.toLocaleString('en-GB')}`,
  },
  questsPage: { title: 'Quests', lead: 'Finish quests and open the chests.', seeAll: 'See all', mine: 'Your collection and achievements' },
  noHearts: {
    title: 'Your hearts are resting',
    lead: (n) => `Let’s play Endless! ${n} points bring a heart back.`,
    leadLevels: 'Until they come back, let’s play another game!',
    practice: 'Play Endless',
    other: 'Pick another game',
    gentle: (g) => `${g} · no\u00a0hearts\u00a0needed`,
    refill: (c) => `Refill hearts · ${c}`,
    wait: (left) => `A heart comes back by itself in ${left}`,
    back: 'Back to the path',
  },
  rewards: {
    xp: (n) => `+${n} XP`,
    streak: (n) => `${n} day streak!`,
    goal: 'Daily goal reached',
    heart: '+1 heart',
    quest: 'Quest complete',
    achievement: 'New achievement',
    passed: (name) => `You passed ${name}!`,
    promoted: (t) => `You moved up to the ${t} League!`,
  },
  days: [
    { label: 'M', name: 'Monday' }, { label: 'T', name: 'Tuesday' }, { label: 'W', name: 'Wednesday' }, { label: 'T', name: 'Thursday' },
    { label: 'F', name: 'Friday' }, { label: 'S', name: 'Saturday' }, { label: 'S', name: 'Sunday' },
  ],
  dayStates: { played: 'played', today: 'today, not played yet', 'today-played': 'today, played', 'not-played': 'a break', future: 'still to come' },
};

export const GAMES_STRINGS: Record<Locale, GamesStrings> = { ro, en };
