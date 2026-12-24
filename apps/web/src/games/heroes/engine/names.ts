import type { GrumpId, HeroId, Text } from './types';

/**
 * The names of Heroes of the Meadow (D-197), Romanian first, English second: the heroes and their specials, the Grumps
 * and what each one does, the bosses and how to answer each, the twelve lands and their stages. What the camp alone
 * says (every move and trait in a sentence) is in camp/strings.ts, which loads with the camp.
 */
const t = (ro: string, en: string = ro): Text => ({ ro, en });
/** Pairs written as one line: `ro|ro|…` and `en|en|…`. */
const list = (ro: string, en: string): Text[] => { const e = en.split('|'); return ro.split('|').map((r, i) => t(r, e[i] ?? r)); };

export const HERO_NAMES: Record<HeroId, Text> = {
  tup: t('Țup'), martinel: t('Martinel'), ilinca: t('Ilinca'), zuzu: t('Zuzu'), oac: t('Oac'), ghimpi: t('Ghimpi', 'Bristle'), mimi: t('Mimi'),
  roni: t('Roni'), tibi: t('Tibi'), lulu: t('Lulu'), ula: t('Ula'), nori: t('Nori'), sori: t('Sori'), libi: t('Libi'), testi: t('Țesti', 'Shelly'),
  cioc: t('Cioc', 'Tok'), bubu: t('Bubu'), rica: t('Rica'), pufi: t('Pufi', 'Dozy'), lici: t('Lici', 'Glim'),
};
export const SPECIAL_NAMES: Record<HeroId, Text> = {
  tup: t('Salt-tumbă', 'Bunny Bounce'), martinel: t('Îmbrățișare de urs', 'Bear Hug'), ilinca: t('Frunza cu rouă', 'Dewy Leaf'), zuzu: t('Cântec de miere', 'Honey Tune'),
  oac: t('Marele pleosc', 'Big Splash'), ghimpi: t('Ghemul', 'Curl Up'), mimi: t('Inimioare', 'Little Hearts'), roni: t('Ploaie de confeti', 'Confetti Rain'),
  tibi: t('Plimbare cu zmeul', 'Kite Ride'), lulu: t('Jonglerie', 'Juggle'), ula: t('Ghicitoarea', 'The Riddle'), nori: t('Perna de nor', 'Cloud Pillow'),
  sori: t('Raza cea mare', 'Great Sunbeam'), libi: t('Sclipici', 'Glitter'), testi: t('Zid de carapace', 'Shell Wall'), cioc: t('Toc-toc-toc', 'Rat-a-tat'),
  bubu: t('Ritmul tobei', 'Drum Roll'), rica: t('Zbor razant', 'Swoop'), pufi: t('Ceai de tei', 'Linden Tea'), lici: t('Felinarul', 'The Lantern'),
};

export const FAMILY_NAMES: readonly Text[] = [t('Poiana', 'Meadow'), t('Iazul', 'Pond'), t('Pădurea', 'Forest'), t('Cerul', 'Sky')];
export const ROLE_NAMES = { guard: t('Paznic', 'Guard'), cheer: t('Veselitor', 'Cheerer'), toss: t('Aruncător', 'Tosser'), help: t('Ajutor', 'Helper'), trick: t('Șotios', 'Trickster') } as const;

