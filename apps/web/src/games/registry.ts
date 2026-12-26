/**
 * The games (D-143): one entry per game, and everything that lists games reads it (the hub, the search, the landing's
 * grid, the routes). An entry is light on purpose: the landing imports this file for its first paint, so it holds a
 * game's name and a few facts (its icon is in `icons.tsx`, which only the lists that draw it import, D-201), and reaches the game itself (engine, levels, renderer) only through `load()`,
 * which is a chunk of its own. Adding a game is one entry here plus its folder (docs/adding-a-game.md).
 */
import type { Friend } from './kit/friend/types';
import type { ComponentType } from 'react';
import type { CharacterId, Pose, Tone } from '@poiana/ui';
import type { UnitLayout } from '@/platform/gamification';
import type { Difficulty, GameProps, Locale, Text } from './kit/types';
import { BLOCKS_LEVEL_COUNT } from './blocks/count';
import { HILLS_LEVEL_COUNT } from './hills/count';
import { CLOUD_LEVEL_COUNT } from './cloud/count';
import { HIGHWAY_LEVEL_COUNT } from './highway/count';
import { JET_LEVEL_COUNT } from './jet/count';
import { PAIRS_LEVEL_COUNT } from './pairs/count';
import { ROCKET_LEVEL_COUNT } from './rocket/count';
import { RUNNER_LEVEL_COUNT } from './runner/count';
import { SNAKE_LEVEL_COUNT } from './snake/count';
import { SORT_LEVEL_COUNT } from './sort/count';
import { BRICKS_LEVEL_COUNT } from './bricks/count';
import { MOLES_LEVEL_COUNT } from './moles/count';
import { CATCH_LEVEL_COUNT } from './catch/count';
import { MATCH_LEVEL_COUNT } from './match/count';
import { STACK_LEVEL_COUNT } from './stack/count';
import { BUBBLES_LEVEL_COUNT } from './bubbles/count';
import { CARE_LEVEL_COUNT } from './care/count';
import { TIDY_LEVEL_COUNT } from './tidy/count';
import { QUIZ_LEVEL_COUNT } from './quiz/count';
import { GUARDIANS_LEVEL_COUNT } from './guardians/count';
import { ARENA_LEVEL_COUNT } from './arena/count';
import { SPLASH_LEVEL_COUNT } from './splash/count';
import { HEROES_LEVEL_COUNT } from './heroes/count';
import { HOWMANY_LEVEL_COUNT } from './howmany/count';
import { PIECES_LEVEL_COUNT } from './pieces/count';
import { SNAP_LEVEL_COUNT } from './snap/count';
import { WORDS_LEVEL_COUNT } from './words/count';

export { GAMES_PATH, LEAGUE_PATH, PROFILE_PATH, QUESTS_PATH, gamePath, playEndlessPath, playLevelPath } from './paths';

/** What the hub's filters know of a game. */
export type AgeBand = '3-6' | '7-10';
export type Domain = 'logic' | 'math' | 'reading' | 'nature';
/** How a game is played: a path of levels, an endless run. */
export type PlayStyle = 'levels' | 'endless';
export interface GameFacets { ages: readonly AgeBand[]; domains: readonly Domain[]; modes: readonly PlayStyle[] }

/** A game as the lists see it. Nothing here may import an engine, a level list or a renderer. */
export interface GameMeta {
  /** The id its progress is stored under; it never changes once children have records. */
  id: string;
  /** Its segment of the address: `/jocuri/<slug>/`, `/joaca/<slug>/…`. */
  slug: string;
  title: Text;
  /** A sentence about it, on the landing's card. */
  tagline: Text;
  /** More words the search finds it by, without diacritics (its names are added). */
  keywords: readonly string[];
  /** How many adventure levels it has (pinned to the real list by the game's tests). */
  levelCount: number;
  facets: GameFacets;
  /** Its card on the landing: the scene behind its host (a key of `SCENES` in screens/Landing/scenes.tsx), who stands on it and the picture's tint (full class names, light and dark). */
  landing: { scene: string; host: { who: CharacterId; pose: 'idle' | 'wave' | 'point' | 'think' | 'talk' }; tint: string };
  /** A gentle game, as its module says (`GameModule.gentle`): its levels open with no hearts left, and the hub offers them then. */
  gentle?: true;
  /** The key of its page's description in the shell catalogue (`seo.*`), read by scripts/write-static-pages.mjs. */
  seoDescription: string;
  /** The game itself, in its own chunk. */
  load(): Promise<GameModule>;
}

/** A level as the path and the guide show it. */
export interface LevelSummary {
  id: string;
  unit: number;
  /** 1-based within the unit. */
  index: number;
  boss: boolean;
  title: Text;
  /** The goal in a line. */
  goal: Text;
}

/** A friend standing at a turn of a unit's path. */
export interface PathFriend { who: CharacterId; pose: Pose }

/** A unit of the adventure: its number, name, a line about it, its colour and the two friends beside its path. */
export interface UnitSummary {
  unit: number;
  title: Text;
  about: Text;
  tone: Tone;
  friends: readonly [PathFriend, PathFriend];
}

