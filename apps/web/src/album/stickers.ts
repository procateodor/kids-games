import type { Locale } from '@poiana/shared';
import type { Difficulty, Text } from '@/games/kit/types';
import { gameRecord, roDe, type GameRecord, type GamificationData, type Outcome } from '@/platform/gamification';

/**
 * The album (D-255): every game has a page of four stickers, each for one feat said in advance, in words and in signs, on
 * its empty place. A feat asks for the game to be played in another way (every pace, a long row, a unit with all its
 * stars), never for days, hours or luck; none is ever lost, and every one can still be won whatever has been played.
 *
 * What is known is what a finished run reports and what the record keeps. The feats the record tells of by itself
 * (`owed`) come to a child who had done them before there was an album; the others are won by the next run that does them.
 */
export type Rule =
  /** The last level of a unit. */
  | { kind: 'boss'; unit: number }
  /** Every star of a unit's levels. */
  | { kind: 'full'; unit: number }
  /** A run at each of the three paces. */
  | { kind: 'paces' }
  /** So many points at one pace. */
  | { kind: 'points'; pace: Difficulty; n: number }
  /** All three stars at a level played before. */
  | { kind: 'again' }
  /** In one run: so many in a row, so many gathered, so many powers used. */
  | { kind: 'row' | 'many' | 'gifts'; n: number };
export type RuleKind = Rule['kind'];

export interface StickerDef { /** `game/name`: what the record keeps, so it never changes. */ id: string; game: string; rule: Rule; name: Text; ask: Text }

/** How many levels a unit has, in every game (stickers.test.ts holds the games to it). */
export const UNIT = 8;
export const PACES: readonly Difficulty[] = ['calm', 'classic', 'turbo'];

const PACE_NAME: Record<Locale, Record<Difficulty, string>> = {
  ro: { calm: 'liniștit', classic: 'clasic', turbo: 'turbo' }, en: { calm: 'calm', classic: 'classic', turbo: 'turbo' },
};
const num = (n: number, locale: Locale) => n.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB');
const said = (ro: string, en: string): Text => ({ ro, en });

const boss = (unit: number): [Rule, Text] => [{ kind: 'boss', unit }, said(`Câștigă ultimul nivel din unitatea ${unit}, cel cu cupa.`, `Win the last level of unit ${unit}, the one with the cup.`)];
const full = (unit: number): [Rule, Text] => [{ kind: 'full', unit }, said(`Ia câte trei stele la toate nivelurile din unitatea ${unit}.`, `Get three stars at every level of unit ${unit}.`)];
const paces: [Rule, Text] = [{ kind: 'paces' }, said('Joacă fără sfârșit în toate cele trei ritmuri: liniștit, clasic și turbo.', 'Play the endless mode at all three paces: calm, classic and turbo.')];
const again: [Rule, Text] = [{ kind: 'again' }, said('Joacă încă o dată un nivel și ia toate cele trei stele.', 'Play a level once more and get all three stars.')];
const points = (pace: Difficulty, n: number): [Rule, Text] => [{ kind: 'points', pace, n }, said(`Joacă fără sfârșit în ritmul ${PACE_NAME.ro[pace]} și fă ${num(n, 'ro')} de puncte.`, `Play the endless mode at the ${PACE_NAME.en[pace]} pace and score ${num(n, 'en')} points.`)];
const row = (n: number, ro: string, en: string): [Rule, Text] => [{ kind: 'row', n }, said(ro, en)];
/** `ro`, `en`: the whole ask but its „in one go”. */
const many = (n: number, ro: string, en: string): [Rule, Text] => [{ kind: 'many', n }, said(`${ro} într-o singură joacă.`, `${en} in one go.`)];
const gifts = (n: number, ro = `Folosește ${roDe(n)} puteri`, en = `Use ${n} power-ups`): [Rule, Text] => [{ kind: 'gifts', n }, said(`${ro} într-o singură joacă.`, `${en} in one go.`)];

