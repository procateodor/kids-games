import type { Locale } from '@poiana/shared';
import type { AchievementId } from './achievements';
import type { XpBonusKind } from './constants';
import type { LeagueTier, LeagueZone, RivalId } from './league';
import type { QuestKind } from './quests';
import type { GemGain } from './types';

/** Romanian counts from 20 up take „de” (20 de, 101 nu, 120 de). */
export const roDe = (n: number): string => {
  const r = n % 100;
  const said = n < 1000 ? String(n) : n.toLocaleString('ro-RO');
  return r >= 20 || (r === 0 && n > 0) ? `${said} de` : said;
};
/** English: the number alone, its thousands apart too. */
const enNum = (n: number): string => (n < 1000 ? String(n) : n.toLocaleString('en-GB'));

export interface GamificationStrings {
  /** Quest title for its target (playMs targets are given in milliseconds). */
  quest: Record<QuestKind, (target: number) => string>;
  achievement: Record<AchievementId, { name: string; goal: (threshold: number) => string }>;
  tierLabel: (tier: number) => string;
  league: Record<LeagueTier, string>;
  leagueName: (tier: LeagueTier) => string;
  zone: Record<LeagueZone, string>;
  rival: Record<RivalId, string>;
  you: string;
  xpBonus: Record<XpBonusKind, string>;
  gemSource: Record<GemGain['source'], string>;
  leagueOutcome: { promoted: (tier: string) => string; stayed: (tier: string) => string };
  hearts: { full: string; next: (minutes: number) => string; locked: string };
  streak: { days: (n: number) => string; freeze: string };
  dailyGoal: (goal: number) => string;
}