export const GRUMP_NAMES: Record<GrumpId, Text> = {
  mof: t('Mofturel', 'Grumbler'), plici: t('Stropitor', 'Drizzler'), puf: t('Pufăilă', 'Puffer'), iute: t('Fuguță', 'Sprinter'), ploaie: t('Norișor de ploaie', 'Rain Cloud'),
  oglinda: t('Oglinjoară', 'Mirror Grump'), ghem: t('Ghemotoc', 'Lump'), tuna: t('Bubuilă', 'Thunderer'), ceata: t('Cețuc', 'Foggy'), bocet: t('Bocitor', 'Whiner'),
  gheata: t('Gerilă', 'Frosty'), vartej: t('Vârtejel', 'Whirl'), umbra: t('Umbrel', 'Shade'), geaman: t('Gemenel', 'Twin'), ecou: t('Ecou', 'Echo'), stea: t('Steluță ursuză', 'Sulky Star'),
  mini: t('Mofturică', 'Little Grump'), boss: t('Mofturosul cel mare', 'the Big Grump'),
};
/** Each kind's one habit, and what to do about it: the tip of the stage that brings it, and its line in the camp. */
export const GRUMP_HABIT: Record<Exclude<GrumpId, 'mini' | 'boss'>, Text> = {
  mof: t('Mofturel se bosumflă la cine îi stă cel mai aproape.', 'A Grumbler sulks at whoever stands nearest.'),
  plici: t('Stropitorul se bosumflă de departe. Eroii tăi din spate ajung și ei la el.', 'A Drizzler sulks from far away. Your heroes at the back can reach it too.'),
  puf: t('Pufăilă își apără vecinii cu un scut. Pune un veselitor pe rândul lui, ca să-l înveselească primul.', 'A Puffer shields its neighbours. Put a cheerer in its row to cheer it up first.'),
  iute: t('Fuguță aleargă la eroul din spate. Ține-ți ajutorul lângă un paznic.', 'A Sprinter runs to your hero at the back. Keep your helper next to a guard.'),
  ploaie: t('Norișorul de ploaie îi încetinește pe eroi. Un ajutor ridică norii de pe prieteni.', 'A Rain Cloud slows heroes down. A helper lifts the clouds off friends.'),
  oglinda: t('Oglinjoara copiază ultima scânteie folosită. Înveselește-o întâi sau alege bine momentul.', 'A Mirror Grump copies the last special used. Cheer it up first, or pick your moment.'),
  ghem: t('Ghemotoc are multă bosumflare. Scânteile veselitorilor îl dau gata mai repede.', 'A Lump has a lot of sulk. The cheerers’ specials get through it faster.'),
  tuna: t('La a treia bosumflare, Bubuilă îi atinge pe toți cei de lângă țintă. Nu-ți înghesui eroii.', 'A Thunderer’s every third sulk reaches everyone beside its target. Do not crowd your heroes.'),
  ceata: t('Cețuc pune un nor pe un erou, care înveselește mai slab. Ajutoarele îl ridică.', 'Foggy puts a cloud on a hero, who then cheers less. Helpers lift it.'),
  bocet: t('Bocitorul le dă înapoi bosumflarea celorlalți. Aruncătorii ajung la el în spate.', 'A Whiner gives the others their sulk back. Tossers reach it at the back.'),
  gheata: t('La a patra bosumflare, Gerilă oprește un erou în loc pentru o clipă.', 'A Frosty’s every fourth sulk stops a hero for a moment.'),
  vartej: t('Vârtejel își împinge ținta înapoi. Paznicii se întorc repede în față.', 'A Whirl pushes its target back. Guards walk back to the front quickly.'),
  umbra: t('Umbrel se ascunde din când în când. Păstrează scânteile pentru când se arată.', 'A Shade hides now and then. Keep your specials for when it shows itself.'),
  geaman: t('Gemenel, odată înveselit, lasă în urmă doi Mofturici mici.', 'A Twin, once cheered up, leaves two Little Grumps behind.'),
  ecou: t('Ecou se grăbește tot mai tare pe măsură ce prietenii lui pleacă. Înveselește-l devreme.', 'An Echo hurries more and more as its friends leave. Cheer it up early.'),
  stea: t('Steluța ursuză golește scânteile eroilor. Folosește-le cum se umplu.', 'A Sulky Star empties your heroes’ sparks. Use them as soon as they fill.'),
};

