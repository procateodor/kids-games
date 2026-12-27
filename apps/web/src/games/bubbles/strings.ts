import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Goal, Locale, LostCause } from './engine/types';

/**
 * Bubbles' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface BubblesStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  /** The goal in a line (`n`: the bubbles hanging, for a cluster to clear). */
  goal: (goal: Goal, bubbles: number) => string;
  goalShort: Record<Goal['kind'], string>;
  shotsLine: (n: number) => string;
  sinks: (shots: number) => string;
  starScore: (score: number) => string;
  starShots: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** Where long breaths are kept (levels.ts, FIRST_BREATH): how to take one, by finger and by key. */
  breathBy: { touch: (n: number) => string; keys: (n: number) => string };
  /** The bar's count, read out: shots left (adventure), misses until a new row (endless). */
  shots: string;
  misses: string;
  /** Endless, beside the score: the fireflies set free, of those that come back to help. */
  freed: (flies: number, of: number) => string;
  /** What a bubble is, for the board's description: the six colours with their signs, then the special ones. */
  bubble: readonly string[];
  /** What happened, as a whole sentence for the screen reader's line. */
  flyFree: (n: number) => string;
  bigDrop: (n: number) => string;
  shotsLow: (n: number) => string;
  sinkSoon: string;
  rowSoon: string;
  near: string;
  pondClear: string;
  earned: string;
  thanks: string;
  /** A long breath was kept; taken up (`n` of them, which would carry off so many); put back; what it took. */
  breath: string;
  loaded: (n: number, takes: number) => string;
  putBack: string;
  swept: (carried: number, dropped: number) => string;
  /** The small picture of it on the start panel. */
  /** (`n`: so many bubbles leave one) */
  breathCard: { title: string; how: (n: number) => readonly string[] };
  /** The same in a word or two, for the callout beside the bar (which has little room on a phone held sideways). */
  call: { fly: (n: number) => string; drop: (n: number) => string; low: (n: number) => string; sinkSoon: string; rowSoon: string; near: string; pondClear: (n: number) => string; chance: string; earned: string; thanks: string; breath: string; swept: (n: number) => string };
  lost: Record<LostCause, { title: string; hint: string }>;
  power: Record<'double' | 'slow' | 'hints', { name: string }>;
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: { left: number; shots: number | null; flies: number; fliesGoal: number; cur: number; next: number; score: number; paused: boolean; breaths?: number; loaded?: number }) => string;
}

const shell = SHELL_STRINGS;

/** In a sentence one bubble is „o bulă”. */
const bule = (n: number): string => (n === 1 ? 'o bulă' : roCount(n, 'bulă', 'bule'));

