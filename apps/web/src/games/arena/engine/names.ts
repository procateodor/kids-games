import type { Text } from '../../kit/types';
import type { Personality, Twist } from './types';

/**
 * The Tournament's names (D-199), Romanian first and English second: the two lists a nickname is put together from
 * (the child's champion and the 84 rivals alike: nothing is ever typed), the twelve leagues, their champions with
 * their signature moves and a few friendly words, and the first league's lessons.
 */

/** A nickname's two halves. The two languages' lists are separate: a nickname is two numbers, read in either. */
export const NICK_A: Record<'ro' | 'en', readonly string[]> = {
  ro: ['Fulger', 'Vârtej', 'Scânteie', 'Ghindă', 'Trifoi', 'Bulgăre', 'Stea', 'Nor', 'Val', 'Bondar', 'Piper', 'Zmeură', 'Curcubeu', 'Licurici', 'Brusture', 'Castană'],
  en: ['Brave', 'Swift', 'Sunny', 'Lucky', 'Fluffy', 'Zippy', 'Merry', 'Clever', 'Gentle', 'Bouncy', 'Mighty', 'Jolly', 'Dizzy', 'Plucky', 'Breezy', 'Snappy'],
};
export const NICK_B: Record<'ro' | 'en', readonly string[]> = {
  ro: ['Mustăcilă', 'Lăbuță', 'Codiță', 'Urechilă', 'Năsuc', 'Blăniță', 'Țopăilă', 'Pufuleț', 'Ochișor', 'Ghiduș', 'Pas-Ușor', 'Zâmbet', 'Inimă-Mare', 'Picior-Iute', 'Coadă-Stufoasă', 'Bot-Umed'],
  en: ['Whisker', 'Paws', 'Tail', 'Ears', 'Nose', 'Fur', 'Hopper', 'Puff', 'Eyes', 'Rascal', 'Lightfoot', 'Smile', 'Bigheart', 'Quickfoot', 'Bushytail', 'Wetnose'],
};
export const NICKS = 16;
export const nickname = (a: number, b: number): Text => ({
  ro: `${NICK_A.ro[a % NICKS]} ${NICK_B.ro[b % NICKS]}`,
  en: `${NICK_A.en[a % NICKS]} ${NICK_B.en[b % NICKS]}`,
});

export const ANIMAL_NAMES: readonly Text[] = [
  { ro: 'Iepuraș', en: 'Rabbit' }, { ro: 'Ursuleț', en: 'Bear cub' }, { ro: 'Broscuță', en: 'Frog' }, { ro: 'Vulpiță', en: 'Fox' },
  { ro: 'Arici', en: 'Hedgehog' }, { ro: 'Vidră', en: 'Otter' }, { ro: 'Veveriță', en: 'Squirrel' }, { ro: 'Bufniță', en: 'Owl' },
  { ro: 'Castor', en: 'Beaver' }, { ro: 'Rățușcă', en: 'Duck' }, { ro: 'Șoricel', en: 'Mouse' }, { ro: 'Căprior', en: 'Deer' },
];

export const PERSONALITY_NAMES: Record<Personality, Text> = {
  careful: { ro: 'prudent', en: 'careful' },
  bold: { ro: 'îndrăzneț', en: 'bold' },
  tricky: { ro: 'șiret', en: 'tricky' },
  showy: { ro: 'de spectacol', en: 'showy' },
};
/** What to expect of each, in a line. */
export const PERSONALITY_ABOUT: Record<Personality, Text> = {
  careful: { ro: 'Se odihnește din timp și se proptește când se clatină.', en: 'Rests early and braces when it wobbles.' },
  bold: { ro: 'Îmbrâncește tare și uită să-și tragă sufletul.', en: 'Shoves hard and forgets to catch its breath.' },
  tricky: { ro: 'Se dă înapoi, așteaptă și ghiontește când nu te aștepți.', en: 'Steps away, waits, and nudges when you least expect it.' },
  showy: { ro: 'Face semne publicului și îi plac mișcările mari.', en: 'Plays to the crowd and loves the big moves.' },
};

