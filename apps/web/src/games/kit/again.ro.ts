import type { Tellings } from './again';

/**
 * What the card of a level lost says the second and the third time, and then round again (kit/again.ts): the same thing
 * that happened, in other words, and another piece of advice that is as true of it. The first telling is in the game's own strings.
 * No advice here („''”): the game's own line stays (it is made of what happened in the run).
 */
const OVER = 'Gata timpul!';
const CLOCK = 'Ceasul a ajuns la capăt!';

export const AGAIN: Tellings = {
  'snake.wall': [['Hopa! Ai dat de zid.', 'Nu-i nimic, se întâmplă des. Uită-te la locul din fața șarpelui, nu la coadă.'], ['Of, zidul!', 'Când zidul e aproape, întoarce întâi într-o parte, apoi vezi încotro mergi.']],
  'snake.self': [['Hopa! Ți-ai prins coada.', 'Nu-i nimic. Mergi în urma cozii: ea se tot mută din drum.'], ['Șarpele s-a încurcat!', 'Fă întoarceri largi, pe lângă margini, și lasă mijlocul liber.']],
  'snake.hazard': [['Hopa! Paznicul era acolo.', 'Nu-i nimic. Vezi întâi pe unde merge, apoi treci prin spatele lui.'], ['Te-ai întâlnit cu paznicul!', 'Stai departe de drumul lui și treci abia după ce a trecut el.']],
  'snake.time': [[OVER, 'Nu-i nimic. Mergi drept spre ce ai de adunat, cu cât mai puține întoarceri.'], [CLOCK, 'Cum apare ceva de adunat, pornește spre el.']],
  'highway.traffic': [['Hopa! Era o mașină acolo.', 'Nu-i nimic. Mergi după morcovi: ei arată banda liberă.'], ['Of, o mașină în drum!', 'Schimbă câte o bandă, apoi uită-te iar în față.']],
  'highway.time': [[OVER, 'Nu-i nimic. Rămâi cât mai mult pe banda cu morcovi.'], [CLOCK, 'Treci din timp la șirul următor de morcovi, ca să nu scapi niciunul.']],
  'hills.flip': [['Hopa, cu roțile în sus!', 'Nu-i nimic. Apasă gazul puțin câte puțin: așa botul rămâne jos.'], ['Mașina s-a dat peste cap!', 'La vale las-o să alunece singură. Apasă iar gazul când e dreaptă.']],
  'hills.time': [[OVER, 'Nu-i nimic. Ia-ți avânt la vale, ca să urci mai ușor.'], [CLOCK, 'Dacă îți scapă o ghindă, mergi mai departe: mai vin altele.']],
  'jet.obstacle': [['Hopa! Ai atins ceva.', 'Nu-i nimic. Apasă scurt, vezi cum întoarce mașina, apoi apasă din nou.'], ['Au! Era ceva în drum.', 'Uită-te departe pe drum și începe să întorci mai devreme.']],
  'jet.time': [[OVER, 'Nu-i nimic. După fiecare curbă pornește iar amândouă motoarele.'], [CLOCK, 'Întoarce cât mai puțin: pe drum drept mergi cel mai repede.']],
  'cloud.obstacle': [['Hopa! Nori s-a lovit.', 'Nu-i nimic, Nori e moale. Atinge scurt și rar, ca să rămână pe la mijloc.'], ['Au! Era ceva în drum.', 'Urcă sau coboară înainte de deschidere, nu chiar când ajungi la ea.']],
  'cloud.time': [[OVER, 'Nu-i nimic. Treci prin cât mai multe picături: fiecare aduce puncte.'], [CLOCK, 'Vezi unde începe șirul următor de picături și du-te din timp spre el.']],
  'rocket.burr': [['Hopa! Scaieții înțeapă.', 'Nu-i nimic. Mergi încet pe lângă ei: apasă puțin și dă drumul.'], ['Of, un scaiete în drum!', 'Vezi unde duc licuricii și ia-o pe același drum.']],
  'rocket.time': [[OVER, 'Nu-i nimic. Apleacă racheta înainte, apoi ține amândouă motoarele.'], [CLOCK, 'Mergi de la un licurici la altul și nu te întoarce după cei scăpați.']],
  'runner.obstacle': [['Hopa! Ai dat de ceva.', 'Nu-i nimic. Sari când vezi un buștean și alunecă pe sub crengi.'], ['Au! Era ceva pe potecă.', 'Uită-te departe pe potecă și alege din timp banda liberă.']],
  'runner.time': [[OVER, 'Nu-i nimic. Ocolește bălțile și mergi după șirul de ghinde.'], [CLOCK, 'Vezi unde începe șirul următor de ghinde și treci din timp pe banda lui.']],
  'pairs.turns': [['Gata încercările!', 'Nu-i nimic. Spune-ți în gând ce e pe fiecare carte: așa o ții minte mai ușor.'], ['Nu mai sunt încercări!', 'Întoarce întâi o carte nouă. Dacă știi unde e perechea ei, ia-o imediat.']],
  'pairs.time': [[OVER, 'Nu-i nimic. Fă întâi perechile pe care le știi, apoi caută cărți noi.'], [CLOCK, 'Întoarce cărțile pe rând, de la un capăt la altul: așa ții minte unde sunt.']],
  'sort.time': [[OVER, 'Nu-i nimic. Începe cu felul care stă deasupra în mai multe coșuri.'], [CLOCK, 'Golește întâi un coș: cu un loc liber, restul merge mai ușor.']],
  'sort.moves': [['Gata mutările!', 'Nu-i nimic. Lucrurile la fel care stau unul peste altul se mută deodată.'], ['Nu mai sunt mutări!', 'Înainte să muți ceva, gândește-te ce loc se face liber.']],
  'blocks.stuck': [['S-a umplut grădina!', 'Nu-i nimic. Termină rândurile aproape pline: ele fac loc.'], ['Nu mai încape niciun petic!', 'Pune peticele unul lângă altul, fără goluri mici între ele.']],
  'blocks.budget': [['Gata peticele!', 'Nu-i nimic. Vezi întâi ce rând e aproape plin și umple-l pe acela.'], ['Nu mai sunt petice!', 'Un petic poate umple deodată un rând și o coloană. Caută locul acela.']],
  'bricks.balls': [['Gata mingile!', 'Nu-i nimic. Ține paleta pe la mijloc cât mingea e sus.'], ['Mingea a scăpat pe jos', 'Pornește spre minge de când începe să coboare.']],
  'bricks.wall': [['Cărămizile au coborât de tot', 'Nu-i nimic. Ocupă-te întâi de cărămizile cele mai de jos.'], ['Zidul a coborât până la capăt', 'Trimite mingea pe la margine, în spatele zidului: acolo sparge multe la rând.']],
  'bubbles.shots': [['Gata bulele!', 'Nu-i nimic. Vezi ce culoare urmează și alege-i locul din timp.'], ['Nu mai sunt bule', 'Țintește sus, acolo unde atârnă multe bule la un loc.']],
  'bubbles.line': [['Bulele au coborât până la Oac', 'Nu-i nimic. Curăță întâi partea unde bulele stau cel mai jos.'], ['Ciorchinele a ajuns prea jos', 'Trimite bula în margine: sare de acolo și ajunge unde nu poți ținti drept.']],
  'catch.slips': [['Hopa! Gata șansele.', 'Nu-i nimic. Uită-te întâi la umbră: ea îți spune ce vine și unde cade.'], ['De data asta a fost greu', 'Stai pe la mijloc, ca să ajungi repede în orice parte.']],
  'catch.time': [[OVER, 'Nu-i nimic. Pornește spre fructul următor imediat ce îi vezi umbra.'], [CLOCK, 'Când vin două fructe deodată, ia-l întâi pe cel care cade mai jos.']],
  'moles.carrots': [['Morcovii au plecat cu cârtițele', 'Nu-i nimic. Privește toată grădina, nu o singură gaură.'], ['Prea puțini morcovi', 'Gâdilă una și privește deja mai departe: ies mereu altele.']],
  'moles.friends': [['Hopa! Erau prieteni', 'Nu-i nimic, nu s-au supărat. Vezi întâi cine iese, apoi atinge.'], ['Ai gâdilat și prieteni', 'Prietenii fac cu mâna. Lasă-i să te salute și așteaptă cârtița.']],
  'moles.time': [['Gata timpul', 'Nu-i nimic. Uită-te deja după cârtița următoare când o gâdili pe asta.'], ['Ceasul a ajuns la capăt', 'Ține mâna pe la mijlocul grădinii: așa ajungi repede la orice gaură.']],
  'stack.slips': [['Câteva scânduri au căzut alături', 'Nu-i nimic. Lasă scândura să treacă o dată și vezi cât de repede merge.'], ['Of, scândurile au alunecat', 'Privește turnul, nu scândura: umbra îți arată locul.']],
  'stack.lean': [['Turnul s-a înclinat', 'Nu-i nimic. Dacă se apleacă la stânga, pune-l pe următorul puțin la dreapta.'], ['Hop, s-a aplecat turnul', 'Îndreaptă-l de la prima aplecare, cât e mică.']],
  'match.moves': [['Gata mutările', 'Nu-i nimic. Potrivește cât mai jos: fructele cad și se pot face singure alte potriviri.'], ['Nu mai sunt mutări', 'Caută locurile unde două la fel stau alături, iar al treilea e la un pas.']],
  'arena.pond': [['Pleosc! O baie în iaz', 'Nu-i nimic. Când te clatini, proptește-te înainte să împingi iar.'], ['Hopa, în apă!', 'Uită-te cât mai e până la capătul bușteanului și împinge rivalul din timp.']],
  'arena.flag': [['Steagul alb, de data asta', 'Nu-i nimic. Alege și mișcări care costă puțin suflu, ca să-ți rămână pentru mai târziu.'], ['Gata suflul', 'Odihnește-te cât stai bine pe picioare, nu când te clatini.']],
  'arena.call': [['Gata turele: a stat mai bine rivalul', 'Nu-i nimic, ai rezistat până la fluier! Spre final contează cine stă mai în față.'], ['A sunat fluierul', 'Păstrează echilibru pentru ultimele ture și împinge rivalul înapoi.']],
  'guardians.home': [['Racheta merge acasă să se odihnească', 'Nu-i nimic. Rămâi între drumurile cu puncte și mișcă-te puțin câte puțin.'], ['Înapoi spre casă', 'Păstrează sclipirea soarelui pentru când vin multe deodată.']],
  'heroes.rest': [['Eroii iau o pauză', ''], ['Echipa își trage sufletul', '']],
  'splash.bath': [['Hopa, la spălat!', 'Nu-i nimic, noroiul se duce. Când vezi roșu pe jos, mută-te de acolo.'], ['Plin de noroi!', 'Stropește de mai departe: ai timp să te ferești.']],
  'words.leaves': [['Gata frunzele', 'Nu-i nimic, cuvântul rămâne al nostru. Începe cu literele pe care le auzi cel mai bine.'], ['Nu mai sunt frunze', 'Spune cuvântul cu voce tare și ascultă cu ce sunet începe.']],
  'words.letters': [['Gata pietrele', 'Nu-i nimic. Uită-te întâi ce cuvinte scurte se văd.'], ['Nu mai sunt pietre', 'Dacă nu vezi niciun cuvânt, scutură lada: literele se așază altfel.']],
  'quiz.few': [['Ai exersat frumos!', 'Trei întrebări se întorc, iar răspunsul lor îl știi deja. Celelalte sunt noi.'], ['Ai aflat lucruri noi!', 'Unele se întorc runda viitoare: trei întrebări pe care acum le știi.']],
  'snap.crumbs': [['Hopa, multe firimituri!', ''], ['Firimituri peste tot!', '']],
};
