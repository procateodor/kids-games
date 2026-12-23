import type { BeamKind, CloudKind, Shape, Text } from './types';

/**
 * The names the path and the panels show (D-200), Romanian first: the clouds, what each one does, the bosses, the
 * skies. Plain data beside the engine, so the levels can be named without the play screen's words.
 */
export const CLOUD_NAMES: Record<CloudKind, Text> = {
  pouter: { ro: 'Bosumflatul', en: 'The Pouter' },
  hailer: { ro: 'Grindinel', en: 'Hailey' },
  courier: { ro: 'Poștașul', en: 'The Courier' },
  zigzag: { ro: 'Zigzagul', en: 'The Zigzagger' },
  drizzler: { ro: 'Stropilă', en: 'The Drizzler' },
  puffer: { ro: 'Pufosul', en: 'The Puffer' },
  mini: { ro: 'Norișorul', en: 'The Cloudlet' },
  diver: { ro: 'Plonjonel', en: 'The Swooper' },
  umbrella: { ro: 'Umbreluță', en: 'Brolly' },
  grump: { ro: 'Morocănosul', en: 'The Grump' },
  shy: { ro: 'Sfiosul', en: 'The Shy One' },
  snowy: { ro: 'Fulguța', en: 'Flurry' },
  mirror: { ro: 'Oglinjoară', en: 'The Mirror' },
  aimer: { ro: 'Țintici', en: 'The Lobber' },
  frosty: { ro: 'Înghețatul', en: 'Frosty' },
  windy: { ro: 'Vântuleț', en: 'The Puffing Wind' },
  wisp: { ro: 'Aburel', en: 'The Wisp' },
  zapper: { ro: 'Scânteiuș', en: 'Zappy' },
  gloomer: { ro: 'Posomorâtul', en: 'The Gloomer' },
  rumbler: { ro: 'Bubuilă', en: 'The Rumbler' },
  streaker: { ro: 'Cometel', en: 'The Streaker' },
  orbiter: { ro: 'Inelușul', en: 'The Ringlet' },
  boss: { ro: 'Norul cel mare', en: 'The Big Cloud' },
};