/** A game's page: `[name of the drawing, Romanian name, English name, what it asks]`, from the nearest to the furthest. */
const PAGES: Record<string, ReadonlyArray<readonly [string, string, string, [Rule, Text]]>> = {
  sarpele: [
    ['mere', 'Pofticiosul', 'The Nibbler', many(20, 'Mănâncă 20 de mere', 'Eat 20 apples')],
    ['trei', 'Trei șerpișori', 'Three Little Snakes', paces],
    ['fulger', 'Șarpele-fulger', 'The Lightning Snake', row(15, 'Mănâncă 15 mere unul după altul, fără să pierzi combo-ul.', 'Eat 15 apples one after another without losing the combo.')],
    ['portal', 'Prin portal', 'Through the Portal', boss(2)],
  ],
  autostrada: [
    ['puteri', 'Mașina cu scut', 'The Shielded Car', gifts(5)],
    ['semafor', 'Semaforul', 'The Traffic Light', paces],
    ['camion', 'Camionul cu morcovi', 'The Carrot Truck', many(100, 'Adună 100 de morcovi', 'Gather 100 carrots')],
    ['volan', 'Volanul de aur', 'The Golden Wheel', full(1)],
  ],
  racheta: [
    ['licurici', 'Borcanul cu licurici', 'The Firefly Jar', many(40, 'Adună 40 de licurici', 'Gather 40 fireflies')],
    ['curcubeu', 'Dâra curcubeu', 'The Rainbow Trail', paces],
    ['cometa', 'Cometa', 'The Comet', points('turbo', 2000)],
    ['luna', 'Steagul de pe Lună', 'The Flag on the Moon', boss(3)],
  ],
  dealuri: [
    ['aripi', 'Roata cu aripi', 'The Winged Wheel', again],
    ['masina', 'Peste dealuri', 'Over the Hills', paces],
    ['ghinda', 'Ghinda-pilot', 'The Driver Acorn', many(80, 'Adună 80 de ghinde', 'Gather 80 acorns')],
    ['varf', 'Vârful muntelui', 'The Mountain Top', boss(3)],
  ],
  bolidul: [
    ['capsuna', 'Căpșuna iute', 'The Speedy Strawberry', row(5, 'Fă un combo x5: adună căpșuni una după alta.', 'Make a x5 combo: gather strawberries one after another.')],
    ['steag', 'Steagul în carouri', 'The Chequered Flag', paces],
    ['casca', 'Casca lui Martinel', 'Martinel’s Helmet', points('calm', 500)],
    ['cupa', 'Cupa vitezei', 'The Speed Cup', boss(3)],
  ],
  norisor: [
    ['picatura', 'Picătura veselă', 'The Jolly Drop', many(20, 'Adună 20 de picături', 'Gather 20 raindrops')],
    ['curcubeu', 'Curcubeul', 'The Rainbow', paces],
    ['balon', 'Balonul', 'The Balloon', points('calm', 500)],
    ['umbrela', 'Umbrela de furtună', 'The Storm Umbrella', boss(2)],
  ],
  perechile: [
    ['gemene', 'Cărțile gemene', 'The Twin Cards', boss(1)],
    ['bufnita', 'Bufnița trează', 'The Wide-Awake Owl', paces],
    ['elefant', 'Elefantul ține minte', 'The Elephant Remembers', row(8, 'Găsește 8 perechi la rând, fără nicio greșeală.', 'Find 8 pairs in a row without a mistake.')],
    ['mimi', 'Mimi', 'Mimi', full(1)],
  ],
  goana: [
    ['ghetute', 'Ghetuțele cu aripi', 'The Winged Boots', gifts(4)],
    ['urme', 'Urme pe potecă', 'Tracks on the Path', paces],
    ['traista', 'Traista plină', 'The Full Bag', many(200, 'Adună 200 de bunătăți', 'Gather 200 treats')],
    ['iepure', 'Iepurele alergător', 'The Running Rabbit', boss(2)],
  ],
  peticele: [
    ['ghiveci', 'Ghiveciul vesel', 'The Happy Flowerpot', row(6, 'Fă un combo x6: culege rând după rând, cu puține petice între ele.', 'Make a x6 combo: pick row after row with few patches between them.')],
    ['stropitoare', 'Stropitoarea', 'The Watering Can', paces],
    ['floarea', 'Floarea-soarelui', 'The Sunflower', full(1)],
    ['sperietoare', 'Sperietoarea veselă', 'The Merry Scarecrow', boss(3)],
  ],
  cosurile: [
    ['miere', 'Borcanul cu miere', 'The Honey Jar', again],
    ['cos', 'Coșul de picnic', 'The Picnic Basket', many(40, 'Umple 10 coșuri', 'Fill 10 baskets')],
    ['prajitura', 'Prăjitura', 'The Cupcake', paces],
    ['tort', 'Tortul ospățului', 'The Feast Cake', boss(3)],
  ],
  zidul: [
    ['cadou', 'Cadoul', 'The Gift', gifts(5, 'Prinde 5 cadouri', 'Catch 5 gifts')],
    ['cuburi', 'Cuburile', 'The Toy Blocks', paces],
    ['minge', 'Mingea înfocată', 'The Fiery Ball', row(10, 'Sparge 10 cuburi până atinge mingea paleta.', 'Break 10 blocks before the ball touches the paddle.')],
    ['cetate', 'Cetatea', 'The Fortress', boss(2)],
  ],
  cartitele: [
    ['ras', 'Cârtița care râde', 'The Giggling Mole', many(40, 'Gâdilă 40 de cârtițe', 'Tickle 40 moles')],
    ['morcov', 'Morcovul salvat', 'The Rescued Carrot', paces],
    ['petrecere', 'Cârtița la petrecere', 'The Party Mole', boss(2)],
    ['pana', 'Pana de gâdilat', 'The Tickling Feather', row(40, 'Gâdilă 40 de cârtițe la rând, fără nicio greșeală.', 'Tickle 40 moles in a row without a mistake.')],
  ],
  culesul: [
    ['cos', 'Coșul plin', 'The Full Basket', many(60, 'Prinde 60 de fructe', 'Catch 60 pieces of fruit')],
    ['para', 'Para veselă', 'The Merry Pear', paces],
    ['aur', 'Mărul de aur', 'The Golden Apple', gifts(6, 'Prinde 6 cadouri', 'Catch 6 gifts')],
    ['cizme', 'Cizmele de ploaie', 'The Rain Boots', boss(3)],
  ],
  livada: [
    ['struguri', 'Strugurii', 'The Grapes', gifts(4, 'Folosește 4 fructe speciale', 'Use 4 special fruits')],
    ['lada', 'Lada plină', 'The Full Crate', points('calm', 5000)],
    ['cirese', 'Cascada de cireșe', 'The Cherry Cascade', row(5, 'Fă o cascadă x5: după o mutare, fructele se culeg singure de 5 ori.', 'Make a x5 cascade: after one move the fruit picks itself 5 times.')],
    ['dulceata', 'Borcanul cu dulceață', 'The Jam Jar', boss(3)],
  ],
  turnul: [
    ['macara', 'Macaraua', 'The Crane', many(50, 'Construiește 50 de etaje', 'Build 50 floors')],
    ['casuta', 'Căsuța păsării', 'The Bird House', paces],
    ['ciocan', 'Ciocanul', 'The Hammer', row(4, 'Pune 4 etaje la rând drept unul peste altul.', 'Drop 4 floors in a row straight on top of each other.')],
    ['stele', 'Turnul până la stele', 'The Tower to the Stars', boss(3)],
  ],
  bulele: [
    ['broscuta', 'Broscuța cu bule', 'The Bubble Frog', row(6, 'Pocnește bule de 6 ori la rând.', 'Pop bubbles 6 times in a row.')],
    ['bagheta', 'Bagheta de bule', 'The Bubble Wand', paces],
    ['peste', 'Peștișorul', 'The Little Fish', many(300, 'Pocnește 300 de bule', 'Pop 300 bubbles')],
    ['perla', 'Perla', 'The Pearl', boss(3)],
  ],
  baia: [
    ['sapun', 'Săpunul vesel', 'The Happy Soap', boss(1)],
    ['ratusca', 'Rățușca', 'The Little Duck', row(30, 'Fă 30 de lucruri la rând fără nicio greșeală.', 'Do 30 things in a row without a mistake.')],
    ['periuta', 'Periuța', 'The Toothbrush', boss(4)],
    ['cada', 'Cada cu spumă', 'The Foamy Bath', boss(8)],
  ],
  camara: [
    ['borcan', 'Borcanul cu castraveți', 'The Pickle Jar', boss(1)],
    ['cascaval', 'Cașcavalul', 'The Cheese', row(20, 'Pune la loc 20 de lucruri la rând, fără nicio greșeală.', 'Put away 20 things in a row without a mistake.')],
    ['lingura', 'Lingura de aur', 'The Golden Spoon', gifts(5, 'Pune la loc 5 lucruri aurii', 'Put away 5 golden things')],
    ['placinta', 'Plăcinta', 'The Pie', boss(8)],
  ],
  istetii: [
    ['bufnita', 'Bufnița isteață', 'The Clever Owl', row(5, 'Răspunde corect de 5 ori la rând.', 'Give 5 right answers in a row.')],
    ['lupa', 'Lupa', 'The Magnifying Glass', boss(2)],
    ['creion', 'Creionul', 'The Pencil', full(1)],
    ['medalie', 'Medalia isteților', 'The Bright Sparks’ Medal', boss(6)],
  ],
  paznicii: [
    ['fulger', 'Fulgerul prietenos', 'The Friendly Bolt', gifts(12, 'Prinde 12 cadouri', 'Catch 12 gifts')],
    ['telescop', 'Telescopul', 'The Telescope', paces],
    ['nor', 'Norul care râde', 'The Laughing Cloud', row(25, 'Fă un combo x25: înveselește norii unul după altul.', 'Make a x25 combo: cheer up the clouds one after another.')],
    ['baron', 'Baronul Pufăilă', 'Baron Puff', boss(3)],
  ],
  turnirul: [
    ['medalie', 'Medalia iazului', 'The Pond Medal', row(5, 'Nimerește 5 ghionturi la rând.', 'Land 5 nudges in a row.')],
    ['nufar', 'Nufărul', 'The Water Lily', again],
    ['centura', 'Centura lui Oac', 'Oac’s Belt', boss(3)],
    ['cupa', 'Cupa campionului', 'The Champion’s Cup', boss(6)],
  ],
  stropii: [
    ['galetusa', 'Găletușa', 'The Little Bucket', boss(1)],
    ['burete', 'Buretele', 'The Sponge', many(20, 'Spală 20 de Noroieți', 'Wash 20 Mudlings')],
    ['fantana', 'Fântâna', 'The Fountain', paces],
    ['noroi', 'Băltoaca limpede', 'The Clear Puddle', boss(4)],
  ],
  eroii: [
    ['insigna', 'Insigna echipei', 'The Team Badge', boss(1)],
    ['pelerina', 'Pelerina', 'The Cape', gifts(15, 'Folosește 15 puteri de erou', 'Use 15 hero powers')],
    ['masca', 'Masca', 'The Mask', paces],
    ['spice', 'Spicele de aur', 'The Golden Wheat', boss(4)],
  ],
  catesunt: [
    ['buburuza', 'Buburuza', 'The Ladybird', row(5, 'Numără bine de 5 ori la rând, din prima.', 'Count right 5 times in a row at the first go.')],
    ['briose', 'Cele trei brioșe', 'The Three Muffins', full(1)],
    ['cutie', 'Cutia de zece', 'The Box of Ten', boss(5)],
    ['abac', 'Numărătoarea', 'The Abacus', boss(8)],
  ],
  bucatele: [
    ['piesa', 'Bucățica veselă', 'The Happy Piece', row(5, 'Pune 5 bucățele la rând la locul lor, din prima.', 'Put 5 pieces in a row in their places at the first go.')],
    ['soare', 'Soarele din forme', 'The Sun of Shapes', full(1)],
    ['omzapada', 'Omul de zăpadă', 'The Snowman', boss(4)],
    ['vulpe', 'Vulpea din bucățele', 'The Tangram Fox', boss(8)],
  ],
  trosc: [
    ['covrig', 'Covrigul', 'The Pretzel', row(8, 'Rupe 8 linii la rând din prima.', 'Snap 8 lines in a row at the first go.')],
    ['foc', 'Focul de tabără', 'The Campfire', paces],
    ['biscuit', 'Biscuitul', 'The Cookie', many(10, 'Împarte 10 bunătăți', 'Share out 10 treats')],
    ['turta', 'Omul de turtă dulce', 'The Gingerbread Man', boss(4)],
  ],
  cuvintel: [
    ['pietre', 'Pietrele vorbitoare', 'The Talking Stones', many(12, 'Găsește 12 cuvinte', 'Find 12 words')],
    ['carte', 'Cartea deschisă', 'The Open Book', paces],
    ['scoica', 'Scoica', 'The Seashell', boss(2)],
    ['arici', 'Ariciul cititor', 'The Reading Hedgehog', boss(5)],
  ],
};