export interface LeagueNames { title: Text; about: Text }
export const LEAGUES: readonly LeagueNames[] = [
  { title: { ro: 'Iazul Poienii', en: 'The Meadow Pond' }, about: { ro: 'Primul buștean: înveți pașii, ghionturile și cum se citesc șansele.', en: 'The first log: learn the steps, the nudges and how to read the chances.' } },
  { title: { ro: 'Pârâul Morii', en: 'The Mill Stream' }, about: { ro: 'Roata morii se învârte, iar rivalii sunt tot mai sprinteni.', en: 'The mill wheel turns, and the rivals get nimbler.' } },
  { title: { ro: 'Lacul cu Trestii', en: 'The Reed Lake' }, about: { ro: 'Printre trestii, publicul orăcăie pentru cei curajoși.', en: 'Among the reeds, the crowd croaks for the brave.' } },
  { title: { ro: 'Pârâul din Pădure', en: 'The Forest Creek' }, about: { ro: 'La umbra brazilor, răbdarea câștigă meciuri.', en: 'In the shade of the firs, patience wins matches.' } },
  { title: { ro: 'Barajul Castorilor', en: 'The Beaver Dam' }, about: { ro: 'Bușteni cât vezi cu ochii și rivali care nu obosesc ușor.', en: 'Logs as far as you can see, and rivals who do not tire easily.' } },
  { title: { ro: 'Tăul de pe Deal', en: 'The Hill Tarn' }, about: { ro: 'Sus pe deal bate vântul: ține-te bine pe picioare.', en: 'Up on the hill the wind blows: stand firm.' } },
  { title: { ro: 'Șanțul Livezii', en: 'The Orchard Ditch' }, about: { ro: 'Printre meri, rivalii șireți te pun pe gânduri.', en: 'Among the apple trees, tricky rivals make you think.' } },
  { title: { ro: 'Vadul Râului', en: 'The River Ford' }, about: { ro: 'Apa curge repede și publicul vrea spectacol.', en: 'The water runs fast and the crowd wants a show.' } },
  { title: { ro: 'Lacul de Munte', en: 'The Mountain Lake' }, about: { ro: 'Aer tare, apă rece și rivali înțelepți.', en: 'Thin air, cold water and wise rivals.' } },
  { title: { ro: 'Iazul din Nori', en: 'The Cloud Pool' }, about: { ro: 'Un buștean printre nori, unde bat rafalele.', en: 'A log among the clouds, where the gusts blow.' } },
  { title: { ro: 'Iazul Lunii', en: 'The Moonlit Pond' }, about: { ro: 'Meciuri la lumina lunii, cu licurici în tribune.', en: 'Matches by moonlight, with fireflies in the stands.' } },
  { title: { ro: 'Marea Finală', en: 'The Grand Final' }, about: { ro: 'Toată poiana e aici: cei mai buni dintre cei mai buni.', en: 'The whole meadow is here: the best of the best.' } },
];

export interface ChampionNames { name: Text; sig: Text; sigAbout: Text; hello: Text; bye: Text;
  /** Said instead of `bye` when it sits on the log with its white flag, by those who otherwise speak of their dive. */
  tired?: Text }
