import { enCount, roCount } from '../../kit/strings';
import type { Locale, Text } from '../../kit/types';
import type { HeroId, Role } from '../engine/types';

/**
 * The camp's words for Heroes of the Meadow (D-197), Romanian first, English second. A file apart from the play
 * screen's (strings.ts): it loads with the camp. Every move, special, trait, talent and piece of gear is said in a
 * line a seven-year-old can read, with the number it changes.
 */
const t = (ro: string, en: string): Text => ({ ro, en });

/** What each hero is, in a word or two. */
export const HERO_WHAT: Record<HeroId, Text> = {
  tup: t('iepurașul', 'the rabbit'), martinel: t('ursulețul', 'the bear'), ilinca: t('omida', 'the caterpillar'), zuzu: t('albina cu fluier de miere', 'the bee with a honey flute'),
  oac: t('broscuțul', 'the frog'), ghimpi: t('ariciul', 'the hedgehog'), mimi: t('inimioara', 'the little heart'), roni: t('veverița cu confeti', 'the squirrel with confetti'),
  tibi: t('cârtița cu zmeu', 'the mole with a kite'), lulu: t('vidra jongler', 'the juggling otter'), ula: t('bufnița cu ghicitori', 'the owl with riddles'), nori: t('norișorul', 'the little cloud'),
  sori: t('soarele', 'the sun'), libi: t('libelula', 'the dragonfly'), testi: t('broasca țestoasă', 'the turtle'), cioc: t('ciocănitoarea', 'the woodpecker'),
  bubu: t('melcul cu tobă', 'the snail with a drum'), rica: t('rândunica', 'the swallow'), pufi: t('pârșul cu ceainic', 'the dormouse with a teapot'), lici: t('licuriciul cu felinar', 'the firefly with a lantern'),
};

/** What a hero of each role does by itself, move after move. */
export const ROLE_MOVE: Record<Role, Text> = {
  guard: t('Stă în față și îi înveselește pe cei de lângă el. Mofturoșii se bosumflă întâi la el, iar el simte doar patru cincimi.', 'Stands in front and cheers whoever is next to it. Grumps sulk at it first, and it feels only four fifths.'),
  cheer: t('Merge la cel mai apropiat Mofturos și îl înveselește tare, de aproape.', 'Walks up to the nearest Grump and cheers it hard, up close.'),
  toss: t('Aruncă de departe: înveselește ținta și încă doi Mofturoși de lângă ea.', 'Tosses from afar: cheers its target and two more Grumps beside it.'),
  help: t('Îi redă voia bună prietenului care are cea mai puțină și îi ridică norii. Când toți sunt bine, înveselește și el.', 'Gives pep back to the friend who has the least and lifts its clouds. When everyone is fine, it cheers too.'),
  trick: t('Înveselește de la mijloc și îi face ținței o șotie.', 'Cheers from the middle and plays a trick on its target.'),
};
/** A trickster's own trick, added to its role's line. */
export const TRICK_MOVE: Partial<Record<HeroId, Text>> = {
  tibi: t('Șotia lui: își împinge ținta un pic înapoi.', 'Its trick: nudges the target a little way back.'),
  libi: t('Șotia ei: își încetinește ținta.', 'Its trick: slows the target down.'),
  ula: t('Șotia ei: își însemnează ținta, care e înveselită cu 20% mai ușor.', 'Its trick: marks the target, which is cheered 20% more easily.'),
  lici: t('Șotia lui: umple puțin scânteia prietenului care o are cel mai goală.', 'Its trick: fills a little of the spark of the friend whose spark is emptiest.'),
};

