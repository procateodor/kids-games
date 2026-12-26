import type { Tips } from './types';

/**
 * What the friend says to a child who is stuck in one of the thinking games (D-275): one line of six to ten words about
 * the very thing that went wrong, by the key the game's `friend.ts` gives when it is true. The first word to do something, never
 * „ușor”, never how long it took. Where the hand does another thing than the keys, a line for each.
 */
export const TIPS_BOARD: Tips = {
  /* Peticele */
  'blocks.big': 'Plantează întâi peticul mare, cât mai are loc.',
  'blocks.row': 'Caută rândul aproape plin și umple-l.',
  'blocks.weeds': 'Umple rândul cu buruieni: când îl culegi, pleacă și ele.',
  'blocks.close': 'Lipește peticele unul de altul, fără găuri între ele.',

  /* Perechile */
  'pairs.near': 'Aici perechile stau una lângă alta. Caută alături!',
  'pairs.halves': 'Perechea e mereu în cealaltă jumătate a mesei.',
  'pairs.mirror': 'Masa e ca o oglindă: perechea stă de partea cealaltă.',
  'pairs.copy': 'A doua jumătate e așezată la fel ca prima.',
  'pairs.belong': 'Fiecare prieten își caută lucrul lui, nu un geamăn.',
  'pairs.seen': 'Perechea ei ai mai văzut-o. Unde era?',
  'pairs.order': 'Întoarce cărțile pe rând, de la un colț.',

  /* Livada */
  'match.three': 'Schimbă doi vecini ca să iasă trei la fel la rând.',
  'match.pick': 'Uită-te sus: fructul acela îl culegi acum.',
  'match.leaves': 'Fă trei la rând chiar peste frunze.',
  'match.crates': 'Fă trei la rând lângă o lădiță, și se sparge.',
  'match.four': 'Caută patru la rând: fac un fruct special.',
  'match.more': 'Orice trei la rând aduc puncte. Caută de jos!',

  /* Coșurile */
  'sort.same': 'Pune lucrul peste unul la fel sau într-un coș gol.',
  'sort.full': 'Coșul acela e plin. Alege unul cu loc.',
  'sort.empty': 'Păstrează un coș gol pentru ce stă în cale.',
  'sort.cloth': 'Ia lucrul de deasupra: se vede ce e sub șervet.',
  'sort.dead': 'Drumul s-a închis aici. Tasta aprinsă te duce înapoi.',
  'sort.free': { touch: 'Atinge becul: acum îți arată pe gratis mutarea bună.', keys: 'Apasă H: becul îți arată acum pe gratis mutarea bună.' },

  /* Bulele */
  'bubbles.two': 'Țintește unde stau deja două de aceeași culoare.',
  'bubbles.swap': { touch: 'Atinge bula care așteaptă: aceea se potrivește acum.', keys: 'Apasă S: bula care așteaptă se potrivește acum.', pad: 'Apasă B: bula care așteaptă se potrivește acum.' },
  'bubbles.wall': 'Țintește în perete: bula sare și ajunge în spate.',
  'bubbles.hang': 'Pocnește bulele de sus: cad și cele de sub ele.',
  'bubbles.flies': 'Pocnește bulele de lângă licurici, ca să zboare.',
  'bubbles.beside': 'Pune bula lângă una de aceeași culoare.',

  /* Bucățelele */
  'pieces.shape': 'Uită-te la forma bucățicii și caută conturul la fel.',
  'pieces.size': 'Forma e bună. Caută un contur de aceeași mărime.',
  'pieces.turn': { touch: 'Întoarce bucățica: mai atinge-o o dată.', keys: 'Întoarce bucățica: apasă R.' },
  'pieces.place': 'Bucățica e bună. Caută-i alt loc în umbră.',
  'pieces.drag': { touch: 'Trage bucățica până pe conturul ei.', keys: 'Alege bucățica cu Enter, apoi conturul ei.' },

  /* Cămara */
  'tidy.hue': 'Uită-te la culoarea de pe etichetă.',
  'tidy.size': 'Uită-te la mărime: mare la mare, mic la mic.',
  'tidy.shape': 'Uită-te la forma de pe etichetă.',
  'tidy.food': 'Uită-te ce e desenat pe etichetă.',
  'tidy.two': 'Eticheta cere două lucruri deodată. Uită-te la amândouă.',
  'tidy.count': 'Borcanul acela e plin: numără punctele de pe etichetă.',
  'tidy.each': 'Aici intră câte unul din fiecare fel.',
  'tidy.other': 'Ce nu se potrivește nicăieri merge în coșul separat.',
  'tidy.drag': { touch: 'Trage lucrul în borcanul cu eticheta potrivită.', keys: 'Ridică lucrul cu Spațiu, apoi alege borcanul.' },

  /* Baia */
  'care.brush': 'Frunzele le scoți cu peria. Freacă ușurel!',
  'care.sponge': 'Întâi buretele: freacă bine petele.',
  'care.shower': 'Unde e spumă, clătește cu dușul.',
  'care.towel': 'E ud: șterge-l cu prosopul.',
  'care.rub': { touch: 'Plimbă degetul înainte și înapoi peste pată.', keys: 'Ține apăsat Spațiu până pleacă pata.' },
  'care.food': 'Uită-te în norișor: asta îi e poftă să mănânce.',

  /* Câte sunt? */
  'howmany.tap': { touch: 'Atinge fiecare lucru o dată și numără cu mine.', keys: 'Alege fiecare lucru o dată și numără cu mine.' },
  'howmany.count': 'Numără cu degetul, unul câte unul, fără să sari.',
  'howmany.give': 'Pune în coș atâtea câte puncte are cartonașul.',
  'howmany.over': 'Sunt prea multe în coș. Scoate câte unul.',
  'howmany.under': 'Mai trebuie în coș. Numără punctele de pe cartonaș.',
  'howmany.pairs': 'Fă perechi: unde rămâne unul singur sunt mai multe.',
  'howmany.together': 'Numără-le pe toate la un loc, de la unu.',
  'howmany.row': 'Spune numerele la rând, cu voce tare.',

  /* Isteții */
  'quiz.count': 'Numără cu degetul ce vezi în poză.',
  'quiz.fingers': 'Socotește pe degete, unul câte unul.',
  'quiz.say': 'Spune cuvintele cu voce tare și ascultă-le.',
  'quiz.look': 'Uită-te bine la poză: acolo e răspunsul.',
  'quiz.not': 'Sari peste ce sigur nu e. Ce rămâne?',

  /* Cuvintel */
  'words.say': 'Spune cuvântul rar. Cu ce literă începe?',
  'words.picture': { touch: 'Atinge poza și ascultă ce e.', keys: 'Apasă pe poză și ascultă ce e.' },
  'words.near': 'Literele cuvântului trebuie să fie una lângă alta.',
  'words.free': { touch: 'Atinge becul: acum ajută fără să te coste steaua.', keys: 'Apasă becul: acum ajută fără să te coste steaua.' },
  'words.any': 'Orice cuvânt pe care îl știi e bun aici.',

  /* Trosc! */
  'snap.plain': 'Trage de un capăt până face trosc.',
  'snap.brisk': 'Îndoaie repede, dintr-o singură mișcare.',
  'snap.gentle': 'Îndoaie încet-încet, ca să nu se fărâme.',
  'snap.hold': 'Îndoaie până la semn și rămâi acolo.',
  'snap.order': 'Întâi linia cu un punct, apoi cea cu două.',
  'snap.fits': 'Caută capătul care se potrivește și rupe-l pe acela.',
  'snap.beat': 'Împinge când licuriciul e chiar pe linie.',
  'snap.fro': 'Îndoaie în sus și în jos, de mai multe ori.',
  'snap.spring': 'Împinge până la capăt, fără să te oprești.',
  'snap.pile': 'Trage lung, până se rup toate, una după alta.',
  'snap.heave': 'Trage odată cu prietenul: hei-rup!',

  /* Eroii */
  'heroes.best': { touch: 'Atinge „Cea mai bună echipă”: așază ea eroii.', keys: 'Apasă B: așază ea cea mai bună echipă.' },
  'heroes.spark': { touch: 'Atinge portretul care strălucește: aprinde scânteia!', keys: 'Apasă Spațiu când strălucește un portret.' },
  'heroes.front': 'Pune eroul cel mai puternic în față, să îi apere.',
};
