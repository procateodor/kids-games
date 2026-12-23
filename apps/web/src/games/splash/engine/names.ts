import type { ItemId, Slot } from './save';
import type { HeroId, KindId, SkillId, Text } from './types';

/**
 * The names in Splash Trail (D-198), Romanian first, English second: the Mudlings („Noroieții”, creatures of this
 * game's own), the ten big ones, the skills with the one line each card shows, the friends, the gear and the ten
 * places. Plain data: the engine's tables hold no words.
 */
const T = (ro: string, en: string): Text => ({ ro, en });

export const KIND_NAMES: Record<KindId, Text> = {
  pic: T('Picuș', 'Dribble'), mini: T('Noroiel', 'Mudlet'), squirt: T('Țâșnel', 'Squirt'), clump: T('Bulgăraș', 'Clump'),
  rolly: T('Rostogol', 'Rolly'), twosie: T('Dublici', 'Twosie'), burrow: T('Cârtinoi', 'Burrowbud'), triplet: T('Trei-Stropi', 'Triplet'),
  shieldy: T('Scutărel', 'Leafshield'), leapy: T('Țopăilă', 'Leapy'), drizzle: T('Ploiță', 'Drizzle'), dashy: T('Fuguță', 'Dashy'),
  puffer: T('Pufăilă', 'Puffer'), smudge: T('Mâzgălici', 'Smudge'), hen: T('Cloșca de noroi', 'Mud Hen'), patcher: T('Tencuilă', 'Patcher'),
  mortar: T('Trei-Bulgări', 'Threeclod'), ricochet: T('Ricoșel', 'Ricochet'), longshot: T('Lunganul', 'Longshot'), biggie: T('Namilă', 'Biggie'),
};

export const BOSS_NAMES: readonly Text[] = [
  T('Moș Băltoacă', 'Old Puddle'), T('Dovlecilă', 'Pumpkin Roll'), T('Cârtinoiul cel Mare', 'The Great Burrowbud'), T('Nufărilă', 'Lilypad Lump'),
  T('Păpurilă', 'Reedbeard'), T('Grohăilă', 'Oinker'), T('Buturugă', 'Stumpy'), T('Bolovan', 'Boulder'), T('Vârtej', 'Whirl'), T('Marele Noroi', 'The Great Mud'),
];

export const SKILL_NAMES: Record<SkillId, Text> = {
  twin: T('Al doilea jet', 'Second stream'), side: T('Jeturi laterale', 'Side streams'), back: T('Jet în spate', 'Back stream'), diag: T('Jeturi pieziș', 'Slanted streams'),
  bounce: T('Jet săltăreț', 'Bouncy stream'), pierce: T('Jet străpungător', 'Through stream'), big: T('Stropi mari', 'Bigger drops'), pump: T('Pompă iute', 'Faster pump'),
  reach: T('Jet lung', 'Long stream'), bubble: T('Balon de săpun', 'Soap bubble'), rainbow: T('Inel curcubeu', 'Rainbow ring'), puddle: T('Băltoacă', 'Puddle'),
  magnet: T('Magnet de stropi', 'Drop magnet'), heart: T('Inimă înapoi', 'Heart back'), shine: T('Strălucire în plus', 'Extra shine'), sprinkler: T('Aspersor', 'Sprinkler'),
  cold: T('Apă rece', 'Cold water'), foam: T('Spumă', 'Foam'), chain: T('Strop săritor', 'Hopping drop'), step: T('Pas sprinten', 'Quick step'),
  calm: T('Minte limpede', 'Clear head'), tank: T('Rezervor mare', 'Big tank'), geyser: T('Gheizer', 'Geyser'), cloud: T('Norișor', 'Little cloud'),
  lucky: T('Stropi norocoși', 'Lucky drops'), towel: T('Prosop', 'Towel'), burst: T('Furtun dublu', 'Double hose'), focus: T('Țintă liniștită', 'Steady aim'),
};
/** What each skill does, in the one line its card shows. */
export const SKILL_LINES: Record<SkillId, Text> = {
  twin: T('Încă un jet lângă primul.', 'One more stream beside the first.'),
  side: T('Un jet la stânga și unul la dreapta.', 'A stream to the left and one to the right.'),
  back: T('Un jet și în spatele tău.', 'A stream behind you too.'),
  diag: T('Două jeturi pieziș, în față.', 'Two slanted streams ahead.'),
  bounce: T('Stropii sar din pereți: încă o săritură.', 'Drops bounce off walls: one more bounce.'),
  pierce: T('Stropii trec prin încă un Noroieț.', 'Drops pass through one more Mudling.'),
  big: T('Stropi mai mari: spală cu 25% mai mult.', 'Bigger drops: they wash 25% more.'),
  pump: T('Stropești cu 15% mai des.', 'You spray 15% more often.'),
  reach: T('Stropii zboară cu 25% mai departe.', 'Drops fly 25% farther.'),
  bubble: T('Oprește o pată de noroi. Crește la loc în fiecare cameră.', 'It takes one splat of mud. It grows back in every room.'),
  rainbow: T('Un inel se rotește în jurul tău și spală ce atinge.', 'A ring turns round you and washes what it touches.'),
  puddle: T('Lași băltoace în urmă: Noroieții merg încet prin ele.', 'You leave puddles behind: Mudlings wade slowly through them.'),
  magnet: T('Aduni stropii de 3 ori mai de departe.', 'You gather drops from 3 times as far.'),
  heart: T('Primești înapoi o strălucire.', 'You get one shine back.'),
  shine: T('O strălucire în plus, până la capătul potecii.', 'One more shine, to the end of the trail.'),
  sprinkler: T('Stropești și din mers, la jumătate de putere.', 'You spray while walking too, at half strength.'),
  cold: T('Noroieții stropiți merg mai încet.', 'Sprayed Mudlings move more slowly.'),
  foam: T('Un Noroieț spălat face spumă care îi spală pe cei din jur.', 'A washed Mudling bursts into foam that washes those nearby.'),
  chain: T('Stropul sare la încă un Noroieț din apropiere.', 'A drop hops on to one more Mudling nearby.'),
  step: T('Mergi cu 10% mai repede.', 'You walk 10% faster.'),
  calm: T('Noroieții își pregătesc mișcările cu 20% mai încet.', 'Mudlings take 20% longer to wind up.'),
  tank: T('Din când în când, un strop uriaș care spală triplu.', 'Now and then, a giant drop that washes three times as much.'),
  geyser: T('Din când în când țâșnește apă sub un Noroieț.', 'Now and then water bursts up under a Mudling.'),
  cloud: T('Un norișor plouă pe câte un Noroieț.', 'A little cloud rains on a Mudling at a time.'),
  lucky: T('Aduni cu 30% mai mulți stropi.', 'You gather 30% more drops.'),
  towel: T('După o pată de noroi, ești ferit mai mult timp.', 'After a splat of mud you are safe for longer.'),
  burst: T('Fiecare stropit se repetă o dată.', 'Every spray is repeated once.'),
  focus: T('Stai o secundă pe loc: speli cu 25% mai mult.', 'Stand still for a second: you wash 25% more.'),
};