export const STICKERS: readonly StickerDef[] = Object.entries(PAGES).flatMap(([game, page]) => page.map(([id, ro, en, [rule, ask]]) => ({ id: `${game}/${id}`, game, rule, name: { ro, en }, ask })));
const BY_GAME = new Map<string, StickerDef[]>();
for (const s of STICKERS) BY_GAME.set(s.game, [...(BY_GAME.get(s.game) ?? []), s]);
export const pageOf = (game: string): readonly StickerDef[] => BY_GAME.get(game) ?? [];
export const stickerById = (id: string): StickerDef | undefined => STICKERS.find((s) => s.id === id);

const level = (r: GameRecord, unit: number, i: number) => r.levels[`u${unit}-${i}`];

/** How far the record is on the way to a feat, when it tells of it by itself; the feats of a single run have no way to show. */
export function wayTo(rule: Rule, r: GameRecord): { have: number; of: number } | null {
  switch (rule.kind) {
    case 'boss': return { have: Number(!!level(r, rule.unit, UNIT)?.completed), of: 1 };
    case 'full': { let have = 0; for (let i = 1; i <= UNIT; i++) have += level(r, rule.unit, i)?.stars ?? 0; return { have, of: UNIT * 3 }; }
    case 'paces': return { have: PACES.filter((p) => (r.endlessBest[p] ?? 0) > 0).length, of: PACES.length };
    case 'points': return { have: Math.min(rule.n, r.endlessBest[rule.pace] ?? 0), of: rule.n };
    default: return null;
  }
}