const ro: GamificationStrings = {
  quest: {
    xp: (n) => `Câștigă ${roDe(n)} XP`,
    perfectLevels: (n) => `Termină ${n} niveluri cu 3 stele`,
    wins: (n) => `Termină ${n} niveluri`,
    food: (n) => `Mănâncă ${roDe(n)} gustări în modul fără sfârșit`,
    powerUps: (n) => `Folosește ${n} puteri speciale`,
    playMs: (ms) => `Joacă ${Math.round(ms / 60_000)} minute`,
    combo: (n) => `Fă un combo ×${n}`,
    length: (n) => `Crește șarpele până la lungimea ${n}`,
    games: (n) => `Joacă ${n} jocuri diferite`,
    stars: (n) => `Ia ${roDe(n)} stele la niveluri`,
    newLevels: (n) => (n === 1 ? 'Termină un nivel nou' : `Termină ${n} niveluri noi`),
    replay: () => 'Câștigă din nou un nivel deja terminat',
    dress: () => 'Schimbă ceva la personajul tău',
  },
  achievement: {
    length: { name: 'Șarpe uriaș', goal: (n) => `Ajunge la lungimea ${n}` },
    levels: { name: 'Explorator', goal: (n) => (n === 1 ? 'Termină primul nivel' : `Termină ${roDe(n)} niveluri`) },
    perfect: { name: 'Trei stele', goal: (n) => (n === 1 ? 'Ia 3 stele la un nivel' : `Ia 3 stele la ${roDe(n)} niveluri`) },
    streak: { name: 'Flacără vie', goal: (n) => `Joacă ${roDe(n)} zile la rând` },
    xp: { name: 'Colecționar de XP', goal: (n) => `Adună ${roDe(n)} XP` },
    food: { name: 'Pofticios', goal: (n) => `Mănâncă ${roDe(n)} gustări` },
    powerUps: { name: 'Vrăjitor', goal: (n) => `Folosește ${roDe(n)} puteri speciale` },
    games: { name: 'Curios', goal: (n) => `Încearcă ${roDe(n)} jocuri diferite` },
    endless: { name: 'Fără oprire', goal: (n) => `Joacă fără sfârșit în ${roDe(n)} jocuri diferite` },
    combo: { name: 'Fulger', goal: (n) => `Fă un combo ×${n}` },
    stickers: { name: 'Lipici', goal: (n) => `Adună ${roDe(n)} abțibilduri în album` },
  },
  tierLabel: (t) => `Nivelul ${t}`,
  league: {
    bronze: 'Bronz', silver: 'Argint', gold: 'Aur', sapphire: 'Safir', ruby: 'Rubin',
    emerald: 'Smarald', amethyst: 'Ametist', pearl: 'Perlă', obsidian: 'Obsidian', diamond: 'Diamant',
  },
  leagueName: (t) => `Liga de ${ro.league[t]}`,
  zone: { promote: 'Urci în liga următoare', safe: 'Rămâi în ligă' },
  rival: {
    'vulpita-fulger': 'Vulpița Fulger',
    'melcul-turbo': 'Melcul Turbo',
    'ariciul-racheta': 'Ariciul Rachetă',
    'bufnita-ninja': 'Bufnița Ninja',
    'broscuta-saltareata': 'Broscuța Săltăreață',
    'ursul-somnoros': 'Ursul Somnoros',
    'veverita-zvapaiata': 'Veverița Zvăpăiată',
    'iepurasul-tornada': 'Iepurașul Tornadă',
    'pinguinul-patinator': 'Pinguinul Patinator',
    'testoasa-supersonica': 'Țestoasa Supersonică',
    'caprita-cascadoare': 'Căprița Cascadoare',
    'lupul-zambaret': 'Lupul Zâmbăreț',
    'ratusca-pirat': 'Rățușca Pirat',
    'cameleonul-curcubeu': 'Cameleonul Curcubeu',
    'soricelul-astronaut': 'Șoricelul Astronaut',
    'delfinul-dansator': 'Delfinul Dansator',
    'buburuza-glont': 'Buburuza Săgeată',
    'leul-lenes': 'Leul Leneș',
    'pisica-pixel': 'Pisica Pixel',
    'bursucul-busola': 'Bursucul Busolă',
    'papagalul-poet': 'Papagalul Poet',
    'crocodilul-cuminte': 'Crocodilul Cuminte',
    'albina-zumzet': 'Albina Zumzet',
    'vidra-vijelie': 'Vidra Vijelie',
  },
  you: 'Tu',
  xpBonus: { perfect: 'Nivel perfect', firstClear: 'Prima reușită' },
  gemSource: { level: 'Nivel terminat', streakMilestone: 'Serie de zile', achievement: 'Medalie nouă', quest: 'Cufăr', league: 'Ai urcat în ligă' },
  leagueOutcome: {
    promoted: (t) => `Bravo! Ai urcat în Liga de ${t}!`,
    stayed: (t) => `Rămâi în Liga de ${t}. Începe o săptămână nouă!`,
  },
  hearts: { full: 'Inimi pline', next: (m) => `Următoarea inimă în ${m} min`, locked: 'Nu mai ai inimi. Exersează în modul fără sfârșit sau așteaptă puțin.' },
  streak: { days: (n) => (n === 1 ? '1 zi' : `${roDe(n)} zile`), freeze: 'Scut pentru serie' },
  dailyGoal: (g) => `Obiectiv zilnic: ${roDe(g)} XP`,
};