export const SPECIAL_ABOUT: Record<HeroId, Text> = {
  tup: t('Un salt mare: înveselește ținta de două ori mai tare și pe toți cei de lângă ea.', 'A great leap: cheers the target twice as hard, and everyone beside it.'),
  martinel: t('Scut pentru toată echipa (16% din voia bună, 6 secunde) și veselie pentru Mofturoșii de lângă el.', 'A shield for the whole team (16% of pep, 6 seconds) and a cheer for the Grumps next to him.'),
  ilinca: t('Toată echipa primește multă voie bună înapoi și scapă de nori.', 'The whole team gets a lot of pep back and is rid of its clouds.'),
  zuzu: t('Un cântec pentru toți Mofturoșii: îi înveselește și îi încetinește 2,5 secunde.', 'A tune for all the Grumps: cheers them and slows them for 2.5 seconds.'),
  oac: t('Un pleosc uriaș: înveselește ținta și pe cei de lângă ea, îi împinge înapoi și îi încetinește.', 'A huge splash: cheers the target and those beside it, pushes them back and slows them.'),
  ghimpi: t('Se face ghem: un scut mare pentru el (40%, 7 secunde) și veselie pentru cei de lângă el.', 'Curls up: a big shield for itself (40%, 7 seconds) and a cheer for those next to it.'),
  mimi: t('Inimioare pentru toți: voie bună înapoi și 20% mai multă veselie timp de 6 secunde.', 'Hearts for everyone: pep back, and 20% more cheer for 6 seconds.'),
  roni: t('Confeti peste tot: înveselește tare Mofturosul cel mai din spate și puțin pe toți ceilalți.', 'Confetti everywhere: cheers the Grump furthest back hard, and all the others a little.'),
  tibi: t('Ia cu zmeul Mofturosul cel mai din spate, îl aduce în față, îl zăpăcește 3 secunde și îl înveselește.', 'Takes the Grump furthest back for a kite ride: brings it to the front, dazzles it for 3 seconds and cheers it.'),
  lulu: t('Jonglează: de două ori la rând înveselește trei Mofturoși la întâmplare.', 'Juggles: twice in a row it cheers three Grumps picked by chance.'),
  ula: t('O ghicitoare pentru cel mai bosumflat: îl zăpăcește 4,5 secunde, îl însemnează și îl înveselește.', 'A riddle for the sulkiest one: dazzles it for 4.5 seconds, marks it and cheers it.'),
  nori: t('Perne de nor: scut pentru toată echipa (14%, 7 secunde) și niciun nor pe prieteni.', 'Cloud pillows: a shield for the whole team (14%, 7 seconds) and no clouds left on friends.'),
  sori: t('O rază mare peste tot câmpul: îi înveselește tare pe toți Mofturoșii.', 'A great beam across the field: cheers all the Grumps hard.'),
  libi: t('Sclipici în ochi: îi zăpăcește pe toți Mofturoșii 2,4 secunde și îi înveselește puțin.', 'Glitter in their eyes: dazzles all the Grumps for 2.4 seconds and cheers them a little.'),
  testi: t('Zid de carapace: scut mare (30%, 7 secunde) pentru ea și pentru cei doi prieteni cu cea mai puțină voie bună.', 'A wall of shell: a big shield (30%, 7 seconds) for itself and the two friends with the least pep.'),
  cioc: t('Toc-toc-toc: îl înveselește de patru ori mai tare pe cel mai bosumflat Mofturos.', 'Rat-a-tat: cheers the sulkiest Grump four times as hard.'),
  bubu: t('Ritm de tobă: toată echipa se mișcă mai repede 6 secunde și primește voie bună înapoi.', 'A drum roll: the whole team moves faster for 6 seconds and gets pep back.'),
  rica: t('Zboară de-a lungul rândului: îi înveselește tare pe toți Mofturoșii din rândul țintei.', 'Swoops along the row: cheers every Grump in its target’s row hard.'),
  pufi: t('Ceai cald: ridică un prieten care se odihnește, îi dă multă voie bună celui mai obosit și un scut.', 'Warm tea: gets a resting friend up, gives the most tired one a lot of pep, and a shield.'),
  lici: t('Felinarul: umple cu un sfert scânteile echipei și îi zăpăcește pe cei mai apropiați trei Mofturoși.', 'The lantern: fills the team’s sparks by a quarter and dazzles the three nearest Grumps.'),
};