/** A line about each cloud's trick: the tip of the stage that brings it, and its card in the camp's star map. */
export const CLOUD_TIPS: Record<CloudKind, Text> = {
  pouter: { ro: 'Un norișor bosumflat. Ține racheta în dreptul lui până râde și se face alb.', en: 'A pouting little cloud. Keep the rocket in line with it until it giggles and turns white.' },
  hailer: { ro: 'Aruncă boabe de grindină în linie dreaptă. Ferește-te de ele: fiecare te costă un balon-scut.', en: 'It lets hailstones go in a straight line. Keep clear: each one costs a shield bubble.' },
  courier: { ro: 'Trece în grabă cu un cadou. Gâdilă-l înainte să plece!', en: 'It hurries across with a gift. Tickle it before it leaves!' },
  zigzag: { ro: 'Nu stă locului: se leagănă în zigzag. Urmărește-l cu racheta.', en: 'It never keeps still: it sways in a zigzag. Follow it with the rocket.' },
  drizzler: { ro: 'Nu aruncă nimic rău: lasă doar stropi de ploaie. Adună-i!', en: 'It drops nothing nasty, only raindrops. Gather them!' },
  puffer: { ro: 'Se umflă când îl gâdili și se desface în trei norișori.', en: 'It swells as you tickle it and bursts into three cloudlets.' },
  mini: { ro: 'Mic și iute, dar râde repede.', en: 'Small and quick, but it giggles fast.' },
  diver: { ro: 'Coboară în picaj pe drumul desenat cu puncte. Dă-te la o parte din calea lui.', en: 'It swoops down along the dotted path. Move out of its way.' },
  umbrella: { ro: 'Umbrela îl apără din față. Gâdilă-l dintr-o parte, pe lângă umbrelă.', en: 'Its umbrella guards it in front. Tickle it from the side, past the umbrella.' },
  grump: { ro: 'Mare și tare morocănos: are nevoie de multe raze. Lasă mereu stropi.', en: 'Big and very grumpy: it takes a lot of beams. It always leaves raindrops.' },
  shy: { ro: 'Când se ascunde după fular, razele trec pe lângă el. Gâdilă-l când scoate capul.', en: 'When it hides behind its scarf, beams pass it by. Tickle it when it peeks out.' },
  snowy: { ro: 'Scutură fulgi care vin încet, legănându-se. Strecoară-te printre ei.', en: 'It shakes out snowflakes that drift along slowly, swaying. Slip between them.' },
  mirror: { ro: 'Cât ține oglinda spre tine, îți întoarce razele ca fulgi. Așteaptă să o ia din drum.', en: 'While its mirror faces you, it sends your beams back as snowflakes. Wait until it takes it away.' },
  aimer: { ro: 'Aruncă grindina spre locul în care ești. Nu sta pe loc!', en: 'It lobs its hail at where you are. Do not stay put!' },
  frosty: { ro: 'E prins în gheață: primele raze doar crapă gheața.', en: 'It is cased in ice: the first beams only crack the ice.' },
  windy: { ro: 'Suflă racheta într-o parte. Săgeata îți arată încotro, cu o clipă înainte.', en: 'It blows the rocket sideways. The arrow shows which way, a moment before.' },
  wisp: { ro: 'Se face abur și apare în alt loc. Gâdilă-l cât e întreg.', en: 'It turns to mist and comes back somewhere else. Tickle it while it is whole.' },
  zapper: { ro: 'Luminează o dungă, apoi trimite pe ea un mic fulger în zigzag. Ieși de pe dungă.', en: 'It lights up a lane, then sends a little zigzag of lightning down it. Leave the lane.' },
  gloomer: { ro: 'Îi posomorăște la loc pe norii de lângă el. Gâdilă-l pe el mai întâi.', en: 'It makes the clouds beside it sulky again. Tickle it first.' },
  rumbler: { ro: 'Trimite un cerc de pietricele de gheață. Găsește golul dintre ele.', en: 'It sends out a ring of ice pebbles. Find the gap between them.' },
  streaker: { ro: 'Trece ca o cometă și lasă grindină în urma lui.', en: 'It streaks across like a comet and leaves hail behind it.' },
  orbiter: { ro: 'Două pietricele se rotesc în jurul lui și opresc razele. Țintește printre ele.', en: 'Two pebbles circle it and stop the beams. Aim between them.' },
  boss: { ro: 'Un nor mare. Ferește-te cât pregătește ceva și gâdilă-l când râde.', en: 'A big cloud. Dodge while it is up to something and tickle it when it laughs.' },
};

export const BOSS_NAMES: readonly Text[] = [
  { ro: 'Moș Pufnilă', en: 'Old Huffy' },
  { ro: 'Doamna Ceață', en: 'Lady Mist' },
  { ro: 'Baronul Pufăilă', en: 'Baron Puff' },
  { ro: 'Umbrelonul', en: 'Big Brolly' },
  { ro: 'Căpitanul Sforăilă', en: 'Captain Snore' },
  { ro: 'Oglindilă cel Mare', en: 'Great Glassy' },
  { ro: 'Bunicul Ger', en: 'Grandpa Frost' },
  { ro: 'Scânteiosul', en: 'Old Sparky' },
  { ro: 'Somnorilă-de-Lună', en: 'Moony the Drowsy' },
  { ro: 'Coadă-de-Comet', en: 'Comet-Tail' },
  { ro: 'Inelatul', en: 'The Ringed One' },
  { ro: 'Împăratul Bosumflat', en: 'The Sulky Emperor' },
];

