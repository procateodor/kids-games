import { PLACE_KINDS } from './data';
import { BOSS_NAMES, KIND_NAMES, PLACES } from './names';
import type { KindId, LevelDef, PickKind, RoomPlan, Text } from './types';

/**
 * The path (D-198): ten places of eight trails, 80 in all, built from tables. The first place teaches the game one
 * idea a trail (walking and standing, the gate, a told move, the first skill, hearts, a lobbed ball, all together,
 * the first big one). Each later place brings two Mudlings of its own, one at its first trail and one at its
 * fourth, met alone in the trail's first room; its eighth trail ends with its big one. A trail's rooms and its
 * numbers come from its place in the path; who stands where comes from the run's seed (rooms.ts).
 */
const T = (ro: string, en: string): Text => ({ ro, en });

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = PLACES.map((p, i) => ({ unit: i + 1, ...p }));

/** What a trail's start panel says when a Mudling is new. */
export const KIND_TIPS: Partial<Record<KindId, Text>> = {
  squirt: T('Linia arată încotro zboară bulgărele. Fă un pas într-o parte.', 'The line shows where the ball will fly. Step aside.'),
  clump: T('Cercul arată unde cade bulgărele. Ieși din cerc până cade.', 'The ring shows where the ball will land. Leave it before it does.'),
  rolly: T('Rostogol pornește de-a lungul liniei și sare din pereți. Stai departe de drumul lui.', 'Rolly sets off along the line and bounces off walls. Keep out of its way.'),
  twosie: T('Dublici se face doi Noroiei mici când îl speli. Spală-i și pe ei.', 'Twosie turns into two Mudlets when washed. Wash them too.'),
  burrow: T('Cârtinoi iese din pământ unde vezi cercul. Dă-te la o parte, apoi stropește-l.', 'Burrowbud pops up where the ring is. Step away, then spray it.'),
  triplet: T('Trei-Stropi aruncă trei bulgări în evantai. Ocolește-i din vreme.', 'Triplet throws three balls in a fan. Go round them in good time.'),
  shieldy: T('Frunza lui Scutărel oprește apa. Ocolește-l și stropește-l din spate.', 'Leafshield’s leaf stops the water. Go round and spray it from behind.'),
  leapy: T('Țopăilă sare unde vezi cercul. Pleacă din cerc!', 'Leapy jumps to where the ring is. Leave the ring!'),
  drizzle: T('Ploiță cheamă o ploaie de noroi: mai multe cercuri deodată. Caută locul liber.', 'Drizzle calls a muddy rain: several rings at once. Find the free spot.'),
  dashy: T('Fuguță țâșnește de-a lungul liniei, apoi amețește. Atunci stropește-l.', 'Dashy darts along the line, then gets dizzy. Spray it then.'),
  puffer: T('Pufăilă împrăștie bulgări de jur împrejur. Stai departe: printre ei e loc.', 'Puffer scatters balls all round. Keep far: there is room between them.'),
  smudge: T('Mâzgălici lasă noroi pe jos: prin el mergi încet. Ocolește petele.', 'Smudge leaves mud on the ground: you walk slowly through it. Go round the patches.'),
  hen: T('Cloșca de noroi cheamă Noroiei mici. Spal-o pe ea întâi.', 'The Mud Hen calls Mudlets. Wash her first.'),
  patcher: T('Tencuilă pune noroiul la loc pe prietenii lui. Spală-l pe el întâi.', 'Patcher puts the mud back on its friends. Wash it first.'),
  mortar: T('Trei-Bulgări aruncă trei bulgări deodată. Privește toate cercurile.', 'Threeclod lobs three balls at once. Watch all the rings.'),
  ricochet: T('Bulgărele lui Ricoșel sare din pereți. Urmărește-l până se oprește.', 'Ricochet’s ball bounces off walls. Watch it until it stops.'),
  longshot: T('Lunganul țintește mult și aruncă iute. Când vezi linia lungă, mută-te.', 'Lanky aims long and throws fast. When you see the long line, move.'),
  biggie: T('Namilă tropăie și stropește în jurul lui. Stai în afara cercului mare.', 'Biggie stomps and splashes all round. Stay outside the big ring.'),
};
const BOSS_TIP = T('Cel mare își arată fiecare mișcare înainte: privește liniile și cercurile, apoi stropește-l când stă.', 'The big one shows every move first: watch the lines and the rings, then spray it while it rests.');