/** The heavy part of a game: what its page and its play screen need. */
export interface GameModule {
  /** The game on the whole screen. */
  Game: ComponentType<GameProps>;
  /** The adventure's levels in play order, and its units. */
  levels: readonly LevelSummary[];
  units: readonly UnitSummary[];
  /** The same adventure as the gamification layer sees it: which level opens which. */
  layout: readonly UnitLayout[];
  /**
   * The endless mode: a line about it and its difficulties with their names and what each changes. A game made of
   * levels only has none (D-193): its page shows no endless card and no best score, and its facets say `levels` alone.
   */
  endless?: { about: Text; difficulties: ReadonlyArray<{ id: Difficulty; name: Text; about: Text }> };
  /**
   * A gentle game (D-193): none of its levels can be lost, so a level costs no heart, and its levels open with no
   * hearts left too (the hearts are every game's, and a small child's game does not wait for an older one's).
   */
  gentle?: boolean;
  /** A level lost begins with a little help the next time (kit/help.ts, D-206): the game takes `help` from its props. `more`: in a game
   *  of chances it goes on growing for the few who need it, up to `MOST_HELP` (D-274), until the level is won for the first time.
   *  `new`: as `more`, and a level won once takes no help at all (D-275). */
  eases?: boolean | 'more' | 'new';
  /** What the friend who helps knows of this game (D-274, kit/friend/types.ts): a file of its own, asked for once the game stands. */
  friend?: () => Promise<{ FRIEND: Friend }>;
  /**
   * The game's own corner of its page (D-194): where a game with heroes, gear or a shop shows them, between its
   * progress and its path. It reads and keeps the game's save (`kit/save.ts`). Only a game that has such things has one.
   * It loads with the page, not with the game: a level is played without it.
   */
  camp?: () => Promise<ComponentType<{ locale: Locale }>>;
}