/** Whether this run did it. `before`: the game's record as the run began. */
function did(rule: Rule, o: Outcome, before: GameRecord): boolean {
  switch (rule.kind) {
    case 'row': return (o.maxCombo ?? 0) >= rule.n;
    case 'many': return o.foodEaten >= rule.n;
    case 'gifts': return o.powerUpsUsed >= rule.n;
    case 'again': return o.mode === 'adventure' && o.won && o.stars === 3 && (before.levels[o.levelId ?? '']?.plays ?? 0) > 0;
    default: return false;
  }
}

/** The stickers the record has already earned and does not hold yet, of one game or of all. */
export const owed = (d: GamificationData, of: readonly StickerDef[] = STICKERS): string[] =>
  of.filter((s) => !d.stickers.includes(s.id) && (() => { const w = wayTo(s.rule, gameRecord(d, s.game)); return !!w && w.have >= w.of; })()).map((s) => s.id);

/**
 * What a finished run brings to the album (for `recordOutcome`): those it won, told on its result, and those the record
 * had earned before, put in quietly.
 */
export function judge(o: Outcome, before: GamificationData, after: GamificationData): { won: string[]; quiet: string[] } {
  const quiet = owed(before);
  const page = pageOf(o.gameId);
  const now = new Set(owed(after, page));
  const record = gameRecord(before, o.gameId);
  const won = page.filter((s) => !before.stickers.includes(s.id) && !quiet.includes(s.id) && (now.has(s.id) || did(s.rule, o, record))).map((s) => s.id);
  return { won, quiet };
}