/** The first place, trail by trail: what each teaches, and who waits in each of its rooms. */
const FIRST: ReadonlyArray<{ title: Text; tip: Text; casts: ReadonlyArray<readonly KindId[]>; pick?: PickKind }> = [
  { title: T('Primii pași', 'First Steps'), tip: T('Mergi unde vrei. Când stai pe loc, stropitoarea pornește singură spre cel mai apropiat Noroieț.', 'Walk where you like. When you stand still, the sprayer starts by itself at the nearest Mudling.'), casts: [['pic'], ['pic', 'pic'], ['pic', 'pic'], ['pic', 'pic', 'pic'], ['pic', 'pic', 'pic'], ['pic', 'pic', 'pic', 'pic']] },
  { title: T('Poarta', 'The Gate'), tip: T('Când camera e curată, poarta se deschide și săgețile albe îți arată drumul. Treci prin ea spre camera următoare.', 'When a room is clean, its gate opens and white arrows show the way. Walk through it to the next room.'), casts: [['pic', 'pic'], ['pic', 'pic'], ['pic', 'pic', 'pic'], ['pic', 'pic', 'pic'], ['pic', 'pic', 'pic', 'pic']] },
  { title: T('Țâșnel', 'Squirt'), tip: KIND_TIPS.squirt!, casts: [['squirt'], ['pic', 'squirt'], ['pic', 'pic', 'pic'], ['squirt', 'pic', 'pic'], ['squirt', 'squirt'], ['squirt', 'squirt', 'pic']] },
  { title: T('Prima abilitate', 'The First Skill'), tip: T('Când bara se umple, alegi una din trei abilități. Rămân cu tine până la capătul potecii.', 'When the bar fills, you choose one of three skills. They stay with you to the end of the trail.'), casts: [['pic', 'pic'], ['squirt', 'pic'], ['pic', 'pic', 'pic'], ['squirt', 'pic', 'pic'], ['squirt', 'squirt', 'pic'], ['squirt', 'squirt', 'pic', 'pic']] },
  { title: T('Inimi', 'Hearts'), tip: T('Noroiul care te atinge îți ia o strălucire. O inimă ți-o dă înapoi: mergi peste ea.', 'Mud that lands on you takes one shine. A heart gives it back: walk over it.'), casts: [['squirt', 'pic'], ['squirt', 'squirt'], ['pic', 'pic', 'squirt'], ['squirt', 'squirt', 'pic'], ['squirt', 'squirt', 'pic', 'pic']], pick: 'heart' },
  { title: T('Bulgăraș', 'Clump'), tip: KIND_TIPS.clump!, casts: [['clump'], ['clump', 'pic'], ['pic', 'pic', 'pic'], ['clump', 'clump'], ['clump', 'squirt', 'pic'], ['clump', 'clump', 'pic', 'pic']] },
  { title: T('Toți trei', 'All Three'), tip: T('Mergi ca să te ferești, stai ca să stropești. Nu sta mult în același loc.', 'Walk to dodge, stand to spray. Do not stay long in one spot.'), casts: [['pic', 'squirt'], ['clump', 'pic', 'pic'], ['squirt', 'clump', 'pic'], ['squirt', 'clump', 'pic', 'pic'], ['squirt', 'squirt', 'clump']] },
  { title: BOSS_NAMES[0]!, tip: BOSS_TIP, casts: [['pic', 'squirt'], ['clump', 'pic', 'pic'], ['clump', 'squirt', 'pic'], []] },
];