/** Every game, in the order the lists show them. The first is the one the landing's facts name. */
export const GAMES: readonly GameMeta[] = [
  {
    id: 'sarpele',
    slug: 'sarpele',
    title: { ro: 'Șarpele', en: 'Snake' },
    tagline: {
      ro: 'Mănâncă mere, crește și ocolește zidurile, nivel cu nivel sau fără sfârșit.',
      en: 'Eat apples, grow and steer round the walls, level by level or endlessly.',
    },
    keywords: ['sarpe', 'snake'],
    levelCount: SNAKE_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'sarpele', host: { who: 'tup', pose: 'point' }, tint: 'bg-green-100 dark:bg-night-800' },
    seoDescription: 'seo.snakeDescription',
    load: () => import('./snake').then((m) => m.snakeModule),
  },
  {
    // the Highway (D-144): lanes of traffic to steer through, carrots to gather
    id: 'autostrada',
    slug: 'autostrada',
    title: { ro: 'Autostrada', en: 'Highway' },
    tagline: {
      ro: 'Schimbă banda, ocolește mașinile și adună morcovi, drum cu drum sau fără sfârșit.',
      en: 'Change lane, steer round the traffic and gather carrots, road by road or endlessly.',
    },
    keywords: ['masina', 'masini', 'drum', 'sosea', 'car', 'cars', 'road', 'highway', 'morcov', 'carrot'],
    levelCount: HIGHWAY_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'autostrada', host: { who: 'tup', pose: 'wave' }, tint: 'bg-blue-100 dark:bg-night-800' },
    seoDescription: 'seo.highwayDescription',
    load: () => import('./highway').then((m) => m.highwayModule),
  },
  {
    // the Rocket (D-145): two thrusters, each fired on its own, through rocks and burrs to a landing
    id: 'racheta',
    slug: 'racheta',
    title: { ro: 'Racheta', en: 'Rocket' },
    tagline: {
      ro: 'Pornește cele două motoare, pe rând sau împreună, zboară printre stânci și aterizează lin.',
      en: 'Fire the two thrusters, one at a time or together, fly between the rocks and land gently.',
    },
    keywords: ['racheta', 'rocket', 'zbor', 'zboara', 'fly', 'flight', 'motor', 'motoare', 'thruster', 'licurici', 'firefly', 'aterizare', 'landing', 'spatiu', 'space'],
    levelCount: ROCKET_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'racheta', host: { who: 'tup', pose: 'think' }, tint: 'bg-purple-100 dark:bg-night-800' },
    seoDescription: 'seo.rocketDescription',
    load: () => import('./rocket').then((m) => m.rocketModule),
  },
  {
    // the Hills (D-146): a car on sprung wheels, two pedals, hills and jumps to a finish line
    id: 'dealuri',
    slug: 'dealuri',
    title: { ro: 'Dealuri', en: 'Hills' },
    tagline: {
      ro: 'Apasă gazul și frâna, urcă dealurile, sari peste trambuline și nu te răsturna.',
      en: 'Work the gas and the brake, climb the hills, jump the ramps and stay on your wheels.',
    },
    keywords: ['deal', 'dealuri', 'hill', 'hills', 'masina', 'car', 'condus', 'drive', 'driving', 'gaz', 'frana', 'saritura', 'sarituri', 'jump', 'trambulina', 'ramp', 'ghinda', 'ghinde', 'acorn', 'munte', 'mountain'],
    levelCount: HILLS_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'dealuri', host: { who: 'tup', pose: 'talk' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.hillsDescription',
    load: () => import('./hills').then((m) => m.hillsModule),
  },
  {
    // the Jet Car (D-153): a car with two thrusters that glides across a road, through gates and round rocks. It is
    // Martinel's game, for the older children (7–10): each thruster pushes away from its own side
    id: 'bolidul',
    slug: 'bolidul',
    title: { ro: 'Bolidul', en: 'Jet Car' },
    tagline: {
      ro: 'Mașina lui Martinel are două motoare: cel din stânga o împinge spre dreapta. Treci prin porți și adună căpșuni.',
      en: 'Martinel’s car has two thrusters: the left one pushes it to the right. Drive through the gates and gather strawberries.',
    },
    keywords: ['bolid', 'bolidul', 'jet', 'masina', 'car', 'motor', 'motoare', 'propulsor', 'propulsoare', 'thruster', 'poarta', 'porti', 'gate', 'gates', 'slalom', 'capsuna', 'capsuni', 'strawberry', 'drum', 'road', 'cursa', 'race'],
    levelCount: JET_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'bolidul', host: { who: 'martinel', pose: 'point' }, tint: 'bg-red-50 dark:bg-night-800' },
    seoDescription: 'seo.jetDescription',
    load: () => import('./jet').then((m) => m.jetModule),
  },
  {
    // the Little Cloud (D-154): one button; Nori sinks, a puff lifts him, the way leads between trees and boughs
    id: 'norisor',
    slug: 'norisor',
    title: { ro: 'Norișor', en: 'Little Cloud' },
    tagline: {
      ro: 'Atinge și Nori urcă, altfel coboară. Zboară printre copaci și adună picături de ploaie.',
      en: 'Tap and Nori climbs, or else he sinks. Fly between the trees and gather raindrops.',
    },
    keywords: ['nor', 'nori', 'norisor', 'cloud', 'zbor', 'zboara', 'fly', 'flight', 'cer', 'sky', 'copac', 'copaci', 'tree', 'trees', 'picatura', 'picaturi', 'raindrop', 'ploaie', 'rain', 'furtuna', 'storm'],
    levelCount: CLOUD_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'norisor', host: { who: 'nori', pose: 'wave' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.cloudDescription',
    load: () => import('./cloud').then((m) => m.cloudModule),
  },
  {
    // Pairs (D-163): cards face down on a meadow, turned two at a time; the whole cast on their faces, then each friend with their thing
    id: 'perechile',
    slug: 'perechile',
    title: { ro: 'Perechile', en: 'Pairs' },
    tagline: {
      ro: 'Întoarce câte două cărți, ține minte unde stă fiecare prieten și găsește toate perechile.',
      en: 'Turn two cards at a time, remember where each friend is and find every pair.',
    },
    keywords: ['pereche', 'perechi', 'perechile', 'pair', 'pairs', 'memorie', 'memory', 'carte', 'carti', 'card', 'cards', 'potrivire', 'potriveste', 'match', 'matching', 'prieteni', 'friends', 'mimi'],
    levelCount: PAIRS_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'perechile', host: { who: 'mimi', pose: 'wave' }, tint: 'bg-pink-50 dark:bg-night-800' },
    seoDescription: 'seo.pairsDescription',
    load: () => import('./pairs').then((m) => m.pairsModule),
  },
  {
    // the Dash (D-165, drawn flat since D-167): a friend runs a meadow path on three lanes, changing lane, jumping and sliding
    id: 'goana',
    slug: 'goana',
    title: { ro: 'Goana', en: 'The Dash' },
    tagline: {
      ro: 'Alege cine aleargă, schimbă banda, sari peste bușteni și alunecă pe sub crengi, pe poteca din poiană.',
      en: 'Pick who runs, change lane, jump the logs and slide under the boughs, along the meadow path.',
    },
    keywords: ['goana', 'alergare', 'alearga', 'fuga', 'run', 'runner', 'dash', 'poteca', 'path', 'banda', 'benzi', 'lane', 'lanes', 'saritura', 'sari', 'jump', 'aluneca', 'slide', 'bustean', 'log', 'morcov', 'carrot', 'ghinda', 'acorn'],
    levelCount: RUNNER_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'goana', host: { who: 'tup', pose: 'wave' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.runnerDescription',
    load: () => import('./runner').then((m) => m.runnerModule),
  },
  {
    // Patches (D-164): a block puzzle on Ilinca's garden plot; three patches at a time, a full row or column blooms and is picked
    id: 'peticele',
    slug: 'peticele',
    title: { ro: 'Peticele', en: 'Patches' },
    tagline: {
      ro: 'Trage peticele de răsaduri pe grădina Ilincăi. Un rând sau o coloană plină înflorește și se culege.',
      en: 'Drag the patches of seedlings onto Ilinca’s garden. A full row or column blooms and is picked.',
    },
    keywords: ['petic', 'petice', 'peticele', 'patch', 'patches', 'gradina', 'garden', 'rasad', 'rasaduri', 'seedling', 'strat', 'straturi', 'bed', 'beds', 'rand', 'randuri', 'row', 'rows', 'buruiana', 'buruieni', 'weed', 'weeds', 'puzzle', 'blocuri', 'block', 'blocks'],
    levelCount: BLOCKS_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'peticele', host: { who: 'ilinca', pose: 'point' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.blocksDescription',
    load: () => import('./blocks').then((m) => m.blocksModule),
  },
  {
    // the Baskets (D-166): a sorting puzzle; the glade's treats lie mixed in baskets, and each full basket is a friend's
    id: 'cosurile',
    slug: 'cosurile',
    title: { ro: 'Coșurile', en: 'The Baskets' },
    tagline: {
      ro: 'Mută bunătățile din coș în coș până când fiecare prieten are un coș plin cu ce-i place lui.',
      en: 'Move the treats from basket to basket until every friend has a basket full of their favourite.',
    },
    keywords: ['cos', 'cosuri', 'cosurile', 'basket', 'baskets', 'sortare', 'sorteaza', 'sort', 'sorting', 'puzzle', 'logica', 'logic', 'morcov', 'carrot', 'miere', 'honey', 'frunza', 'leaf', 'nufar', 'lily', 'capsuna', 'strawberry', 'oac'],
    levelCount: SORT_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'cosurile', host: { who: 'oac', pose: 'point' }, tint: 'bg-purple-50 dark:bg-night-800' },
    seoDescription: 'seo.sortDescription',
    load: () => import('./sort').then((m) => m.sortModule),
  },
  {
    // the Wall (D-184): a ball, a paddle and a wall of toy blocks; the first game on the kit's session (D-183)
    id: 'zidul',
    slug: 'zidul',
    title: { ro: 'Zidul', en: 'The Wall' },
    tagline: {
      ro: 'Ține mingea în joc cu paleta și dărâmă zidul de cuburi. Prinde cadourile și bănuții care cad.',
      en: 'Keep the ball in play with the paddle and bring down the wall of blocks. Catch the gifts and coins that fall.',
    },
    keywords: ['zid', 'zidul', 'wall', 'cub', 'cuburi', 'block', 'blocks', 'caramida', 'caramizi', 'brick', 'bricks', 'minge', 'ball', 'paleta', 'paddle', 'breakout', 'arcade', 'sparge', 'break', 'cadou', 'gift', 'combo'],
    levelCount: BRICKS_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'zidul', host: { who: 'tup', pose: 'point' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.bricksDescription',
    load: () => import('./bricks').then((m) => m.bricksModule),
  },
  {
    // the Moles (D-186): a garden of burrows; a tap tickles a mole before it leaves with a carrot
    id: 'cartitele',
    slug: 'cartitele',
    title: { ro: 'Cârtițele', en: 'The Moles' },
    tagline: {
      ro: 'Gâdilă cârtițele care ies din vizuini, înainte să plece cu morcovii. Pe prietenii care te salută nu-i atinge!',
      en: 'Tickle the moles that pop out of their burrows before they leave with the carrots. Do not tap the friends who wave!',
    },
    keywords: ['cartita', 'cartite', 'cartitele', 'mole', 'moles', 'vizuina', 'vizuini', 'burrow', 'gradina', 'garden', 'morcov', 'morcovi', 'carrot', 'gadila', 'tickle', 'atinge', 'tap', 'reactie', 'reaction', 'arcade', 'combo', 'ilinca'],
    levelCount: MOLES_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['nature'], modes: ['levels', 'endless'] },
    landing: { scene: 'cartitele', host: { who: 'ilinca', pose: 'wave' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.molesDescription',
    load: () => import('./moles').then((m) => m.molesModule),
  },
  {
    // the Harvest (D-185): fruit falls from the orchard's trees and Martinel runs under it with a basket
    id: 'culesul',
    slug: 'culesul',
    title: { ro: 'Culesul', en: 'The Harvest' },
    tagline: {
      ro: 'Fructele cad din pomi: aleargă cu coșul și prinde-le. Ferește-te de cele stricate și adună cadourile.',
      en: 'Fruit falls from the trees: run with the basket and catch it. Dodge the rotten ones and gather the gifts.',
    },
    keywords: ['cules', 'culesul', 'harvest', 'fruct', 'fructe', 'fruit', 'mar', 'mere', 'apple', 'apples', 'capsuna', 'capsuni', 'strawberry', 'ghinda', 'acorn', 'cos', 'cosul', 'basket', 'prinde', 'catch', 'livada', 'orchard', 'martinel', 'urs', 'bear', 'arcade', 'combo', 'cadou', 'gift'],
    levelCount: CATCH_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['nature'], modes: ['levels', 'endless'] },
    landing: { scene: 'culesul', host: { who: 'martinel', pose: 'wave' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.catchDescription',
    load: () => import('./catch').then((m) => m.catchModule),
  },
  {
    // the Orchard (D-188): a match-three in a crate of fruit; swaps, special fruit, leaves and little crates, limited by moves
    id: 'livada',
    slug: 'livada',
    title: { ro: 'Livada', en: 'The Orchard' },
    tagline: {
      ro: 'Schimbă două fructe vecine și aliniază trei la fel. Fă fructe speciale și cascade, fără niciun ceas.',
      en: 'Swap two neighbouring fruit and line up three of a kind. Make special fruit and chains, with no clock at all.',
    },
    keywords: ['livada', 'orchard', 'fructe', 'fruct', 'fruit', 'mar', 'mere', 'apple', 'apples', 'potrivire', 'potriveste', 'match', 'match3', 'trei', 'three', 'puzzle', 'lada', 'crate', 'cascada', 'chain', 'combo', 'schimba', 'swap'],
    levelCount: MATCH_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'livada', host: { who: 'mimi', pose: 'think' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.matchDescription',
    load: () => import('./match').then((m) => m.matchModule),
  },
  {
    // the Tower (D-190): a plank slides over the tower, one tap drops it, what hangs over is sawn off; the one-button stacker
    id: 'turnul',
    slug: 'turnul',
    title: { ro: 'Turnul', en: 'The Tower' },
    tagline: {
      ro: 'Lasă scândurile să cadă una peste alta, cu o singură atingere, și înalță turnul lui Martinel până la nori.',
      en: 'Drop the planks one on another with a single tap and raise Martinel\'s tower up to the clouds.',
    },
    keywords: ['turn', 'turnul', 'tower', 'scandura', 'scanduri', 'plank', 'planks', 'stiva', 'stack', 'stacker', 'bustean', 'log', 'echilibru', 'balance', 'construieste', 'build', 'etaj', 'etaje', 'floor', 'un buton', 'one button', 'martinel'],
    levelCount: STACK_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'turnul', host: { who: 'martinel', pose: 'point' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.stackDescription',
    load: () => import('./stack').then((m) => m.stackModule),
  },
  {
    // Bubbles (D-187): Oac the frog blows soap bubbles at a bunch over the pond; three of a colour pop and what hung from them falls
    id: 'bulele',
    slug: 'bulele',
    title: { ro: 'Bulele', en: 'Bubbles' },
    tagline: {
      ro: 'Oac suflă bule de săpun spre ciorchinele de deasupra iazului. Trei de aceeași culoare pocnesc, iar ce atârna de ele cade.',
      en: 'Oac blows soap bubbles up at the bunch over the pond. Three of one colour pop, and whatever hung from them falls.',
    },
    keywords: ['bule', 'bulele', 'bula', 'bubble', 'bubbles', 'balon', 'baloane', 'sapun', 'soap', 'oac', 'broasca', 'frog', 'iaz', 'pond', 'culori', 'colours', 'colors', 'tinteste', 'aim', 'pocneste', 'pop', 'licurici', 'firefly', 'combo', 'logica', 'logic'],
    levelCount: BUBBLES_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'bulele', host: { who: 'oac', pose: 'point' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.bubblesDescription',
    load: () => import('./bubbles').then((m) => m.bubblesModule),
  },
  {
    // Bath Time (D-191): the friends come back muddy and hungry; a sponge, water, a towel, a brush, then a treat. Levels only, gentle (D-193)
    id: 'baia',
    slug: 'baia',
    title: { ro: 'Baia', en: 'Bath Time' },
    tagline: {
      ro: 'Prietenii se întorc plini de noroi și flămânzi. Freacă-i cu buretele, clătește-i, șterge-i, piaptănă-i și dă-le ce își doresc.',
      en: 'The friends come home muddy and hungry. Sponge them, rinse them, dry them, brush them and give them what they wish for.',
    },
    keywords: ['baie', 'baia', 'bath', 'spala', 'spalat', 'wash', 'burete', 'sponge', 'spuma', 'foam', 'baloane', 'bubbles', 'sapun', 'soap', 'prosop', 'towel', 'perie', 'brush', 'noroi', 'mud', 'hrana', 'feed', 'ingrijire', 'care', 'animale', 'pets', 'cei mici', 'toddler', 'tup'],
    levelCount: CARE_LEVEL_COUNT,
    facets: { ages: ['3-6'], domains: ['nature'], modes: ['levels'] },
    landing: { scene: 'baia', host: { who: 'tup', pose: 'wave' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.careDescription',
    gentle: true,
    load: () => import('./care').then((m) => m.careModule),
  },
  {
    // The Pantry (D-192): things go into the jar whose label shows the rule, by colour, size, shape or kind. Levels only, gentle (D-193)
    id: 'camara',
    slug: 'camara',
    title: { ro: 'Cămara', en: 'The Pantry' },
    tagline: {
      ro: 'Ilinca face ordine în cămară înainte de iarnă. Pune fiecare lucru în borcanul cu eticheta potrivită: după culoare, mărime, formă sau fel.',
      en: 'Ilinca tidies the pantry before winter. Put each thing in the jar with the right label: by colour, size, shape or kind.',
    },
    keywords: ['camara', 'pantry', 'ordine', 'tidy', 'sortare', 'sorteaza', 'sort', 'sorting', 'borcan', 'borcane', 'jar', 'jars', 'cos', 'basket', 'eticheta', 'label', 'culori', 'colours', 'colors', 'forme', 'shapes', 'marimi', 'sizes', 'potriveste', 'match', 'raft', 'shelf', 'logica', 'logic', 'cei mici', 'toddler', 'ilinca'],
    levelCount: TIDY_LEVEL_COUNT,
    facets: { ages: ['3-6'], domains: ['logic'], modes: ['levels'] },
    landing: { scene: 'camara', host: { who: 'ilinca', pose: 'point' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.tidyDescription',
    gentle: true,
    load: () => import('./tidy').then((m) => m.tidyModule),
  },
  {
    // Bright Sparks (D-196): a quiz for children who read. Rounds of seven questions, four answers, two helps, no clock; levels only
    id: 'istetii',
    slug: 'istetii',
    title: { ro: 'Isteții', en: 'Bright Sparks' },
    tagline: {
      ro: 'Runde de câte șapte întrebări despre animale, plante, numere, cuvinte și lumea din jur. Fără ceas, cu două ajutoare și cu o explicație scurtă după fiecare răspuns.',
      en: 'Rounds of seven questions about animals, plants, numbers, words and the world around us. No clock, two helps, and a short explanation after every answer.',
    },
    keywords: ['isteti', 'istetii', 'bright sparks', 'quiz', 'trivia', 'intrebari', 'questions', 'raspunsuri', 'answers', 'cultura generala', 'general knowledge', 'concurs', 'stiati ca', 'facts', 'natura', 'nature', 'animale', 'animals', 'plante', 'plants', 'matematica', 'maths', 'adunare', 'citire', 'reading', 'cuvinte', 'words', 'scoala', 'school', 'runde', 'rounds', 'ilinca'],
    levelCount: QUIZ_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['nature', 'math', 'reading'], modes: ['levels'] },
    landing: { scene: 'istetii', host: { who: 'ilinca', pose: 'think' }, tint: 'bg-purple-50 dark:bg-night-800' },
    seoDescription: 'seo.quizDescription',
    load: () => import('./quiz').then((m) => m.quizModule),
  },
  {
    // Sky Guardians (D-200): a rocket under waves of sulky clouds, tickled with sunbeams; 96 stages in twelve skies, a camp with a hangar, and an endless sky
    id: 'paznicii',
    slug: 'paznicii',
    title: { ro: 'Paznicii Cerului', en: 'Sky Guardians' },
    tagline: {
      ro: 'Norii Bosumflați au ascuns soarele. Zboară cu racheta lui Sori, gâdilă-i cu raze până zâmbesc și ferește-te de ce scapă ei din brațe.',
      en: 'The Sulky Clouds have hidden the sun. Fly Sori’s rocket, tickle them with sunbeams until they smile, and keep clear of what they drop.',
    },
    keywords: ['paznicii', 'paznicii cerului', 'cer', 'sky', 'guardians', 'sky guardians', 'racheta', 'rocket', 'nori', 'nor', 'cloud', 'clouds', 'raze', 'sunbeam', 'soare', 'sun', 'sori', 'valuri', 'waves', 'hangar', 'stropi', 'raindrops', 'arcade', 'spatiu', 'space', 'invaders'],
    levelCount: GUARDIANS_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'paznicii', host: { who: 'sori', pose: 'point' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.guardiansDescription',
    load: () => import('./guardians').then((m) => m.guardiansModule),
  },
  {
    // The Tournament (D-199): a turn-based match of two on a log over a pond, one move a turn with its chance shown; 96 matches in twelve leagues, a champion to make, train and dress in a camp with a shop
    id: 'turnirul',
    slug: 'turnirul',
    title: { ro: 'Turnirul', en: 'The Tournament' },
    tagline: {
      ro: 'Marele Turnir al Bușteanului: fă-ți campionul, alege câte o mișcare pe rând și trimite rivalul la o baie veselă în iaz. Antrenează-te, echipează-te și cucerește cele 12 ligi.',
      en: 'The Great Log Tournament: make your champion, choose one move a turn and send your rival for a merry dip in the pond. Train, gear up and win all 12 leagues.',
    },
    keywords: ['turnirul', 'turnir', 'tournament', 'the tournament', 'bustean', 'buștean', 'log', 'iaz', 'pond', 'campion', 'champion', 'liga', 'ligi', 'league', 'leagues', 'echipament', 'gear', 'pravalie', 'prăvălie', 'shop', 'ture', 'turn based', 'rpg', 'strategie', 'strategy', 'meci', 'match', 'rival', 'nivel', 'levels'],
    levelCount: ARENA_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels'] },
    landing: { scene: 'turnirul', host: { who: 'tup', pose: 'point' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.arenaDescription',
    load: () => import('./arena').then((m) => m.arenaModule),
  },
  {
    // Splash Trail (D-198): move to keep clear, stand still to spray the Mudlings clean, a skill chosen after every room; 80 trails in ten places, a camp with heroes, gear, talents and a shop, and the long trail
    id: 'stropii',
    slug: 'stropii',
    title: { ro: 'Poteca Stropilor', en: 'Splash Trail' },
    tagline: {
      ro: 'După ploaie, Noroieții s-au întins pe poteci. Mergi ca să te ferești, stai pe loc ca să stropești și alege o abilitate nouă după fiecare cameră.',
      en: 'After the rain the Mudlings crept over the paths. Move to keep clear, stand still to spray, and pick a new skill after every room.',
    },
    keywords: ['stropii', 'stropi', 'poteca', 'poteca stropilor', 'splash', 'splash trail', 'trail', 'noroi', 'noroieti', 'mud', 'mudlings', 'stropitoare', 'sprayer', 'apa', 'water', 'abilitati', 'skills', 'camere', 'rooms', 'tabara', 'camp', 'echipament', 'gear', 'talente', 'eroi', 'heroes', 'oac', 'aventura', 'roguelike', 'arcade'],
    levelCount: SPLASH_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'stropii', host: { who: 'oac', pose: 'point' }, tint: 'bg-blue-50 dark:bg-night-800' },
    seoDescription: 'seo.splashDescription',
    load: () => import('./splash').then((m) => m.splashModule),
  },
  {
    // Heroes of the Meadow (D-197): a team of up to five friends placed on a grid cheers up the Grumps in a match that plays by itself, the child timing the specials; 96 stages in twelve lands, a camp, and the Cloud Tower
    id: 'eroii',
    slug: 'eroii',
    title: { ro: 'Eroii Poienii', en: 'Heroes of the Meadow' },
    tagline: {
      ro: 'Vântul i-a împrăștiat pe Mofturoși peste tot ținutul. Adună-ți echipa de prieteni, așaz-o pe grilă și aprinde scânteile la momentul potrivit, ca să-i înveselești ținut cu ținut.',
      en: 'A blustery wind scattered the Grumps over the land. Gather your team of friends, place them on the grid and release their sparks at the right moment to cheer the Grumps up, land by land.',
    },
    keywords: ['eroii', 'eroii poienii', 'eroi', 'heroes', 'heroes of the meadow', 'echipa', 'team', 'mofturosi', 'mofturoșii', 'grumps', 'scantei', 'scântei', 'sparks', 'special', 'grila', 'grid', 'tabara', 'tabără', 'camp', 'familii', 'families', 'turnul norilor', 'cloud tower', 'strategie', 'strategy', 'martinel', 'aventura', 'adventure', 'rpg'],
    levelCount: HEROES_LEVEL_COUNT,
    facets: { ages: ['7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'eroii', host: { who: 'martinel', pose: 'point' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.heroesDescription',
    load: () => import('./heroes').then((m) => m.heroesModule),
  },
  {
    // How Many? (D-202): counting for the youngest: tap to count, number cards with dots, a basket, more and fewer, the box of ten. Levels only, gentle (D-193)
    id: 'catesunt',
    slug: 'catesunt',
    title: { ro: 'Câte sunt?', en: 'How Many?' },
    tagline: {
      ro: 'Numără merele, ghindele și buburuzele din poiană. Atinge-le pe rând, alege cartonașul cu tot atâtea puncte și pune în coș exact câte trebuie.',
      en: 'Count the meadow’s apples, acorns and ladybirds. Tap them one by one, choose the card with as many dots and put just the right number in the basket.',
    },
    keywords: ['cate sunt', 'how many', 'numara', 'numarat', 'numaratoare', 'count', 'counting', 'numere', 'numbers', 'cifre', 'digits', 'matematica', 'math', 'maths', 'mere', 'apples', 'buburuze', 'ladybirds', 'puncte', 'dots', 'zar', 'dice', 'cos', 'basket', 'mai multe', 'more', 'mai putine', 'fewer', 'zece', 'ten', 'douazeci', 'twenty', 'adunare', 'addition', 'cei mici', 'toddler', 'gradinita', 'preschool', 'sori'],
    levelCount: HOWMANY_LEVEL_COUNT,
    facets: { ages: ['3-6'], domains: ['math'], modes: ['levels'] },
    landing: { scene: 'catesunt', host: { who: 'sori', pose: 'wave' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.howManyDescription',
    gentle: true,
    load: () => import('./howmany').then((m) => m.howManyModule),
  },
  {
    // Bits and Pieces (D-203): a shape puzzle for the youngest: fit the pieces of a picture into their outlines; colours, shapes, sizes, turns, shadows, small tangrams. Levels only, gentle (D-193)
    id: 'bucatele',
    slug: 'bucatele',
    title: { ro: 'Bucățele', en: 'Bits and Pieces' },
    tagline: {
      ro: 'Potrivește bucățelele în contururile lor și fă o căsuță, o barcă sau un fluture. Trage-le cu degetul sau atinge-le pe rând; la sfârșit, imaginea prinde viață.',
      en: 'Fit the pieces into their outlines and make a little house, a boat or a butterfly. Drag them with a finger or tap them in turn; at the end the picture comes alive.',
    },
    keywords: ['bucatele', 'bits and pieces', 'puzzle', 'forme', 'shapes', 'contur', 'contururi', 'outline', 'outlines', 'potriveste', 'match', 'fit', 'cerc', 'circle', 'patrat', 'square', 'triunghi', 'triangle', 'dreptunghi', 'rectangle', 'stea', 'star', 'inima', 'heart', 'tangram', 'umbra', 'umbre', 'shadow', 'silhouette', 'marimi', 'sizes', 'intoarce', 'rotate', 'turn', 'imagine', 'picture', 'casuta', 'house', 'cei mici', 'toddler', 'gradinita', 'preschool', 'nori'],
    levelCount: PIECES_LEVEL_COUNT,
    facets: { ages: ['3-6'], domains: ['logic'], modes: ['levels'] },
    landing: { scene: 'bucatele', host: { who: 'nori', pose: 'point' }, tint: 'bg-pink-50 dark:bg-night-800' },
    seoDescription: 'seo.piecesDescription',
    gentle: true,
    load: () => import('./pieces').then((m) => m.piecesModule),
  },
  {
    // Snap!: things to share are bent until they give, each in its own way (gently, briskly, at the mark, with the light); 64 levels in eight places, and an endless run of orders
    id: 'trosc',
    slug: 'trosc',
    title: { ro: 'Trosc!', en: 'Snap!' },
    tagline: {
      ro: 'Îndoaie, simte cum cedează și trosc! Rupe grisine, ciocolată și vreascuri, fiecare în felul ei, și împarte-le cu prietenii.',
      en: 'Bend, feel it give, and snap! Break breadsticks, chocolate and twigs, each in its own way, and share them with your friends.',
    },
    keywords: ['trosc', 'snap', 'rupe', 'rupere', 'break', 'indoaie', 'bend', 'crac', 'crack', 'trosneste', 'crunch', 'crocant', 'crunchy', 'grisina', 'grisine', 'breadstick', 'ciocolata', 'chocolate', 'biscuit', 'biscuiti', 'cookie', 'covrig', 'pretzel', 'vreascuri', 'twigs', 'turturi', 'icicles', 'imparte', 'share', 'mancare', 'food', 'prieteni', 'friends', 'indemanare', 'skill', 'rabdare', 'patience', 'tup'],
    levelCount: SNAP_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['logic'], modes: ['levels', 'endless'] },
    landing: { scene: 'trosc', host: { who: 'tup', pose: 'wave' }, tint: 'bg-orange-50 dark:bg-night-800' },
    seoDescription: 'seo.snapDescription',
    load: () => import('./snap').then((m) => m.snapModule),
  },
  {
    // Pebble Words: letters on stones make words, drawn through with a finger or typed; 64 levels in eight places, each with an idea of its own (words that meet, a missing letter, syllables, mirrors), and an endless crate of stones that fall
    id: 'cuvintel',
    slug: 'cuvintel',
    title: { ro: 'Cuvințel', en: 'Pebble Words' },
    tagline: {
      ro: 'Trage o linie prin litere și cuvântul sare la locul lui: poze, silabe, vorbe în oglindă și o ladă plină cu litere.',
      en: 'Draw a line through the letters and the word hops into place: pictures, word parts, mirror words and a crate full of letters.',
    },
    keywords: ['cuvintel', 'cuvant', 'cuvinte', 'word', 'words', 'litera', 'litere', 'letter', 'letters', 'alfabet', 'alphabet', 'abc', 'citit', 'citire', 'citeste', 'read', 'reading', 'scris', 'scrie', 'write', 'spell', 'spelling', 'silabe', 'syllables', 'vocabular', 'vocabulary', 'pietre', 'pietricele', 'pebbles', 'stones', 'poze', 'pictures', 'oglinda', 'mirror', 'limba', 'romana', 'engleza', 'invata', 'learn'],
    levelCount: WORDS_LEVEL_COUNT,
    facets: { ages: ['3-6', '7-10'], domains: ['reading'], modes: ['levels', 'endless'] },
    landing: { scene: 'cuvintel', host: { who: 'mimi', pose: 'talk' }, tint: 'bg-green-50 dark:bg-night-800' },
    seoDescription: 'seo.wordsDescription',
    load: () => import('./words').then((m) => m.wordsModule),
  },
];

export const gameBySlug = (slug: string | undefined): GameMeta | undefined => GAMES.find((g) => g.slug === slug);
export const gameById = (id: string): GameMeta | undefined => GAMES.find((g) => g.id === id);