export const TRAIT_ABOUT: Record<HeroId, Text> = {
  tup: t('La fiecare a treia mișcare înveselește dublu.', 'Every third move cheers double.'),
  martinel: t('Simte cu 15% mai puțin din fiecare bosumflare.', 'Feels 15% less of every sulk.'),
  ilinca: t('Prietenul căruia îi redă voia bună primește și un scut mic.', 'The friend it gives pep to gets a small shield too.'),
  zuzu: t('Înveselește cu 15% mai tare Mofturoșii încetiniți.', 'Cheers slowed Grumps 15% harder.'),
  oac: t('Cât are peste 60% voie bună, înveselește cu 20% mai tare.', 'While it has over 60% pep, it cheers 20% harder.'),
  ghimpi: t('Cine se bosumflă la el de aproape e înveselit puțin pe loc.', 'Whoever sulks at it from close by is cheered a little at once.'),
  mimi: t('Prietenul căruia îi redă voia bună primește și puțină scânteie.', 'The friend it gives pep to gets a little spark too.'),
  roni: t('Înveselește cu 20% mai tare Mofturoșii care sunt încă foarte bosumflați.', 'Cheers Grumps that are still very sulky 20% harder.'),
  tibi: t('La fiecare a patra mișcare își zăpăcește ținta o secundă.', 'Every fourth move dazzles its target for a second.'),
  lulu: t('Mișcarea ei ajunge la trei Mofturoși de lângă țintă, nu la doi.', 'Its move reaches three Grumps beside the target, not two.'),
  ula: t('Scânteia ei se umple cu 20% mai repede.', 'Its spark fills 20% faster.'),
  nori: t('Își recapătă singur puțină voie bună, tot timpul.', 'Gets a little pep back by itself, all the time.'),
  sori: t('Avantajul lui de familie e și mai mare: 40% în loc de 25%.', 'Its family advantage is bigger still: 40% instead of 25%.'),
  libi: t('Zăpăceala ei ține cu o secundă mai mult.', 'Its dazzle lasts a second longer.'),
  testi: t('Începe meciul cu un scut de 20%.', 'Starts the match with a 20% shield.'),
  cioc: t('Fiecare mișcare e mai tare decât cea dinainte, până la +30%.', 'Each move is harder than the one before, up to +30%.'),
  bubu: t('Redă cu 25% mai multă voie bună prietenilor care au sub jumătate.', 'Gives 25% more pep back to friends under half.'),
  rica: t('Merge mai repede, iar prima ei mișcare vine imediat și e dublă.', 'Walks faster, and its first move comes at once and is double.'),
  pufi: t('Toată echipa începe meciul cu puțină scânteie.', 'The whole team starts the match with a little spark.'),
  lici: t('Înveselește cu 25% mai tare Mofturoșii zăpăciți.', 'Cheers dazzled Grumps 25% harder.'),
};

/** The twelve talents, three paths of four: the heart, the cheer and the spark. */
export const TALENT_PATHS: readonly Text[] = [t('Inimă', 'Heart'), t('Veselie', 'Cheer'), t('Scânteie', 'Spark')];
export const TALENTS: ReadonlyArray<{ name: Text; about: Text }> = [
  { name: t('Inimi mari', 'Big Hearts'), about: t('+8% voie bună pentru toți eroii.', '+8% pep for every hero.') },
  { name: t('Mâini calde', 'Warm Hands'), about: t('Ajutoarele redau cu 15% mai multă voie bună.', 'Helpers give 15% more pep back.') },
  { name: t('Pernuțe', 'Cushions'), about: t('Fiecare erou începe meciul cu un scut de 12%.', 'Every hero starts the match with a 12% shield.') },
  { name: t('Al doilea suflu', 'Second Wind'), about: t('O dată pe meci, primul erou care ar rămâne fără voie bună rămâne în picioare.', 'Once a match, the first hero who would run out of pep stays up.') },
  { name: t('Chef de joacă', 'Playful'), about: t('+6% veselie pentru toți eroii.', '+6% cheer for every hero.') },
  { name: t('Roata se învârte', 'The Wheel Turns'), about: t('Avantajul de familie crește de la 25% la 35%.', 'The family advantage grows from 25% to 35%.') },
  { name: t('Pas vioi', 'Quick Step'), about: t('Eroii își fac mișcările cu 8% mai des.', 'Heroes make their moves 8% more often.') },
  { name: t('Voie bună mare', 'Great Cheer'), about: t('Încă +10% veselie pentru toți eroii.', 'Another +10% cheer for every hero.') },
  { name: t('Scânteie din start', 'A Head Start'), about: t('Fiecare erou începe meciul cu scânteia plină pe o treime.', 'Every hero starts the match with its spark a third full.') },
  { name: t('Scântei iuți', 'Quick Sparks'), about: t('Scânteile se umplu cu 15% mai repede.', 'Sparks fill 15% faster.') },
  { name: t('Scântei mari', 'Big Sparks'), about: t('Mișcările speciale sunt cu 12% mai tari.', 'Specials are 12% stronger.') },
  { name: t('Jar', 'Embers'), about: t('După o mișcare specială, scânteia rămâne plină pe o cincime.', 'After a special, the spark stays a fifth full.') },
];