export const BOSS_NAMES: readonly Text[] = [
  t('Moftan cel Mare', 'Big Pout'), t('Baltazar Pleosc', 'Baltazar Splash'), t('Frunzărilă', 'Leafy Grouch'), t('Spic Țâfnos', 'Huffy Wheat-Ear'), t('Bolovan Bosumflat', 'Sulky Boulder'), t('Acrișor', 'Sourpuss'),
  t('Vâltoare', 'Whirlpool'), t('Conilă', 'Old Pinecone'), t('Ecoul Munților', 'the Mountain Echo'), t('Tunetilă', 'Thunderhead'), t('Luna Morocănoasă', 'the Grumpy Moon'), t('Vântul Vâjâilă', 'Bluster the Wind'),
];
/** What each boss does when it puffs up, and how to answer. */
/** The good moments, where they are new: the second land's second stage; and on every stage with a great move. */
export const MOMENT_TIP: Text = t('De aici, în fiecare etapă un Mofturos se umflă o dată. Un scut ridicat chiar atunci oprește jumătate, o șotie îl oprește de tot.', 'From here on, one Grump puffs up once in every stage. A shield raised just then stops half of it, a trick stops it all.');
/** How the Grumps stand in the stages that have a way of their own (levels.ts, `FORMS`), and what is good to do there. */
export const FORM_TIPS = {
  same: t('Aici sunt toți la fel: ce merge cu unul merge cu toți.', 'They are all the same here: what works on one works on all.'),
  sides: t('Rândul din mijloc e gol: ei vin pe sus și pe jos.', 'The middle row is empty: they come along the top and the bottom.'),
  near: t('Stau strânși în față, iar în spate nu e nimeni. Pune-ți paznicul în față!', 'They crowd together in front, with nobody at the back. Put your guard in front!'),
  wall: t('Trei stau în față ca un zid, iar ceilalți vin din spatele lor. Scânteile care ajung la mai mulți sunt bune aici.', 'Three stand in front like a wall, and the others come from behind it. Specials that reach several are good here.'),
  few: t('Sunt numai trei, dar tare greu de urnit. Ai răbdare cu ei!', 'There are only three, but they are very hard to budge. Be patient with them!'),
  pairs: t('Au venit perechi: în spatele fiecăruia stă unul la fel ca el.', 'They came in pairs: behind each one stands another just like it.'),
  middle: t('Un Ghemotoc stă în mijloc, iar ceilalți s-au așezat în jurul lui.', 'A Lump sits in the middle, and the others stand around it.'),
  arrow: t('Stau ca o săgeată: unul vine primul, iar ceilalți se desfac în spatele lui.', 'They stand like an arrow: one comes first, and the others spread out behind it.'),
  far: t('Primul lor rând e gol: stau toți mai în spate și îți vin din depărtare.', 'Their front line is empty: they all stand further back and come from a distance.'),
  corners: t('Stau în cele patru colțuri, departe unul de altul. Înveselește-i pe rând.', 'They stand in the four corners, far from each other. Cheer them up one at a time.'),
  row: t('Stau la rând pe mijloc, unul în spatele altuia. Pune-ți paznicul în dreptul lor.', 'They stand in line along the middle, one behind another. Put your guard right across from them.'),
  full: t('Toate locurile sunt pline: sunt nouă deodată, dar fiecare e mai puțin bosumflat.', 'Every spot is taken: there are nine at once, but each of them sulks a little less.'),
  pond: t('Toți sunt din familia Iazului: eroii din Poiană îi înveselesc cel mai bine.', 'They are all of the Pond family: Meadow heroes cheer them best.'),
  forest: t('Toți sunt din familia Pădurii: eroii din Iaz îi înveselesc cel mai bine.', 'They are all of the Forest family: Pond heroes cheer them best.'),
  sky: t('Toți sunt din familia Cerului: eroii din Pădure îi înveselesc cel mai bine.', 'They are all of the Sky family: Forest heroes cheer them best.'),
  meadow: t('Toți sunt din familia Poienii: eroii din Cer îi înveselesc cel mai bine.', 'They are all of the Meadow family: Sky heroes cheer them best.'),
} as const;
export const GREAT_TIP: Text = t('Aici vine o bosumflare mare: păstrează un scut sau o șotie pentru clipa în care un Mofturos se umflă.', 'A big sulk is coming here: keep a shield or a trick for the moment a Grump puffs up.');
export const GREAT_TOO: Text = t('Și vine o bosumflare mare: păstrează un scut sau o șotie.', 'And a big sulk is coming: keep a shield or a trick.');