export const HERO_NAMES: Record<HeroId, Text> = { oac: T('Oac', 'Oac'), tup: T('Țup', 'Țup'), mimi: T('Mimi', 'Mimi'), nori: T('Nori', 'Nori') };

export const SLOT_NAMES: Record<Slot, Text> = { sprayer: T('Stropitoare', 'Sprayer'), hat: T('Pălărie', 'Hat'), boots: T('Încălțări', 'Boots'), pack: T('Rucsac', 'Backpack') };
export const ITEM_NAMES: Record<ItemId, Text> = {
  can: T('Stropitoarea veche', 'The Old Can'), fan: T('Evantaiul', 'The Fan'), long: T('Furtunul lung', 'The Long Hose'), quick: T('Țâșnitoarea iute', 'The Quick Squirter'), bubbler: T('Bulbucătorul', 'The Bubbler'),
  cap: T('Șapca', 'The Cap'), straw: T('Pălăria de soare', 'The Sun Hat'), rain: T('Gluga de ploaie', 'The Rain Hood'), crown: T('Coronița de flori', 'The Flower Crown'),
  sandals: T('Sandalele', 'The Sandals'), sneakers: T('Tenișii iuți', 'The Quick Sneakers'), wellies: T('Cizmele de cauciuc', 'The Wellies'), springs: T('Ghetele cu arc', 'The Spring Boots'),
  sack: T('Rucsăcelul', 'The Little Pack'), magnet: T('Rucsacul-magnet', 'The Magnet Pack'), soap: T('Trusa cu săpun', 'The Soap Kit'), barrel: T('Butoiașul', 'The Little Barrel'),
};

/** The ten places, each a unit of the path: its name and a line about it. */
export const PLACES: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: T('Poteca din grădină', 'The Garden Path'), about: T('După ploaie, Noroieții s-au întins pe potecă. Învață să mergi, să stai pe loc și să-i speli.', 'After the rain the Mudlings have crept over the path. Learn to walk, to stand still and to wash them.') },
  { title: T('Straturile de legume', 'The Vegetable Beds'), about: T('Printre morcovi și varză, unii se rostogolesc și alții se fac doi.', 'Among the carrots and cabbages, some roll about and some turn into two.') },
  { title: T('Livada', 'The Orchard'), about: T('Sub pomi, unii ies din pământ, alții împrăștie noroi în evantai.', 'Under the trees, some pop out of the ground and others scatter mud in a fan.') },
  { title: T('Malul iazului', 'The Pond Shore'), about: T('Lângă apă, Noroieții țin frunze în față și sar departe.', 'By the water, Mudlings hold leaves in front of them and leap far.') },
  { title: T('Labirintul de stuf', 'The Reed Maze'), about: T('Prin stuf plouă cu noroi și cineva tot țâșnește de colo-colo.', 'Among the reeds it rains mud, and somebody keeps darting to and fro.') },
  { title: T('Ograda', 'The Barnyard'), about: T('În ogradă, noroiul zboară de jur împrejur și rămâne pe jos.', 'In the yard, mud flies all round and stays on the ground.') },
  { title: T('Poteca pădurii', 'The Forest Trail'), about: T('În pădure, o cloșcă de noroi își cheamă puii, iar altul pune noroiul la loc.', 'In the forest a mud hen calls her little ones, and another puts the mud back.') },
  { title: T('Pârâul cu pietre', 'The Stony Brook'), about: T('La pârâu, bulgării vin câte trei și sar din pietre.', 'By the brook, the balls come in threes and bounce off the stones.') },
  { title: T('Drumul dealului', 'The Hill Road'), about: T('Pe deal, unul țintește de departe, iar cel mai mare tropăie.', 'On the hill, one aims from far away and the biggest one stomps.') },
  { title: T('Groapa cea mare de noroi', 'The Great Mud Pit'), about: T('De aici vin toți. Spală groapa și poteca rămâne curată.', 'This is where they all come from. Wash the pit and the trail stays clean.') },
];