/** The twelve champions, by league: their name, their signature move and what it does, a greeting and a gracious word when they lose. */
export const CHAMPIONS: readonly ChampionNames[] = [
  { name: { ro: 'Măcăilă', en: 'Quackers' }, sig: { ro: 'Fâlfâitul', en: 'The Wing Flap' }, sigAbout: { ro: 'te ghiontește de la doi pași', en: 'a nudge from two spots away' },
    hello: { ro: 'Mac! Iazul ăsta e al meu, dar îl împart cu plăcere.', en: 'Quack! This pond is mine, but I am glad to share it.' }, bye: { ro: 'Mac-mac! Ce baie bună. Felicitări!', en: 'Quack-quack! What a lovely dip. Well done!' },
    tired: { ro: 'Mac! Mi-au obosit aripile. Felicitări!', en: 'Quack! My wings are worn out. Well done!' } },
  { name: { ro: 'Făinuță', en: 'Flour' }, sig: { ro: 'Norul de Făină', en: 'The Flour Puff' }, sigAbout: { ro: 'un nor alb care te zăpăcește', en: 'a white puff that flusters you' },
    hello: { ro: 'Chiț! Să vezi ce nor de făină știu să fac.', en: 'Squeak! Wait till you see my flour puff.' }, bye: { ro: 'Hapciu! M-ai întrecut cinstit.', en: 'Achoo! You beat me fair and square.' } },
  { name: { ro: 'Oac', en: 'Oac' }, sig: { ro: 'Saltul cel Mare', en: 'The Great Leap' }, sigAbout: { ro: 'sare de la trei pași și împinge', en: 'a leap from three spots away, then a push' },
    hello: { ro: 'Oac! Aici, între trestii, eu sar cel mai departe.', en: 'Ribbit! Here among the reeds, nobody leaps further than me.' }, bye: { ro: 'Oac-oac! Mi-a plăcut săritura în apă.', en: 'Ribbit! I enjoyed that dive.' },
    tired: { ro: 'Oac! Mă așez un pic. Frumos ai jucat!', en: 'Ribbit! I will sit down for a bit. Well played!' } },
  { name: { ro: 'Ghimpilă', en: 'Prickles' }, sig: { ro: 'Ghemul', en: 'The Curl' }, sigAbout: { ro: 'se face ghem și își recapătă echilibrul', en: 'curls up and gets its balance back' },
    hello: { ro: 'Încet și sigur, așa joc eu.', en: 'Slow and steady, that is how I play.' }, bye: { ro: 'Ai avut răbdare mai multă decât mine. Bravo!', en: 'You were more patient than me. Bravo!' } },
  { name: { ro: 'Meșterul Rozică', en: 'Master Gnaw' }, sig: { ro: 'Plesnitura de Coadă', en: 'The Tail Slap' }, sigAbout: { ro: 'zguduie bușteanul și îți taie răsuflarea', en: 'shakes the log and takes your breath' },
    hello: { ro: 'Bușteanul ăsta l-am ros chiar eu. Ține bine!', en: 'I gnawed this log myself. It holds well!' }, bye: { ro: 'Strașnic meci! Îți cioplesc o medalie.', en: 'Grand match! I will carve you a medal.' } },
  { name: { ro: 'Martinel', en: 'Martinel' }, sig: { ro: 'Îmbrânceala Ursului', en: "The Bear's Shove" }, sigAbout: { ro: 'rar nimerește, dar te duce trei pași', en: 'seldom lands, but moves you three spots' },
    hello: { ro: 'Mor-mor! Hai să vedem cine stă mai bine pe picioare.', en: 'Grr-hello! Let us see who stands firmest.' }, bye: { ro: 'Ce pleoșc! Am râs cu poftă.', en: 'What a splash! I had a good laugh.' },
    tired: { ro: 'Uf, gata! Mi s-a făcut somn. Bravo!', en: 'Phew, enough! Now I am sleepy. Bravo!' } },
  { name: { ro: 'Ronțăilă', en: 'Nibbles' }, sig: { ro: 'Dubla', en: 'The Double Tap' }, sigAbout: { ro: 'două atingeri una după alta', en: 'two taps, one after the other' },
    hello: { ro: 'Țup-țup! Sunt aici, ba nu, sunt dincolo!', en: 'Hop-hop! I am here, no, over there!' }, bye: { ro: 'M-ai prins! Primești o alună din partea mea.', en: 'You got me! Have a hazelnut on me.' } },
  { name: { ro: 'Sclipici', en: 'Glimmer' }, sig: { ro: 'Stropeala', en: 'The Splash' }, sigAbout: { ro: 'te stropește: îți ia din suflu și te zăpăcește', en: 'a splash that takes your breath and flusters you' },
    hello: { ro: 'Publicul meu! A, și tu. Bine ai venit!', en: 'My dear crowd! Oh, and you. Welcome!' }, bye: { ro: 'Aplauze pentru noul câștigător!', en: 'A round of applause for the new winner!' } },
  { name: { ro: 'Luminița', en: 'Lumi' }, sig: { ro: 'Privirea Înțeleaptă', en: 'The Wise Look' }, sigAbout: { ro: 'se proptește și își pregătește următorul ghiont', en: 'braces and readies its next nudge' },
    hello: { ro: 'Uhu. Cine se grăbește se udă.', en: 'Hoo. Those who hurry get wet.' }, bye: { ro: 'Uhu! Azi am învățat eu ceva de la tine.', en: 'Hoo! Today I learned something from you.' } },
  { name: { ro: 'Nori', en: 'Nori' }, sig: { ro: 'Rafala', en: 'The Gust' }, sigAbout: { ro: 'suflă de departe și te dă un pas înapoi', en: 'blows from afar and moves you back a spot' },
    hello: { ro: 'Fuuu! Ține-te bine, că suflu.', en: 'Whoosh! Hold on tight, I am about to blow.' }, bye: { ro: 'M-ai lăsat fără suflu. Frumos meci!', en: 'You left me out of puff. Lovely match!' } },
  { name: { ro: 'Argintia', en: 'Silver' }, sig: { ro: 'Fenta', en: 'The Feint' }, sigAbout: { ro: 'o împingere care aproape mereu nimerește', en: 'a push that nearly always lands' },
    hello: { ro: 'La lumina lunii, nu tot ce vezi e adevărat.', en: 'By moonlight, not all you see is so.' }, bye: { ro: 'M-ai citit ca pe o carte. Jos pălăria!', en: 'You read me like a book. Hats off!' } },
  { name: { ro: 'Cornel Coroană-de-Aur', en: 'Cornel Goldcrown' }, sig: { ro: 'Avântul de Aur', en: 'The Golden Charge' }, sigAbout: { ro: 'vine de departe și împinge de două ori', en: 'comes from afar and pushes twice' },
    hello: { ro: 'Ai ajuns departe, prietene. Să fie un meci frumos!', en: 'You have come far, friend. Let it be a fine match!' }, bye: { ro: 'Poiana are un nou campion. Felicitări din inimă!', en: 'The meadow has a new champion. Heartfelt congratulations!' } },
];