/** The gear of each role, in the roles' order, and what each tier is called. */
export const GEAR_NAMES: readonly Text[] = [t('Pernuță', 'Cushion'), t('Zurgălăi', 'Jingle Bells'), t('Săculeț', 'Pouch'), t('Coșuleț', 'Basket'), t('Pălărie', 'Hat')];
export const TIER_NAMES: readonly Text[] = [t('cu buline', 'with dots'), t('cu dungi', 'with stripes'), t('cu stele', 'with stars'), t('de aur', 'in gold'), t('curcubeu', 'in rainbow colours')];
export const ROLES_PLURAL: Record<Role, Text> = {
  guard: t('paznici', 'guards'), cheer: t('veselitori', 'cheerers'), toss: t('aruncători', 'tossers'), help: t('ajutoare', 'helpers'), trick: t('șotioși', 'tricksters'),
};

export interface CampStrings {
  tabs: { team: string; gear: string; shop: string; label: string };
  coins: (n: number) => string;
  points: (n: number) => string;
  stars: (n: number) => string;
  price: (n: number) => string;
  pricePoints: (n: number) => string;
  buy: string; bought: string; max: string; short: (n: number) => string; shortPoints: (n: number) => string;
  team: {
    roster: string; open: (name: string) => string; here: string; notYet: string;
    joinsAfter: (unit: number, land: string) => string; byChoice: (stars: number) => string; starter: string;
    choiceTitle: string; choiceAbout: string; choose: (name: string) => string; chose: (name: string) => string;
    nextChoice: (at: number, have: number) => string; noChoice: string;
    role: string; family: string; move: string; special: string; trait: string; traitAt: (level: number) => string; traitOpen: string;
    pep: string; power: string; friendship: string; badges: (n: number) => string;
    raise: (stars: number, price: number) => string; raised: (name: string, stars: number) => string; needBadges: (n: number) => string; topStars: string;
    starAbout: string; wheel: string; bonuses: string; back: string; badgeFrom: (unit: number, stage: number, title: string) => string; badgeNone: string;
  };
  gear: { about: string; tier: (n: number) => string; none: string; effect: (role: string, percent: number) => string; worn: (names: string) => string; nobody: string; next: (name: string) => string; got: (name: string) => string };
  shop: {
    level: string; levelNow: (n: number) => string; levelAbout: string; levelUp: (n: number) => string; levelGot: (n: number) => string; opens: (names: string) => string;
    /** What the road itself will teach the team, while that is more than it has. */
    road: (land: number, level: number) => string;
    gear: string; talents: string; talentsAbout: string; talentGot: (name: string) => string; locked: string; earn: string;
  };
}