export const BOSS_TIPS: readonly Text[] = [
  t('Când se umflă, urmează o bosumflare mare pentru toți. Ține un scut sau o frunză cu rouă pentru atunci.', 'When it puffs up, a big sulk for everyone follows. Keep a shield or a dewy leaf for that moment.'),
  t('Valul lui îi împinge pe toți înapoi și îi încetinește. Un șotios care îl zăpăcește la timp oprește valul.', 'Its wave pushes everyone back and slows them. A trickster who dazzles it in time stops the wave.'),
  t('Cheamă Mofturici în ajutor. Scânteile care ating mai mulți îi înveselesc repede.', 'It calls Little Grumps to help. Specials that reach several cheer them up quickly.'),
  t('Îl zăpăcește pe eroul cu scânteia cea mai plină. Nu ține scânteile: folosește-le!', 'It dazzles the hero with the fullest spark. Do not hoard your specials: use them!'),
  t('Se face ghem sub un scut. Dacă scutul rămâne întreg, urmează o bosumflare mare: sparge-l cu scântei!', 'It curls up under a shield. If the shield stays whole, a big sulk follows: break it with specials!'),
  t('Îi acrește pe toți: eroii înveselesc mai slab. O frunză cu rouă sau o pernă de nor ridică norii.', 'It sours everyone: heroes cheer less. A dewy leaf or a cloud pillow lifts the clouds.'),
  t('Îl trage în față pe eroul din spate. Un scut pe cel mai slab îl ține pe picioare.', 'It pulls your back hero to the front. A shield on the weakest keeps it going.'),
  t('Plouă cu conuri peste trei eroi la întâmplare. Ajutoarele au de lucru!', 'It rains cones on three heroes at random. Helpers are kept busy!'),
  t('Copiază fiecare scânteie. Scânteile care înveselesc primesc un răspuns mic; alege-le pe cele bune.', 'It copies every special. Cheering specials get a small answer back; choose the good ones.'),
  t('Se încarcă mult timp, apoi tună peste toți. Zăpăcește-l cât se încarcă și tunetul nu mai vine.', 'It charges for a long time, then thunders over everyone. Dazzle it while it charges and the thunder never comes.'),
  t('Îl adoarme pe cel mai voinic erou și își recapătă bosumflarea. Ridică-i norul și ține-te de ea.', 'It lulls your sturdiest hero to sleep and gets some sulk back. Lift the cloud and keep at it.'),
  t('Vântul face pe rând de toate: val, Mofturici și tunet. Folosește tot ce ai învățat pe drum.', 'The Wind does it all in turn: a wave, Little Grumps and thunder. Use everything the road has taught you.'),
];

export const UNIT_NAMES: readonly Text[] = [
  t('Poiana', 'The Meadow'), t('Iazul', 'The Pond'), t('Pădurea de mesteceni', 'The Birch Forest'), t('Lanul de grâu', 'The Wheat Field'), t('Dealurile', 'The Hills'), t('Livada', 'The Orchard'),
  t('Râul', 'The River'), t('Pădurea de brazi', 'The Pine Forest'), t('Pajiștea de munte', 'The Mountain Meadow'), t('Vârfurile norilor', 'The Cloud Tops'), t('Cerul nopții', 'The Night Sky'), t('Castelul vântului', 'The Wind’s Castle'),
];
export const UNIT_ABOUT: readonly Text[] = [
  t('Un vânt năzdrăvan a împrăștiat Mofturoșii prin poiană. Așază-ți echipa și înveselește-i!', 'A blustery wind has scattered the Grumps over the meadow. Place your team and cheer them up!'),
  t('La iaz, Mofturoșii stropesc de departe și dau fuga la cei din spate.', 'By the pond the Grumps splash from afar and run for whoever stands at the back.'),
  t('Printre mesteceni stau Ghemotoci greu de urnit și Oglinjoare care te copiază.', 'Among the birches sit Lumps that are hard to budge and Mirror Grumps that copy you.'),
  t('În lanul de grâu bubuie: nu-ți ține eroii prea aproape unul de altul.', 'It rumbles in the wheat field: do not keep your heroes too close together.'),
  t('Pe dealuri e ceață, iar Bocitorii își consolează prietenii.', 'The hills are foggy, and the Whiners comfort their friends.'),
  t('În livadă a dat un ger mic, care îi oprește pe eroi în loc.', 'A little frost has come to the orchard, and it stops heroes in their tracks.'),
  t('Pe malul râului, Vârtejeii îi împing pe toți înapoi.', 'On the river bank the Whirls push everyone back.'),
  t('Printre brazi, Umbreii se ascund și se arată când nu te aștepți.', 'Among the pines the Shades hide and show up when you least expect it.'),
  t('Sus, pe pajiște, fiecare Gemenel lasă în urmă doi Mofturici.', 'Up on the high meadow every Twin leaves two Little Grumps behind.'),
  t('Deasupra norilor, Ecourile se grăbesc tot mai tare.', 'Above the clouds the Echoes hurry more and more.'),
  t('Pe cerul nopții, Steluțele ursuze sting scânteile eroilor.', 'In the night sky the Sulky Stars put out your heroes’ sparks.'),
  t('În castelul lui, Vântul Vâjâilă i-a strâns pe toți Mofturoșii. E timpul să-l înveselim și pe el!', 'In its castle, Bluster the Wind has gathered all the Grumps. Time to cheer the Wind up too!'),
];