/** The first league: a lesson a match, each with its title and its tip. */
export const LESSONS: readonly { title: Text; tip: Text }[] = [
  { title: { ro: 'Primii pași', en: 'First Steps' }, tip: { ro: 'Fă un pas înainte până ajungi lângă rival, apoi împinge-l. Cine cade de pe buștean face pleoșc!', en: 'Step forward until you stand beside your rival, then push. Whoever steps off the log goes splash!' } },
  { title: { ro: 'Atingerea', en: 'The Quick Tap' }, tip: { ro: 'Atingerea e o gâdilătură: reușește aproape mereu, clatină puțin și îi ia rivalului din suflu.', en: 'The quick tap is a tickle: it nearly always lands, rocks the rival a little and takes some of its breath.' } },
  { title: { ro: 'Citește șansele', en: 'Read the Chances' }, tip: { ro: 'Fiecare buton arată șansa de reușită. 85% înseamnă că reușește cam de 85 de ori din 100.', en: 'Each button shows its chance to work. 85% means it works about 85 times in 100.' } },
  { title: { ro: 'Împinge sau dă brânci', en: 'Push or Shove' }, tip: { ro: '„Brânci” mută rivalul mai mult, dar reușește mai rar, cere mult suflu, iar dacă ratezi te clatini chiar tu. Alege cu cap.', en: 'The shove moves the rival further, but it lands less often, costs much breath, and a miss makes you stumble. Choose wisely.' } },
  { title: { ro: 'Trage-ți sufletul', en: 'Catch Your Breath' }, tip: { ro: 'Mișcările costă suflu. Odihnește-te la timp: cine se clatină și rămâne fără suflu ridică steagul alb. La fel și rivalul!', en: 'Moves cost breath. Rest in time: whoever wobbles and runs out of breath waves the white flag. So does your rival!' } },
  { title: { ro: 'Proptește-te', en: 'Brace Yourself' }, tip: { ro: 'Cu echilibrul sub o treime te clatini și ești mutat mai mult. Proptește-te: îți revine, iar următorul ghiont e pe jumătate.', en: 'With your balance under a third you wobble and are moved more. Brace: it comes back, and the next nudge is halved.' } },
  { title: { ro: 'Salută publicul', en: 'Cheer to the Crowd' }, tip: { ro: 'Un salut reușit îți crește următoarea șansă cu 20% și îl zăpăcește pe rival o tură.', en: 'A cheer that works lifts your next chance by 20% and flusters the rival for a turn.' } },
];
export const CHAMPION_TIP: Text = {
  ro: 'Campionul are o mișcare numai a lui. Ai și tu una: păstrează-o pentru clipa potrivită!',
  en: 'The champion has a move of its own. So have you: keep it for the right moment!',
};
/** The next match: what a cheer does for it. */
export const OWN_TIP: Text = {
  ro: 'Când ai mișcarea ta, o poți păstra cât vrei. Sau salută întâi publicul: atunci te aclamă sigur, rivalul zboară cu un pas mai departe și o floare rămâne deschisă.',
  en: 'Once you have your own move, keep it for as long as you like. Or cheer to the crowd first: now it is sure to answer, the rival flies one spot further and one flower stays open.',
};