/** The trails that only practise, five a place (seven in the last, which brings no new Mudling). */
const TRAILS: ReadonlyArray<readonly Text[]> = [
  [],
  [T('Printre morcovi', 'Among the Carrots'), T('Rândul de varză', 'The Cabbage Row'), T('Stratul de ceapă', 'The Onion Bed'), T('Mazărea cățărătoare', 'The Climbing Peas'), T('Dovlecii', 'The Pumpkins')],
  [T('Sub meri', 'Under the Apple Trees'), T('Perele căzute', 'The Fallen Pears'), T('Scara din livadă', 'The Orchard Ladder'), T('Prunii', 'The Plum Trees'), T('Coșurile pline', 'The Full Baskets')],
  [T('Pontonul', 'The Jetty'), T('Nuferii', 'The Water Lilies'), T('Pietrele ude', 'The Wet Stones'), T('Barca veche', 'The Old Boat'), T('Trestiile de la mal', 'The Shore Rushes')],
  [T('Intrarea în stuf', 'Into the Reeds'), T('Cărarea îngustă', 'The Narrow Path'), T('Cotitura', 'The Bend'), T('Luminișul din stuf', 'The Reed Clearing'), T('Puntea', 'The Footbridge')],
  [T('Poarta ogrăzii', 'The Yard Gate'), T('Căpițele', 'The Haystacks'), T('Jgheabul', 'The Trough'), T('Cotețul', 'The Coop'), T('Căruța', 'The Cart')],
  [T('Marginea pădurii', 'The Forest’s Edge'), T('Rădăcinile', 'The Roots'), T('Ciupercile', 'The Mushrooms'), T('Buștenii', 'The Logs'), T('Poiana ascunsă', 'The Hidden Glade')],
  [T('Vadul', 'The Ford'), T('Pietrele de pas', 'The Stepping Stones'), T('Cascada mică', 'The Little Falls'), T('Bolovanii', 'The Boulders'), T('Cotul pârâului', 'The Brook’s Bend')],
  [T('Poalele dealului', 'The Foot of the Hill'), T('Serpentina', 'The Winding Road'), T('Gardul de piatră', 'The Stone Fence'), T('Fântâna', 'The Well'), T('Culmea', 'The Hilltop')],
  [T('Coborâșul', 'The Way Down'), T('Marginea gropii', 'The Pit’s Edge'), T('Noroi până la glezne', 'Ankle-deep Mud'), T('Podețul de scânduri', 'The Plank Bridge'), T('Bălțile', 'The Puddles'), T('Alunecușul', 'The Slide'), T('Fundul gropii', 'The Bottom of the Pit')],
];

/** How many rooms a trail has, by its number in its place (the last counts its big one's room); in the second and third places, where few wait in a room, the short ones have more. */
const ROOMS = [4, 4, 5, 5, 5, 5, 6, 5] as const;
const ROOMS_EARLY = [5, 6, 6, 5, 5, 5, 6, 5] as const;

/** How the numbers grow along the path: the mud a Mudling carries, how quick it is, the drops it leaves. */
export const hpAt = (stage: number): number => 1 + 0.034 * (stage - 1);
/** (slow through the first three places, so that a small child has the time to see and to step aside) */
export const paceAt = (stage: number): number => Math.min(1.15, 0.86 + 0.004 * stage, 0.72 + 0.008 * stage);
export const coinAt = (stage: number): number => 0.55 + stage / 200;
/** The third place is where a small child, still in the first clothes, was stopped (D-207): fewer wait in its rooms, by a seventh from its third trail on, and by a little more on the way to its big one. */
const easeAt = (stage: number): number => (stage > 24 || stage < 17 ? 1 : stage < 19 ? 0.93 : stage < 24 ? 0.86 : 0.72);
/** A room's budget of Mudlings: more along the path, and more in a trail's later rooms. */
const budgetAt = (stage: number, room: number, final: boolean): number => (3.0 + 0.11 * stage) * (0.8 + 0.12 * room) * (final ? 1.2 : 1) * easeAt(stage);