const en: GamificationStrings = {
  quest: {
    xp: (n) => `Earn ${n} XP`,
    perfectLevels: (n) => `Finish ${n} levels with 3 stars`,
    wins: (n) => `Finish ${n} levels`,
    food: (n) => `Eat ${n} snacks in endless mode`,
    powerUps: (n) => `Use ${n} power-ups`,
    playMs: (ms) => `Play for ${Math.round(ms / 60_000)} minutes`,
    combo: (n) => `Reach a ×${n} combo`,
    length: (n) => `Grow the snake to length ${n}`,
    games: (n) => `Play ${n} different games`,
    stars: (n) => `Get ${n} stars in levels`,
    newLevels: (n) => (n === 1 ? 'Finish a new level' : `Finish ${n} new levels`),
    replay: () => 'Win a finished level once more',
    dress: () => 'Change something on your character',
  },
  achievement: {
    length: { name: 'Giant snake', goal: (n) => `Reach length ${n}` },
    levels: { name: 'Explorer', goal: (n) => (n === 1 ? 'Finish your first level' : `Finish ${enNum(n)} levels`) },
    perfect: { name: 'Three stars', goal: (n) => (n === 1 ? 'Get 3 stars on a level' : `Get 3 stars on ${enNum(n)} levels`) },
    streak: { name: 'Keep the flame', goal: (n) => `Play ${n} days in a row` },
    xp: { name: 'XP collector', goal: (n) => `Collect ${enNum(n)} XP` },
    food: { name: 'Big appetite', goal: (n) => `Eat ${enNum(n)} snacks` },
    powerUps: { name: 'Wizard', goal: (n) => `Use ${enNum(n)} power-ups` },
    games: { name: 'Curious', goal: (n) => `Try ${n} different games` },
    endless: { name: 'Non-stop', goal: (n) => `Play the endless mode of ${n} different games` },
    combo: { name: 'Lightning', goal: (n) => `Reach a ×${n} combo` },
    stickers: { name: 'Sticker fan', goal: (n) => `Gather ${n} stickers in the album` },
  },
  tierLabel: (t) => `Level ${t}`,
  league: {
    bronze: 'Bronze', silver: 'Silver', gold: 'Gold', sapphire: 'Sapphire', ruby: 'Ruby',
    emerald: 'Emerald', amethyst: 'Amethyst', pearl: 'Pearl', obsidian: 'Obsidian', diamond: 'Diamond',
  },
  leagueName: (t) => `${en.league[t]} League`,
  zone: { promote: 'Promotion zone', safe: 'You stay in the league' },
  rival: {
    'vulpita-fulger': 'Lightning Fox',
    'melcul-turbo': 'Turbo Snail',
    'ariciul-racheta': 'Rocket Hedgehog',
    'bufnita-ninja': 'Ninja Owl',
    'broscuta-saltareata': 'Bouncy Frog',
    'ursul-somnoros': 'Sleepy Bear',
    'veverita-zvapaiata': 'Zippy Squirrel',
    'iepurasul-tornada': 'Tornado Bunny',
    'pinguinul-patinator': 'Skating Penguin',
    'testoasa-supersonica': 'Supersonic Turtle',
    'caprita-cascadoare': 'Stunt Goat',
    'lupul-zambaret': 'Grinning Wolf',
    'ratusca-pirat': 'Pirate Duckling',
    'cameleonul-curcubeu': 'Rainbow Chameleon',
    'soricelul-astronaut': 'Astronaut Mouse',
    'delfinul-dansator': 'Dancing Dolphin',
    'buburuza-glont': 'Speedy Ladybug',
    'leul-lenes': 'Lazy Lion',
    'pisica-pixel': 'Pixel Cat',
    'bursucul-busola': 'Compass Badger',
    'papagalul-poet': 'Poet Parrot',
    'crocodilul-cuminte': 'Polite Crocodile',
    'albina-zumzet': 'Buzzy Bee',
    'vidra-vijelie': 'Whirlwind Otter',
  },
  you: 'You',
  xpBonus: { perfect: 'Perfect level', firstClear: 'First clear' },
  gemSource: { level: 'Level finished', streakMilestone: 'Streak milestone', achievement: 'New medal', quest: 'Chest', league: 'League promotion' },
  leagueOutcome: {
    promoted: (t) => `Well done! You moved up to the ${t} League!`,
    stayed: (t) => `You stay in the ${t} League. A new week begins!`,
  },
  hearts: { full: 'Hearts full', next: (m) => `Next heart in ${m} min`, locked: 'Out of hearts. Practise in endless mode or wait a little.' },
  streak: { days: (n) => (n === 1 ? '1 day' : `${n} days`), freeze: 'Streak shield' },
  dailyGoal: (g) => `Daily goal: ${g} XP`,
};

export const gamificationStrings: Record<Locale, GamificationStrings> = { ro, en };
