import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, GiftKind, Goal, GoalKind, Kind, Locale, LostCause } from './engine/types';

/**
 * The Moles' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface MolesStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: Record<GoalKind, string>;
  /** The rule about friends, on the start panel of a level they come to. */
  friendsRule: (n: number) => string;
  starScore: (score: number) => string;
  starMistakes: (n: number, friends: boolean) => string;
  controlsKeys: string;
  /** Two at one keyboard: each child's own keys move the cursor. */
  controlsHalf: Record<'left' | 'right', string>;
  controlsTouch: string;
  carrots: string;
  /** The friends tapped by mistake, of those the round forgives. */
  oops: (n: number, max: number) => string;
  wave: (n: number) => string;
  goalMet: string;
  power: Record<GiftKind | 'fence', { name: string }>;
  stolen: (left: number) => string;
  fenceSaved: string;
  grown: string;
  oopsSaid: (left: number) => string;
  /** The moles' parade: called over the garden, and said in full; its last mole's carrot. */
  /** Laughter that catches (D-284): the ball it makes (one or two wait now) and how it is let go (`how`: a tap, a key, or nothing said), called and said; what it does. */
  ball: (n: number, how: '' | 'tap' | string) => string;
  ballSaid: (n: number, key: string) => string;
  roll: string;
  rollBig: string;
  /** The start card's two pictures: the heading, and each in words. */
  laugh: { title: string; made: (n: number) => string; goes: string };
  rolled: (n: number) => string;
  parade: string;
  paradeSaid: string;
  back: (full: boolean) => string;
  /** What has popped up and where, for a screen reader: „Cârtiță la vizuina 3”. */
  upAt: (kind: Kind, n: number) => string;
  /** The same thing at the same burrow as a moment ago: said differently, so that a screen reader reads it again. */
  again: (words: string) => string;
  lost: Record<LostCause, { title: string; hint: string }>;
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: { cols: number; rows: number; up: ReadonlyArray<{ kind: Kind; n: number }>; carrots: number; balls?: number; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

const RO_KIND: Record<Kind, string> = {
  mole: 'Cârtiță', helmet: 'Cârtiță cu oală', quick: 'Cârtiță grăbită', gold: 'Cârtiță de aur', sleepy: 'Cârtiță somnoroasă',
  friend: 'Prieten', slow: 'Cadou: melcul', sun: 'Cadou: floarea-soarelui', scare: 'Cadou: sperietoarea', feather: 'Cadou: pana cea mare',
};
const EN_KIND: Record<Kind, string> = {
  mole: 'Mole', helmet: 'Mole with a pot', quick: 'Quick mole', gold: 'Golden mole', sleepy: 'Sleepy mole',
  friend: 'Friend', slow: 'Gift: the snail', sun: 'Gift: the sunflower', scare: 'Gift: the scarecrow', feather: 'Gift: the big feather',
};
const RO_NTH = ['', 'primul', 'al doilea', 'al treilea', 'al patrulea', 'al cincilea'];
const EN_NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth'];

export const STRINGS: Record<Locale, MolesStrings> = {
  ro: {
    ...shell.ro,
    game: 'Cârtițele',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Șase vizuini, cârtițe răbdătoare și șapte morcovi. Val după val, cât poți de departe.' },
      classic: { name: 'Clasic', about: 'Nouă vizuini și cinci morcovi. Fiecare val de cârtițe e puțin mai iute.' },
      turbo: { name: 'Turbo', about: 'Douăsprezece vizuini, cârtițe iuți și doar patru morcovi.' },
    },
    goal: ({ kind, n }) => (
      kind === 'count' ? `Gâdilă ${roCount(n, 'cârtiță', 'cârtițe')}.`
        : kind === 'score' ? `Fă ${roCount(n, 'punct', 'puncte')}.`
          : kind === 'gold' ? `Gâdilă ${roCount(n, 'cârtiță de aur', 'cârtițe de aur')}.`
            : `Păstrează cel puțin ${roCount(n, 'morcov', 'morcovi')} până la sfârșit.`
    ),
    goalShort: { count: 'Cârtițe', score: 'Puncte', gold: 'De aur', carrots: 'Timp' },
    friendsRule: (n) => `Nu atinge prietenii: la ${RO_NTH[n] ?? `al ${n}-lea`}, runda se oprește.`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starMistakes: (n, friends) => (
      friends
        ? (n === 0 ? 'Nicio greșeală (morcov luat sau prieten atins)' : n === 1 ? 'Cel mult o greșeală (morcov luat sau prieten atins)' : `Cel mult ${n} greșeli (morcovi luați sau prieteni atinși)`)
        : (n === 0 ? 'Nu pierde niciun morcov' : n === 1 ? 'Pierde cel mult un morcov' : `Pierde cel mult ${roCount(n, 'morcov', 'morcovi')}`)
    ),
    controlsKeys: 'Fiecare vizuină are tasta ei, așezată ca pe tastatură (merg și cifrele). Săgețile mută cursorul, Spațiu gâdilă. P pune pauză.',
    controlsHalf: { left: 'W, A, S, D mută cursorul, Spațiu gâdilă, E pornește ghemul de râs.', right: 'Săgețile mută cursorul, Enter gâdilă, Shift pornește ghemul de râs.' },
    controlsTouch: 'Atinge cârtițele, nu și prietenii.',
    carrots: 'morcovi',
    oops: (n, max) => `Prieteni atinși din greșeală: ${n} din ${max}`,
    wave: (n) => `Valul ${n}`,
    goalMet: 'Țintă atinsă! Mai gâdilă!',
    power: {
      slow: { name: 'Cârtițe răbdătoare' },
      sun: { name: 'Puncte duble' },
      scare: { name: 'Sperietoarea!' },
      feather: { name: 'Pana cea mare' },
      fence: { name: 'Gărduleț' },
    },
    stolen: (left) => (left === 1 ? 'Un morcov luat! A rămas unul singur.' : `Un morcov luat! Mai ai ${left}.`),
    fenceSaved: 'Gărdulețul a oprit-o!',
    grown: 'A crescut un morcov!',
    ball: (n, how) => (n > 1 ? 'Două gheme de râs!' : `Un ghem de râs!${how === 'tap' ? ' Atinge-l!' : how ? ` Apasă ${how}!` : ''}`),
    ballSaid: (n, key) => (n > 1 ? `Două gheme de râs așteaptă în roabă: pornesc împreună. Tasta ${key} le dă drumul.` : `Un ghem de râs așteaptă în roabă. Tasta ${key} îi dă drumul și râd toate cârtițele de afară.`),
    roll: 'Râsul se ia!',
    rollBig: 'Râde toată grădina!',
    laugh: { title: 'Râsul se molipsește!', made: (n) => `Gâdilă ${['două', 'trei', 'patru'][n - 2]} cârtițe una după alta, cât încă râd: iese un ghem de râs.`, goes: 'Atinge ghemul din roabă (tasta B): râd toate cârtițele de afară.' },
    rolled: (n) => (n === 0 ? 'Nu era nimeni afară. Ghemul s-a întors în roabă.' : `Râsul s-a molipsit: ${roCount(n, 'cârtiță', 'cârtițe')}!`),
    parade: 'Parada cârtițelor!',
    paradeSaid: 'Parada cârtițelor! Ies pe rând, nu iau nimic, iar ultima aduce un morcov.',
    back: (full) => (full ? 'Toți morcovii sunt acasă!' : 'Un morcov înapoi!'),
    oopsSaid: (left) => (left === 1 ? 'Ups, e un prieten! Încă unul și runda se oprește.' : 'Ups, e un prieten!'),
    upAt: (kind, n) => `${RO_KIND[kind]} la vizuina ${n}${kind === 'friend' ? ': nu atinge' : ''}`,
    again: (words) => `Din nou: ${words}`,
    lost: {
      carrots: { title: 'Cârtițele au luat morcovii', hint: 'Gâdilă întâi cârtița care a ieșit prima și fii cu ochii pe cele grăbite, cu batic roșu.' },
      friends: { title: 'Prea mulți prieteni atinși', hint: 'Privește o clipă înainte să atingi: prietenii doar te salută, cârtițele vin după morcovi.' },
      time: { title: 'Timpul s-a terminat', hint: 'Gâdilă cârtițele cum ies și ține-le la rând: fiecare valorează tot mai mult.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Ce poartă cârtițele', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Combo' },
    boost: {
      ...shell.ro.boost,
      slow: { name: 'Încetinire', about: 'În primul minut, cârtițele stau afară mai mult.' },
      double: { name: 'Puncte duble', about: 'Puncte duble la început.' },
      chance: { name: 'Încă o șansă', about: 'Primul morcov luat e iertat.' },
      shield: { name: 'Gărduleț', about: 'Oprește primele două cârtițe.' },
    },
    boardLabel: ({ cols, rows, up, carrots, balls = 0, score, paused }) =>
      `Grădina${paused ? ', în pauză' : ''}: ${roCount(cols * rows, 'vizuină', 'vizuini')}, ${cols} pe ${rows}. ${up.length ? up.map((u) => `${RO_KIND[u.kind]} la vizuina ${u.n}`).join(', ') : 'Nimic afară'}. ${roCount(carrots, 'morcov', 'morcovi')}. ${balls ? `${balls > 1 ? 'Două gheme de râs' : 'Un ghem de râs'} în roabă. ` : ''}Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'The Moles',
    difficulty: {
      calm: { name: 'Calm', about: 'Six burrows, patient moles and seven carrots. Wave after wave, as far as you can.' },
      classic: { name: 'Classic', about: 'Nine burrows and five carrots. Each wave of moles is a little quicker.' },
      turbo: { name: 'Turbo', about: 'Twelve burrows, quick moles and only four carrots.' },
    },
    goal: ({ kind, n }) => (
      kind === 'count' ? `Tickle ${enCount(n, 'mole', 'moles')}.`
        : kind === 'score' ? `Score ${enCount(n, 'point', 'points')}.`
          : kind === 'gold' ? `Tickle ${enCount(n, 'golden mole', 'golden moles')}.`
            : `Keep at least ${enCount(n, 'carrot', 'carrots')} to the end.`
    ),
    goalShort: { count: 'Moles', score: 'Points', gold: 'Golden', carrots: 'Time' },
    friendsRule: (n) => `Do not tap the friends: at the ${EN_NTH[n] ?? `${n}th`}, the round stops.`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starMistakes: (n, friends) => (
      friends
        ? (n === 0 ? 'No mistakes (a carrot taken or a friend tapped)' : n === 1 ? 'One mistake at most (a carrot taken or a friend tapped)' : `${n} mistakes at most (carrots taken or friends tapped)`)
        : (n === 0 ? 'Do not lose a single carrot' : n === 1 ? 'Lose one carrot at most' : `Lose ${n} carrots at most`)
    ),
    controlsKeys: 'Every burrow has its own key, placed as on the keyboard (the digits work too). The arrows move the cursor, Space tickles. P pauses.',
    controlsHalf: { left: 'W, A, S, D move the cursor, Space tickles, E rolls the giggle ball.', right: 'The arrows move the cursor, Enter tickles, Shift rolls the giggle ball.' },
    controlsTouch: 'Tap a mole when it pops out of its burrow. Do not tap the friends.',
    carrots: 'carrots',
    oops: (n, max) => `Friends tapped by mistake: ${n} of ${max}`,
    wave: (n) => `Wave ${n}`,
    goalMet: 'Goal reached! Keep going!',
    power: {
      slow: { name: 'Patient moles' },
      sun: { name: 'Double points' },
      scare: { name: 'The scarecrow!' },
      feather: { name: 'The big feather' },
      fence: { name: 'Little fence' },
    },
    stolen: (left) => (left === 1 ? 'A carrot taken! Only one left.' : `A carrot taken! ${left} left.`),
    fenceSaved: 'The fence stopped it!',
    grown: 'A carrot grew back!',
    ball: (n, how) => (n > 1 ? 'Two giggle balls!' : `A giggle ball!${how === 'tap' ? ' Tap it!' : how ? ` Press ${how}!` : ''}`),
    ballSaid: (n, key) => (n > 1 ? `Two giggle balls wait in the barrow: they go together. The ${key} key lets them go.` : `A giggle ball waits in the barrow. The ${key} key lets it go, and every mole that is out laughs.`),
    roll: 'Laughter catches!',
    rollBig: 'The whole garden laughs!',
    laugh: { title: 'Laughter catches!', made: (n) => `Tickle ${['two', 'three', 'four'][n - 2]} moles one after another while they still laugh: a giggle ball comes of it.`, goes: 'Tap the ball in the barrow (the B key): every mole that is out laughs.' },
    rolled: (n) => (n === 0 ? 'Nobody was out. The giggle ball rolled back into the barrow.' : `The laughter caught on: ${enCount(n, 'mole', 'moles')}!`),
    parade: 'The moles’ parade!',
    paradeSaid: 'The moles’ parade! They come one by one and take nothing, and the last one brings a carrot.',
    back: (full) => (full ? 'All the carrots are home!' : 'A carrot back!'),
    oopsSaid: (left) => (left === 1 ? 'Oops, that is a friend! One more and the round stops.' : 'Oops, that is a friend!'),
    upAt: (kind, n) => `${EN_KIND[kind]} at burrow ${n}${kind === 'friend' ? ': do not tap' : ''}`,
    again: (words) => `Again: ${words}`,
    lost: {
      carrots: { title: 'The moles took the carrots', hint: 'Tickle the mole that came out first, and keep an eye on the quick ones with the red scarf.' },
      friends: { title: 'Too many friends tapped', hint: 'Look for a moment before you tap: friends only wave, moles come for the carrots.' },
      time: { title: 'Time is up', hint: 'Tickle the moles as they pop up and keep them in a row: each one is worth more.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'What the moles wear', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Combo' },
    boost: {
      ...shell.en.boost,
      slow: { name: 'Slow-mo', about: 'For the first minute the moles stay out longer.' },
      double: { name: 'Double points', about: 'Double points at the start.' },
      chance: { name: 'One more chance', about: 'The first carrot taken is forgiven.' },
      shield: { name: 'Little fence', about: 'Stops the first two moles.' },
    },
    boardLabel: ({ cols, rows, up, carrots, balls = 0, score, paused }) =>
      `The garden${paused ? ', paused' : ''}: ${enCount(cols * rows, 'burrow', 'burrows')}, ${cols} by ${rows}. ${up.length ? up.map((u) => `${EN_KIND[u.kind]} at burrow ${u.n}`).join(', ') : 'Nothing out'}. ${enCount(carrots, 'carrot', 'carrots')}. ${balls ? `${enCount(balls, 'giggle ball', 'giggle balls')} in the barrow. ` : ''}Score ${score}.`,
  },
};