/** The time of the third star, in seconds: what a sharp simulated player needs for such a trail, and four fifths more. */
const parOf = (rooms: readonly RoomPlan[], hpK: number, boss: boolean): number =>
  5 * Math.ceil((1.8 * (26 + 3.5 * rooms.length + 0.29 * rooms.reduce((a, r) => a + r.budget * hpK, 0) + (boss ? 10 : 0))) / 5);

/** The Mudlings met up to a trail: every earlier place's, and this place's as far as they have come. */
function kindsAt(place: number, index: number): KindId[] {
  const out: KindId[] = [];
  for (let p = 0; p < place; p++) out.push(...PLACE_KINDS[p]!);
  const own = PLACE_KINDS[place]!;
  if (place === 0) { out.push('pic'); if (index >= 3) out.push('squirt'); if (index >= 6) out.push('clump'); }
  else { if (own[0]) out.push(own[0]); if (index >= 4 && own[1]) out.push(own[1]); }
  return out;
}

function build(): LevelDef[] {
  const levels: LevelDef[] = [];
  for (let place = 0; place < 10; place++) {
    let practice = 0;
    for (let index = 1; index <= 8; index++) {
      const stage = place * 8 + index;
      const boss = index === 8;
      const fresh = place > 0 && !boss ? (index === 1 ? PLACE_KINDS[place]![0] : index === 4 ? PLACE_KINDS[place]![1] : undefined) : undefined;
      const first = place === 0 ? FIRST[index - 1]! : null;
      const n = first ? first.casts.length : (place < 3 ? ROOMS_EARLY : ROOMS)[index - 1]!;
      const rooms: RoomPlan[] = [];
      for (let k = 0; k < n; k++) {
        const final = k === n - 1;
        const cast = first ? first.casts[k]! : k === 0 && fresh ? [fresh] : undefined;
        rooms.push({
          // (the first place keeps to the plainest rooms; before a big one's room lies a heart)
          tpl: place === 0 ? [0, 1, 6, 8][(index + k) % 4]! : (stage * 3 + k * 7) % 10,
          budget: boss && final ? 0 : budgetAt(stage, k, final),
          boss: boss && final ? place : -1,
          ...(cast && !(boss && final) ? { cast } : {}),
          ...(first?.pick && k === 1 ? { pick: first.pick } : !first && ((k === 2 && index % 3 === 2) || (boss && k === n - 2)) ? { pick: 'heart' as const } : !first && k === 1 && index % 4 === 3 ? { pick: 'tank' as const } : {}),
        });
      }
      const title = first ? first.title : boss ? BOSS_NAMES[place]! : fresh ? KIND_NAMES[fresh] : TRAILS[place]![practice++]!;
      const tip = first ? first.tip : boss ? BOSS_TIP : fresh ? KIND_TIPS[fresh] : undefined;
      levels.push({
        id: `u${place + 1}-${index}`, unit: place + 1, index, ...(boss ? { boss: true } : {}), title, ...(tip ? { tip } : {}),
        place, stage, rooms, kinds: kindsAt(place, index), ...(fresh ? { fresh } : {}),
        hpK: hpAt(stage), paceK: paceAt(stage), coinK: coinAt(stage), par: parOf(rooms, hpAt(stage), boss),
      });
    }
  }
  return levels;
}

export const LEVELS: readonly LevelDef[] = build();
const BY_ID = new Map(LEVELS.map((l) => [l.id, l]));
export const levelById = (id: string): LevelDef | undefined => BY_ID.get(id);
/** A trail's number along the path, from 1 (0: not a trail). */
export const stageNumber = (id: string): number => BY_ID.get(id)?.stage ?? 0;
