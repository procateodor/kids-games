import type { Locale } from '@poiana/shared';
import { enCount, roCount } from '@/games/kit/strings';
import { ACHIEVEMENTS, gamificationStrings, type AchievementId, type GamificationData, type Material } from '@/platform/gamification';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import { askOf, featAsks, type MedalView } from './steps';

interface MedalWords {
  title: string;
  /** What it is made of, after its name: „Șarpele, de aur”. */
  made: Record<Material, string>;
  /** What a step of a game's medal asks, and what the child did for it. */
  first: string; levels(n: number): string; allLevels: string; allStars: string;
  didFirst: string; didEndless: string; didLevels(n: number): string; didAll: string; didStars: string;
  /** For a screen reader: a place on the shelf, won or empty. */
  here(name: string, made: string): string; empty(name: string, ask: string): string;
  /** A step in the medal's row: won, or what it asks. */
  steps: string; stepWon(made: string): string; stepAsks(made: string, ask: string): string;
  games: string; feats: string;
  next: string; nextIs(made: string): string; play(game: string): string; album: string;
  whole: string; old: string;
  wear: string; takeOff: string; worn: string; turn: string; say: string; close: string;
  won(name: string, made: string): string; wonMore(name: string, made: string, more: number): string; fresh: string; freshMany: string; pill: string;
  news(n: number): string; today: string;
  before(n: number): string; beforeLead(n: number): string; see: string; ok: string;
}

export const MEDAL_WORDS: Record<Locale, MedalWords> = {
  ro: {
    title: 'Medaliile tale',
    made: { leaf: 'din frunze', wood: 'din lemn', silver: 'de argint', gold: 'de aur', crystal: 'de cristal' },
    first: 'Câștigă primul nivel', levels: (n) => `Termină ${roCount(n, 'nivel', 'niveluri')}`, allLevels: 'Termină toate nivelurile', allStars: 'Ia toate stelele',
    didFirst: 'Ai câștigat primul nivel', didEndless: 'Ai jucat fără sfârșit', didLevels: (n) => `Ai terminat ${roCount(n, 'nivel', 'niveluri')}`, didAll: 'Ai terminat toate nivelurile', didStars: 'Ai luat toate stelele',
    here: (name, made) => `${name}, medalie ${made}`, empty: (name, ask) => `${name}, loc gol. ${ask}`,
    steps: 'Cum crește medalia', stepWon: (made) => `${made}: e a ta`, stepAsks: (made, ask) => `${made}: ${ask}`,
    games: 'Medaliile jocurilor', feats: 'Medaliile poienii',
    next: 'Cea mai aproape', nextIs: (made) => `Urmează: ${made}`, play: (game) => `Joacă ${game}`, album: 'Vezi albumul',
    whole: 'E cea mai prețioasă dintre toate!', old: 'O medalie de altădată. Rămâne a ta.',
    wear: 'Poartă medalia', takeOff: 'Dă jos medalia', worn: 'O porți pe cartonașul tău și în clasament.', turn: 'Învârte medalia', say: 'Ascultă', close: 'Închide',
    won: (name, made) => `Medalie nouă: ${name}, ${made}`, wonMore: (name, made, more) => `Medalii noi: ${name}, ${made}, și încă ${more === 1 ? 'una' : more}`,
    fresh: 'Medalie nouă!', freshMany: 'Medalii noi!', pill: 'Medalie nouă',
    news: (n) => (n === 1 ? 'O medalie nouă' : `${roCount(n, 'medalie nouă', 'medalii noi')}`), today: 'Medaliile de azi',
    before: (n) => (n === 1 ? 'Ai deja o medalie!' : `Ai deja ${roCount(n, 'medalie', 'medalii')}!`), beforeLead: (n) => `${n === 1 ? 'Ai câștigat-o' : 'Le-ai câștigat'} jucând până acum. Te așteaptă pe raftul tău.`, see: 'Vezi medaliile', ok: 'Bine!',
  },
  en: {
    title: 'Your medals',
    made: { leaf: 'made of leaves', wood: 'made of wood', silver: 'made of silver', gold: 'made of gold', crystal: 'made of crystal' },
    first: 'Win your first level', levels: (n) => `Finish ${enCount(n, 'level', 'levels')}`, allLevels: 'Finish every level', allStars: 'Get every star',
    didFirst: 'You won your first level', didEndless: 'You played the endless mode', didLevels: (n) => `You finished ${enCount(n, 'level', 'levels')}`, didAll: 'You finished every level', didStars: 'You got every star',
    here: (name, made) => `${name}, a medal ${made}`, empty: (name, ask) => `${name}, empty place. ${ask}`,
    steps: 'How the medal grows', stepWon: (made) => `${made}: it is yours`, stepAsks: (made, ask) => `${made}: ${ask}`,
    games: 'The games’ medals', feats: 'The meadow’s medals',
    next: 'The nearest one', nextIs: (made) => `Next: ${made}`, play: (game) => `Play ${game}`, album: 'See the album',
    whole: 'The most precious of them all!', old: 'A medal from before. It stays yours.',
    wear: 'Wear the medal', takeOff: 'Take the medal off', worn: 'You wear it on your card and in the league.', turn: 'Spin the medal', say: 'Listen', close: 'Close',
    won: (name, made) => `New medal: ${name}, ${made}`, wonMore: (name, made, more) => `New medals: ${name}, ${made}, and ${more} more`,
    fresh: 'New medal!', freshMany: 'New medals!', pill: 'New medal',
    news: (n) => enCount(n, 'new medal', 'new medals'), today: 'Today’s medals',
    before: (n) => (n === 1 ? 'You already have a medal!' : `You already have ${n} medals!`), beforeLead: (n) => (n === 1 ? 'You won it by playing until now. It is on your shelf.' : 'You won them by playing until now. They are on your shelf.'), see: 'See the medals', ok: 'OK!',
  },
};

export const nameOf = (m: MedalView, locale: Locale): string => m.game?.title[locale] ?? gamificationStrings[locale].achievement[m.feat!].name;

/** What a step of the medal asks for. */
export function askFor(m: MedalView, made: Material, locale: Locale): string {
  const w = MEDAL_WORDS[locale];
  if (!m.game) return gamificationStrings[locale].achievement[m.feat!].goal(featAsks(ACHIEVEMENTS.find((a) => a.id === m.feat)!, made));
  const { of, count } = askOf(m.game, made);
  return count === 'play' ? w.first : count === 'stars' ? w.allStars : of === m.game.levelCount ? w.allLevels : w.levels(of);
}

/** What the child did for the medal as it stands: „Ai terminat 24 de niveluri”. */
export function didFor(m: MedalView, data: GamificationData, locale: Locale): string {
  const w = MEDAL_WORDS[locale];
  if (!m.game) return GAMES_STRINGS[locale].achievements.top[m.feat as AchievementId](ACHIEVEMENTS.find((a) => a.id === m.feat)!.value(data));
  const { of, count } = askOf(m.game, m.made!);
  if (count === 'play') return Object.values(data.games[m.id]?.levels ?? {}).some((l) => l.completed) ? w.didFirst : w.didEndless;
  return count === 'stars' ? w.didStars : of === m.game.levelCount ? w.didAll : w.didLevels(of);
}

/** The day as it is said: „12 ianuarie”, with its year once that has gone by. */
export function dayText(day: string, now: number, locale: Locale): string {
  const at = new Date(`${day}T12:00`);
  return at.toLocaleDateString(locale === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long', ...(at.getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }) });
}