/** The seven stages before each land's boss, by name. */
export const STAGE_NAMES: ReadonlyArray<readonly Text[]> = [
  list('Primii Mofturoși|Față și spate|Scânteia|Ajutoarele|Familiile|Pufăilă|Toată poiana', 'First Grumps|Front and Back|The Spark|Helpers|Families|The Puffer|The Whole Meadow'),
  list('Malul|Trestiile|Puntea|Nuferii|Insula|Stuful|Cascada mică', 'The Shore|The Reeds|The Footbridge|The Water Lilies|The Island|The Rushes|The Little Waterfall'),
  list('Cărarea|Luminișul|Buturuga|Ciupercile|Izvorul|Tufișul|Mesteacănul bătrân', 'The Path|The Clearing|The Log|The Mushrooms|The Spring|The Thicket|The Old Birch'),
  list('Marginea lanului|Macii|Sperietoarea|Căpița|Moara|Cărăruia|Holda aurie', 'The Field’s Edge|The Poppies|The Scarecrow|The Haystack|The Mill|The Lane|The Golden Crop'),
  list('Poala dealului|Stâna|Pârleazul|Cireșul|Creasta|Podgoria|Vârful dealului', 'The Foot of the Hill|The Sheepfold|The Stile|The Cherry Tree|The Ridge|The Vineyard|The Hilltop'),
  list('Poarta livezii|Merii|Stupii|Prunii|Leagănul|Perii|Nucul', 'The Orchard Gate|The Apple Trees|The Beehives|The Plum Trees|The Swing|The Pear Trees|The Walnut Tree'),
  list('Vadul|Pietrele|Sălciile|Podul|Cotul râului|Barca|Moara de apă', 'The Ford|The Stepping Stones|The Willows|The Bridge|The River Bend|The Boat|The Water Mill'),
  list('Poteca|Brazii|Conurile|Cabana|Mușchiul|Râpa|Bradul înalt', 'The Trail|The Firs|The Cones|The Cabin|The Moss|The Ravine|The Tall Fir'),
  list('Urcușul|Florile de colț|Izvorul rece|Stânca|Jnepenii|Șaua|Lacul de sus', 'The Climb|The Edelweiss|The Cold Spring|The Rock|The Dwarf Pines|The Saddle|The High Lake'),
  list('Scara de nori|Norul pufos|Curcubeul|Zmeele|Norul lung|Puntea de ceață|Norul cel mare', 'The Cloud Stair|The Fluffy Cloud|The Rainbow|The Kites|The Long Cloud|The Mist Bridge|The Great Cloud'),
  list('Amurgul|Prima stea|Licuricii|Calea Lactee|Cometa|Carul Mare|Miezul nopții', 'Dusk|The First Star|The Fireflies|The Milky Way|The Comet|The Plough|Midnight'),
  list('Podul castelului|Poarta|Curtea|Scara|Sala vânturilor|Turnul|Ușa cea mare', 'The Castle Bridge|The Gate|The Courtyard|The Stairs|The Hall of Winds|The Tower|The Great Door'),
];

/** The first land's tips: one idea a stage. */
export const FIRST_TIPS: readonly Text[] = [
  t('Trage un erou pe un loc din grilă sau atinge eroul și apoi locul. Când ești gata, apasă „Hai!”: meciul se joacă singur.', 'Drag a hero to a spot on the grid, or tap the hero and then the spot. When you are ready press “Go!”: the match plays by itself.'),
  t('Coloana din față e lângă Mofturoși. Pune paznicul în față: el îi atrage. Ajutorul stă cel mai bine în spate.', 'The front column is next to the Grumps. Put the guard in front: it draws them. The helper is safest at the back.'),
  t('Fiecare mișcare umple scânteia eroului. Când portretul lui strălucește, atinge-l și eroul își face mișcarea specială.', 'Every move fills a hero’s spark. When its portrait glows, tap it and the hero makes its special move.'),
  t('Ilinca le dă înapoi voia bună prietenilor. Scânteia ei îi ajută pe toți deodată: păstreaz-o pentru când e nevoie.', 'Ilinca gives friends their pep back. Her special helps everyone at once: keep it for when it is needed.'),
  t('Fiecare familie o înveselește mai bine pe următoarea din roată: Poiana pe Iaz, Iazul pe Pădure, Pădurea pe Cer, Cerul pe Poiană.', 'Each family cheers the next one on the wheel better: Meadow cheers Pond, Pond cheers Forest, Forest cheers Sky, Sky cheers Meadow.'),
  GRUMP_HABIT.puf,
  t('Butonul „Cea mai bună echipă” așază singur eroii. „Auto” folosește scânteile în locul tău, dar tu alegi momentul mai bine.', 'The “Best team” key places the heroes for you. “Auto” uses the specials for you, but you pick the moment better.'),
];