/** What is different about a match: a name, said as the match begins, and what it means, on the start panel. */
export const TWIST_NAMES: Record<Twist, Text> = {
  far: { ro: 'De la capete', en: 'From the ends' },
  near: { ro: 'Umăr la umăr', en: 'Side by side' },
  wet: { ro: 'Buștean ud', en: 'A wet log' },
  loud: { ro: 'Public vesel', en: 'A merry crowd' },
  air: { ro: 'Aer proaspăt', en: 'Fresh air' },
  tired: { ro: 'Pe fugă', en: 'Out of breath' },
  spur: { ro: 'Cu avânt', en: 'A flying start' },
};
const TWIST_ABOUT: Record<Twist, Text> = {
  far: { ro: 'porniți de la capetele bușteanului, așa că ai timp de un salut sau de un salt.', en: 'you start at the ends of the log, so there is time for a cheer or a hop.' },
  near: { ro: 'porniți unul lângă altul: poți împinge din prima tură.', en: 'you start next to each other: you can push from the very first turn.' },
  wet: { ro: 'cine e împins alunecă un pas în plus, dar nu cade din buștean de la asta.', en: 'whoever is pushed slides one spot further, but never off the log for it.' },
  loud: { ro: '„Salută” reușește mult mai des, și la tine, și la rival.', en: 'Cheer works far more often, for you and for your rival.' },
  air: { ro: '„Odihnă” dă de două ori mai mult suflu, amândurora.', en: 'Rest gives twice the breath, to both of you.' },
  tired: { ro: 'ați venit alergând și porniți cu jumătate din suflu. Odihnește-te la timp.', en: 'you both came running and start with half your breath. Rest in good time.' },
  spur: { ro: 'publicul v-a aclamat deja: primul ghiont al fiecăruia are +20%.', en: 'the crowd has cheered you both already: the first nudge of each has +20%.' },
};
/** „De la capete: …” for a match's twists, one sentence each. */
export const twistTip = (twists: readonly Twist[]): Text => {
  const say = (loc: 'ro' | 'en') => twists.map((t) => `${TWIST_NAMES[t][loc]}: ${TWIST_ABOUT[t][loc]}`).join(' ');
  return { ro: say('ro'), en: say('en') };
};

/** Somebody's words inside a line, in the quotation marks of the language. */
export const quoted = (locale: 'ro' | 'en', text: string): string => (locale === 'ro' ? `„${text}”` : `“${text}”`);