export const SKY_NAMES: readonly { title: Text; about: Text }[] = [
  { title: { ro: 'Poiana dimineața', en: 'The Morning Meadow' }, about: { ro: 'Primul zbor: mișcă racheta, adună cadouri și ferește-te de grindină.', en: 'The first flight: move the rocket, gather gifts and keep clear of the hail.' } },
  { title: { ro: 'Peste lac', en: 'Over the Lake' }, about: { ro: 'Nori care se leagănă în zigzag și stoluri care lasă stropi.', en: 'Clouds that sway in a zigzag and flocks that leave raindrops.' } },
  { title: { ro: 'Livada la amiază', en: 'The Orchard at Noon' }, about: { ro: 'Nori care se umflă și se desfac, și nori care coboară în picaj.', en: 'Clouds that swell and burst, and clouds that swoop.' } },
  { title: { ro: 'Dealurile la apus', en: 'The Hills at Sunset' }, about: { ro: 'Nori cu umbrelă și nori mari, tare morocănoși.', en: 'Clouds with umbrellas and big, very grumpy clouds.' } },
  { title: { ro: 'Prima noapte', en: 'The First Night' }, about: { ro: 'Nori sfioși care se ascund și fulgi care coboară legănat.', en: 'Shy clouds that hide and snowflakes that drift down.' } },
  { title: { ro: 'Curcubeul', en: 'The Rainbow' }, about: { ro: 'Oglinzi care îți întorc razele și grindină aruncată spre tine.', en: 'Mirrors that send your beams back and hail lobbed your way.' } },
  { title: { ro: 'Deasupra munților', en: 'Above the Mountains' }, about: { ro: 'Nori prinși în gheață și vânt care te împinge.', en: 'Clouds cased in ice and a wind that pushes you.' } },
  { title: { ro: 'Aurora', en: 'The Northern Lights' }, about: { ro: 'Nori care se fac abur și mici fulgere pe dungi luminate.', en: 'Clouds that turn to mist and little lightning down lit lanes.' } },
  { title: { ro: 'Luna', en: 'The Moon' }, about: { ro: 'Nori care îi posomorăsc pe alții și cercuri de pietricele.', en: 'Clouds that make others sulky again and rings of pebbles.' } },
  { title: { ro: 'Coada cometei', en: 'The Comet’s Tail' }, about: { ro: 'Totul e mai iute: comete de nori și picaje.', en: 'Everything is quicker: comets of cloud and swoops.' } },
  { title: { ro: 'Planeta cu inel', en: 'The Ring Planet' }, about: { ro: 'Nori cu pietricele care se rotesc în jurul lor.', en: 'Clouds with pebbles that circle them.' } },
  { title: { ro: 'Palatul Soarelui', en: 'The Sun’s Palace' }, about: { ro: 'Toți norii bosumflați s-au strâns aici. Adu soarele înapoi!', en: 'All the Sulky Clouds have gathered here. Bring the sun back!' } },
];

export const BEAM_NAMES: Record<BeamKind, Text> = {
  sun: { ro: 'Raze de soare', en: 'Sunbeams' },
  spark: { ro: 'Evantai de scântei', en: 'Fan of Sparks' },
  bubble: { ro: 'Baloane de săpun', en: 'Bubble Stream' },
  firefly: { ro: 'Roi de licurici', en: 'Firefly Swarm' },
  ribbon: { ro: 'Panglica-curcubeu', en: 'Rainbow Ribbon' },
};

export const SHAPE_NAMES: Record<Shape, Text> = {
  rows: { ro: 'Rânduri', en: 'Rows' },
  vee: { ro: 'Zborul în V', en: 'The V Flight' },
  ring: { ro: 'Hora', en: 'The Ring' },
  diamond: { ro: 'Rombul', en: 'The Diamond' },
  cross: { ro: 'Crucea', en: 'The Cross' },
  arc: { ro: 'Sprânceana', en: 'The Frown' },
  columns: { ro: 'Coloanele', en: 'The Columns' },
  checker: { ro: 'Tabla de șah', en: 'The Chessboard' },
  wings: { ro: 'Aripile', en: 'The Wings' },
  stairs: { ro: 'Treptele', en: 'The Stairs' },
};

export const ROCKET_NAMES: Record<'scanteia' | 'bondar' | 'randunica' | 'sapunel', Text> = {
  scanteia: { ro: 'Scânteia', en: 'Sparkle' },
  bondar: { ro: 'Bondarul', en: 'Bumblebee' },
  randunica: { ro: 'Rândunica', en: 'Swallow' },
  sapunel: { ro: 'Săpunel', en: 'Soapy' },
};

export const PILOT_NAMES: Record<'sori' | 'nori' | 'tup' | 'oac', Text> = {
  sori: { ro: 'Sori', en: 'Sori' },
  nori: { ro: 'Nori', en: 'Nori' },
  tup: { ro: 'Țup', en: 'Țup' },
  oac: { ro: 'Oac', en: 'Oac' },
};