export const CAMP: Record<Locale, CampStrings> = {
  ro: {
    tabs: { team: 'Echipa', gear: 'Echipament', shop: 'Magazin', label: 'Tabăra' },
    coins: (n) => roCount(n, 'bănuț', 'bănuți'),
    points: (n) => roCount(n, 'punct de talent', 'puncte de talent'),
    stars: (n) => roCount(n, 'stea', 'stele'),
    price: (n) => roCount(n, 'bănuț', 'bănuți'),
    pricePoints: (n) => roCount(n, 'punct', 'puncte'),
    buy: 'Cumpără', bought: 'Luat', max: 'La maximum', short: (n) => `Îți mai trebuie ${roCount(n, 'bănuț', 'bănuți')}.`, shortPoints: (n) => `Îți mai trebuie ${roCount(n, 'punct', 'puncte')}.`,
    team: {
      roster: 'Toți eroii', open: (name) => `Pagina lui ${name}`, here: 'în echipă', notYet: 'încă nu a venit',
      joinsAfter: (unit, land) => `Vine după căpetenia din ținutul ${unit}: ${land}.`, byChoice: (stars) => `Îl poți alege în tabără: o alegere la fiecare ${stars} stele.`, starter: 'E cu tine de la început.',
      choiceTitle: 'Alege un erou', choiceAbout: 'Ai strâns destule stele: unul dintre acești trei prieteni vine în echipă. Tu alegi care. Ceilalți te așteaptă la alegerea următoare.',
      choose: (name) => `Alege: ${name}`, chose: (name) => `${name} a venit în echipă!`,
      nextChoice: (at, have) => `Următoarea alegere: la ${at} stele (ai ${have}).`, noChoice: 'Toți prietenii la alegere sunt deja în echipă.',
      role: 'Rol', family: 'Familie', move: 'Mișcarea', special: 'Scânteia', trait: 'Darul', traitAt: (level) => `Se deschide la nivelul ${level} al echipei.`, traitOpen: 'Deschis.',
      pep: 'Voie bună', power: 'Putere', friendship: 'Prietenie', badges: (n) => roCount(n, 'insignă', 'insigne'),
      raise: (stars, price) => `Ridică la ${stars} stele (${roCount(price, 'insignă', 'insigne')})`, raised: (name, stars) => `${name} are acum ${stars} stele de prietenie.`,
      needBadges: (n) => `Îți mai trebuie ${roCount(n, 'insignă', 'insigne')}.`, topStars: 'Cinci stele: prietenie deplină!',
      starAbout: 'Fiecare stea de prietenie: +10% voie bună și veselie.', wheel: 'Fiecare familie o înveselește cu 25% mai bine pe următoarea din roată.', bonuses: 'Bonusuri de echipă', back: 'Înapoi la eroi',
      badgeFrom: (unit, stage, title) => `Următoarea insignă: ținutul ${unit}, etapa ${stage} („${title}”).`, badgeNone: 'Ai luat toate insignele de pe drum pentru acest erou.',
    },
    gear: {
      about: 'Fiecare rol are echipamentul lui. O treaptă dă +8% voie bună și veselie tuturor eroilor cu acel rol.',
      tier: (n) => `Treapta ${n} din 5`, none: 'încă nimic', effect: (role, percent) => `+${percent}% pentru ${role}`, worn: (names) => `Îl poartă: ${names}.`, nobody: 'Încă nu ai eroi cu acest rol.',
      next: (name) => `Urmează: ${name}`, got: (name) => `Ai luat: ${name}.`,
    },
    shop: {
      level: 'Nivelul echipei', levelNow: (n) => `Nivelul ${n}`, levelAbout: 'Un singur nivel pentru toți eroii: fiecare nivel dă +10% voie bună și veselie și deschide darurile.',
      levelUp: (n) => `Urcă la nivelul ${n}`, levelGot: (n) => `Echipa a ajuns la nivelul ${n}.`, opens: (names) => `Deschide darul pentru: ${names}.`,
      road: (land, level) => `Și drumul învață echipa: după ținutul ${land} are cel puțin nivelul ${level}.`,
      gear: 'Echipament', talents: 'Talente', talentsAbout: 'Fiecare stea nouă câștigată pe drum îți dă un punct de talent. Punctele se folosesc numai aici.',
      talentGot: (name) => `Talent nou: ${name}.`, locked: 'Ia întâi talentul de dinainte.', earn: 'Câștigi bănuți în fiecare etapă: cei mai mulți la prima victorie.',
    },
  },
  en: {
    tabs: { team: 'Team', gear: 'Gear', shop: 'Shop', label: 'The camp' },
    coins: (n) => enCount(n, 'coin', 'coins'),
    points: (n) => enCount(n, 'talent point', 'talent points'),
    stars: (n) => enCount(n, 'star', 'stars'),
    price: (n) => enCount(n, 'coin', 'coins'),
    pricePoints: (n) => enCount(n, 'point', 'points'),
    buy: 'Buy', bought: 'Yours', max: 'At the top', short: (n) => `You need ${enCount(n, 'more coin', 'more coins')}.`, shortPoints: (n) => `You need ${enCount(n, 'more point', 'more points')}.`,
    team: {
      roster: 'All the heroes', open: (name) => `${name}’s page`, here: 'in the team', notYet: 'not here yet',
      joinsAfter: (unit, land) => `Joins after the big Grump of land ${unit}: ${land}.`, byChoice: (stars) => `You can choose this hero in the camp: one choice every ${stars} stars.`, starter: 'With you from the start.',
      choiceTitle: 'Choose a hero', choiceAbout: 'You have earned enough stars: one of these three friends joins the team. You choose which. The others wait for your next choice.',
      choose: (name) => `Choose ${name}`, chose: (name) => `${name} has joined the team!`,
      nextChoice: (at, have) => `Next choice: at ${at} stars (you have ${have}).`, noChoice: 'All the friends you can choose are in the team already.',
      role: 'Role', family: 'Family', move: 'Move', special: 'Special', trait: 'Trait', traitAt: (level) => `Opens at team level ${level}.`, traitOpen: 'Open.',
      pep: 'Pep', power: 'Power', friendship: 'Friendship', badges: (n) => enCount(n, 'badge', 'badges'),
      raise: (stars, price) => `Raise to ${stars} stars (${enCount(price, 'badge', 'badges')})`, raised: (name, stars) => `${name} now has ${stars} stars of friendship.`,
      needBadges: (n) => `You need ${enCount(n, 'more badge', 'more badges')}.`, topStars: 'Five stars: the best of friends!',
      starAbout: 'Each star of friendship: +10% pep and cheer.', wheel: 'Each family cheers the next one round the wheel 25% better.', bonuses: 'Team bonuses', back: 'Back to the heroes',
      badgeFrom: (unit, stage, title) => `Next badge: land ${unit}, stage ${stage} (“${title}”).`, badgeNone: 'You have every badge the road gives for this hero.',
    },
    gear: {
      about: 'Each role has its own gear. A tier gives +8% pep and cheer to every hero of that role.',
      tier: (n) => `Tier ${n} of 5`, none: 'nothing yet', effect: (role, percent) => `+${percent}% for ${role}`, worn: (names) => `Worn by: ${names}.`, nobody: 'You have no heroes of this role yet.',
      next: (name) => `Next: ${name}`, got: (name) => `You got: ${name}.`,
    },
    shop: {
      level: 'Team level', levelNow: (n) => `Level ${n}`, levelAbout: 'One level for all the heroes: each level gives +10% pep and cheer, and opens traits.',
      levelUp: (n) => `Go up to level ${n}`, levelGot: (n) => `The team has reached level ${n}.`, opens: (names) => `Opens the trait of: ${names}.`,
      road: (land, level) => `The road teaches the team too: after land ${land} it is at least at level ${level}.`,
      gear: 'Gear', talents: 'Talents', talentsAbout: 'Each new star you earn on the road gives one talent point. The points are used only here.',
      talentGot: (name) => `New talent: ${name}.`, locked: 'Take the talent before it first.', earn: 'You earn coins in every stage: the most at a first win.',
    },
  },
};