export const STRINGS: Record<Locale, BubblesStrings> = {
  ro: {
    ...shell.ro,
    game: 'Bulele',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Trei culori la început și tot drumul bulei arătat. Un rând nou vine rar.' },
      classic: { name: 'Clasic', about: 'Patru culori, pietre în ciorchine și linia arătată până la primul perete.' },
      turbo: { name: 'Turbo', about: 'Cinci culori, linie scurtă și rânduri noi care vin repede.' },
    },
    goal: (g, n) => (g.kind === 'flies' ? `Eliberează ${roCount(g.n, 'licurici', 'licurici')}.` : g.kind === 'score' ? `Fă ${roCount(g.n, 'punct', 'puncte')}.` : `Pocnește toate bulele: ${roCount(n, 'bulă', 'bule')}.`),
    goalShort: { clear: 'Bule', flies: 'Licurici', score: 'Puncte' },
    shotsLine: (n) => `Ai ${roCount(n, 'bulă', 'bule')} de suflat.`,
    sinks: (n) => `Tavanul coboară un rând la fiecare ${roCount(n, 'bulă suflată', 'bule suflate')}.`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starShots: (n) => `Rămâi cu cel puțin ${roCount(n, 'bulă nesuflată', 'bule nesuflate')}`,
    controlsKeys: 'Săgeți stânga și dreapta (sau A și D) ori mouse-ul țintesc. Spațiu suflă bula, S o schimbă cu cea care așteaptă, P pune pauză.',
    controlsTouch: 'Plimbă degetul ca să țintești și ridică-l: Oac suflă bula. Atinge bula care așteaptă ca să le schimbi.',
    breathBy: { touch: (n) => `${roCount(n, 'bulă', 'bule')} dintr-o suflare lasă un suflu lung: atinge frunza din stânga și ia-l.`, keys: (n) => `${roCount(n, 'bulă', 'bule')} dintr-o suflare lasă un suflu lung: îl iei cu E sau B.` },
    shots: 'bule de suflat',
    misses: 'greșeli până la un rând nou',
    freed: (flies, of) => `Licurici: ${flies}/${of}`,
    bubble: ['', 'inimă roșie', 'picătură albastră', 'stea galbenă', 'frunză verde', 'inel mov', 'lună portocalie', 'bulă-curcubeu', 'piatră', 'bulă cu stropi', 'licurici', 'bulă-pensulă', 'suflul lung'],
    flyFree: (n) => (n === 1 ? 'Un licurici e liber!' : `${n} licurici sunt liberi!`),
    bigDrop: (n) => `Au căzut ${roCount(n, 'bulă', 'bule')}!`,
    shotsLow: (n) => (n === 1 ? 'Ultima bulă!' : `Mai ai ${roCount(n, 'bulă', 'bule')}`),
    sinkSoon: 'Tavanul tremură: coboară după bula asta!',
    rowSoon: 'Încă o greșeală și vine un rând nou!',
    near: 'Bulele sunt aproape de linie!',
    pondClear: 'Iaz golit!',
    earned: 'Cinci la rând: ai primit o bulă-pensulă!',
    thanks: 'Licuricii îți mulțumesc: au luat cu ei bulele de jos!',
    breath: 'O groază dintr-o suflare: Oac păstrează un suflu lung pe frunză! Atinge frunza (sau apasă E) când vrei să-l sufli.',
    loaded: (n, takes) => `${n === 1 ? 'Suflul lung e gata' : 'Două sufluri s-au unit într-unul mare'}: ar lua ${bule(takes)}. Țintește și suflă.`,
    putBack: 'Suflul lung stă din nou pe frunză.',
    swept: (n, d) => `Suflul lung a luat ${bule(n)}${d ? (d === 1 ? ' și a mai căzut una' : ` și au mai căzut ${roCount(d, 'bulă', 'bule')}`) : ''}!`,
    breathCard: { title: 'Suflul lung', how: (n) => [`Cel puțin ${roCount(n, 'bulă', 'bule')} dintr-o suflare: un suflu lung pe frunză`, 'Atinge frunza: Oac ia suflul și îl suflă prin ciorchine', 'Două sufluri: încă o atingere și se unesc'] },
    call: {
      breath: 'Suflu lung!', swept: (n) => `${n} dintr-o suflare!`,
      fly: (n) => (n === 1 ? 'Licurici liber!' : `${n} licurici!`),
      drop: (n) => `Cad ${n}!`,
      low: (n) => (n === 1 ? 'Ultima bulă!' : `Încă ${n}`),
      sinkSoon: 'Coboară!', rowSoon: 'Vine un rând!', near: 'Atenție!', pondClear: (n) => `Iazul ${n} golit!`, chance: 'Încă o șansă!', earned: 'Bulă-pensulă!', thanks: 'Mulțumim!',
    },
    lost: {
      shots: { title: 'Ai rămas fără bule', hint: 'Caută bulele care țin altele: când pocnesc, tot ce atârnă de ele cade dintr-o suflare.' },
      line: { title: 'Bulele au ajuns la Oac', hint: 'Pocnește mai întâi bulele de jos și nu lăsa bule rătăcite sub ciorchine.' },
    },
    power: { double: { name: 'Puncte duble' }, slow: { name: 'Rânduri rare' }, hints: { name: 'Linie lungă' } },
    boost: {
      ...shell.ro.boost,
      hints: { name: 'Linie lungă', about: 'Vezi tot drumul bulei, toată runda.' },
      slow: { name: 'Rânduri rare', about: 'La început rândurile noi vin mai rar.' },
      double: { name: 'Puncte duble', about: 'Puncte duble la primele 20 de bule.' },
      chance: { name: 'Încă o șansă', about: 'Prima trecere peste linie e iertată.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Frunza lui Oac', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Combo' },
    boardLabel: ({ left, shots, flies, fliesGoal, cur, next, score, paused, breaths, loaded }) =>
      `Bulele${paused ? ', în pauză' : ''}. ${left === 1 ? 'A rămas o bulă' : `Au rămas ${roCount(left, 'bulă', 'bule')}`} în ciorchine.${shots === null ? '' : ` Mai ai ${shots === 1 ? 'o bulă' : roCount(shots, 'bulă', 'bule')} de suflat.`}`
      + `${fliesGoal ? ` Licurici eliberați: ${flies} din ${fliesGoal}.` : flies ? ` Licurici eliberați: ${flies}.` : ''} Oac ține: ${loaded ? STRINGS.ro.bubble[12] : ''}${loaded && shots !== 0 ? ', apoi ' : ''}${loaded && shots === 0 ? '' : STRINGS.ro.bubble[cur]}.${breaths ? ` Sufluri lungi: ${breaths}, cu tasta E.` : ''}${loaded && shots === 0 ? '' : ` Urmează: ${STRINGS.ro.bubble[next]}.`} Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'Bubbles',
    difficulty: {
      calm: { name: 'Calm', about: 'Three colours at first and the bubble’s whole way shown. A new row comes rarely.' },
      classic: { name: 'Classic', about: 'Four colours, stones in the bunch and the line shown up to the first wall.' },
      turbo: { name: 'Turbo', about: 'Five colours, a short line and new rows that come quickly.' },
    },
    goal: (g, n) => (g.kind === 'flies' ? `Free ${enCount(g.n, 'firefly', 'fireflies')}.` : g.kind === 'score' ? `Score ${enCount(g.n, 'point', 'points')}.` : `Pop every bubble: ${enCount(n, 'bubble', 'bubbles')}.`),
    goalShort: { clear: 'Bubbles', flies: 'Fireflies', score: 'Points' },
    shotsLine: (n) => `You have ${enCount(n, 'bubble', 'bubbles')} to blow.`,
    sinks: (n) => `The ceiling comes down a row every ${enCount(n, 'bubble blown', 'bubbles blown')}.`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starShots: (n) => `Finish with at least ${enCount(n, 'bubble', 'bubbles')} to spare`,
    controlsKeys: 'Left and right arrows (or A and D) or the mouse aim. Space blows the bubble, S swaps it with the one that waits, P pauses.',
    controlsTouch: 'Slide a finger to aim and lift it: Oac blows the bubble. Tap the waiting bubble to swap the two.',
    breathBy: { touch: (n) => `${n} bubbles in one breath leave a long one: tap the leaf on the left to take it.`, keys: (n) => `${n} bubbles in one breath leave a long one: E or B takes it.` },
    shots: 'bubbles to blow',
    misses: 'misses until a new row',
    freed: (flies, of) => `Fireflies: ${flies}/${of}`,
    bubble: ['', 'red heart', 'blue drop', 'yellow star', 'green leaf', 'purple ring', 'orange moon', 'rainbow bubble', 'stone', 'splash bubble', 'firefly', 'paint bubble', 'the long breath'],
    flyFree: (n) => (n === 1 ? 'A firefly is free!' : `${n} fireflies are free!`),
    bigDrop: (n) => `${enCount(n, 'bubble', 'bubbles')} fell!`,
    shotsLow: (n) => (n === 1 ? 'Last bubble!' : `${enCount(n, 'bubble', 'bubbles')} left`),
    sinkSoon: 'The ceiling trembles: it comes down after this bubble!',
    rowSoon: 'One more miss and a new row comes in!',
    near: 'The bubbles are close to the line!',
    pondClear: 'Pond cleared!',
    earned: 'Five in a row: you have a paint bubble!',
    thanks: 'The fireflies thank you: they took the lowest bubbles away!',
    breath: 'What a lot in one breath: Oac keeps a long breath on the leaf! Tap the leaf (or press E) when you want to blow it.',
    loaded: (n, takes) => `${n === 1 ? 'The long breath is ready' : 'Two breaths have joined into a big one'}: it would take ${enCount(takes, 'bubble', 'bubbles')}. Aim and blow.`,
    putBack: 'The long breath is back on the leaf.',
    swept: (n, d) => `The long breath took ${enCount(n, 'bubble', 'bubbles')}${d ? ` and ${d} more fell` : ''}!`,
    breathCard: { title: 'The long breath', how: (n) => [`${n} bubbles or more in one breath: a long breath on the leaf`, 'Tap the leaf: Oac takes it and blows it through the bunch', 'Two of them: one more tap and they join'] },
    call: {
      breath: 'Long breath!', swept: (n) => `${n} in one breath!`,
      fly: (n) => (n === 1 ? 'Firefly free!' : `${n} fireflies!`),
      drop: (n) => `${n} fell!`,
      low: (n) => (n === 1 ? 'Last bubble!' : `${n} left`),
      sinkSoon: 'Coming down!', rowSoon: 'New row soon!', near: 'Careful!', pondClear: (n) => `Pond ${n} cleared!`, chance: 'One more chance!', earned: 'Paint bubble!', thanks: 'Thank you!',
    },
    lost: {
      shots: { title: 'No bubbles left', hint: 'Look for the bubbles that hold others up: when they pop, all that hangs from them falls in one go.' },
      line: { title: 'The bubbles reached Oac', hint: 'Pop the lowest bubbles first, and leave no stray bubbles under the bunch.' },
    },
    power: { double: { name: 'Double points' }, slow: { name: 'Slower rows' }, hints: { name: 'Long line' } },
    boost: {
      ...shell.en.boost,
      hints: { name: 'Long line', about: 'See the bubble’s whole way, all run long.' },
      slow: { name: 'Slower rows', about: 'New rows come less often at the start.' },
      double: { name: 'Double points', about: 'Double points for the first 20 bubbles.' },
      chance: { name: 'One more chance', about: 'The first crossing of the line is forgiven.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Oac’s pad', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Combo' },
    boardLabel: ({ left, shots, flies, fliesGoal, cur, next, score, paused, breaths, loaded }) =>
      `Bubbles${paused ? ', paused' : ''}. ${enCount(left, 'bubble', 'bubbles')} left in the bunch.${shots === null ? '' : ` ${enCount(shots, 'bubble', 'bubbles')} left to blow.`}`
      + `${fliesGoal ? ` Fireflies freed: ${flies} of ${fliesGoal}.` : flies ? ` Fireflies freed: ${flies}.` : ''} Oac holds: ${loaded ? STRINGS.en.bubble[12] : ''}${loaded && shots !== 0 ? ', then ' : ''}${loaded && shots === 0 ? '' : STRINGS.en.bubble[cur]}.${breaths ? ` Long breaths: ${breaths}, with the E key.` : ''}${loaded && shots === 0 ? '' : ` Next: ${STRINGS.en.bubble[next]}.`} Score ${score}.`,
  },
};
