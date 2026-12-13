/* =========================================================
   FABRICA DE JUCĂRII – banca de sarcini
   Atelierele: num (numerele), cuv (cuvintele), ist (istețimea),
               cre (creativ), des (descoperirile)
   Nivelurile: 0 = clasa pregătitoare, 1 = clasele I–II, 2 = clasele III–IV

   Câmpuri comune:
     t  tipul sarcinii (vezi mai jos)      d  dificultatea: 1 ușor, 2 mediu, 3 provocare
     q  cerința                            h  indiciul      x  explicația (opțional)

   Tipuri:
     choice  o: variante – PRIMA este corectă (jocul le amestecă); v: true = variante-imagine
     odd     ca „choice”: găsește elementul diferit (prima variantă este intrusul)
     text    a: răspunsuri acceptate (fără diacritice se acceptă și ele); alt: variante pentru
             versiunea simplificată
     order   items: elementele în ordinea CORECTĂ (jocul le amestecă)
     match   pairs: [stânga, dreapta] – trage cuvântul la imagine; shadow: true = umbre
     sort    bins: [{ label, items: [...] }, …] – trage fiecare element în cutia lui
     fill    word: cuvântul, blanks: pozițiile lipsă, tiles: literele oferite (inclusiv capcane)
     pattern seq: modelul cu „?” pentru locurile goale, answer: ce trebuie pus, palette: piese
     puzzle  pic: imaginea (din ART.pictures), n: 2 sau 3 (2 × 2 sau 3 × 3 piese)
     build   base: fundalul (din ART.bases), palette: piese, min: câte piese cel puțin
     open    a: idei (provocare creativă cu răspuns deschis)
   ========================================================= */
window.FABRICA_TASKS = {
  /* ─────────────────────────── 1. ATELIERUL NUMERELOR ─────────────────────────── */
  num: [
    [ // clasa pregătitoare
      { t: 'choice', d: 1, q: 'Câte mere sunt? 🍎🍎🍎', o: ['3', '2', '4'], h: 'Numără cu voce tare și arată fiecare măr.', x: 'Unu, doi, trei: sunt 3 mere.' },
      { t: 'choice', d: 1, q: 'Câte stele vezi? ⭐⭐', o: ['2', '1', '3'], h: 'Numără-le pe rând.', x: 'Sunt 2 stele.' },
      { t: 'choice', d: 1, q: 'Care număr este cel mai mare?', o: ['5', '3', '1'], h: 'Ridică degetele pentru fiecare număr.', x: '5 este mai mare decât 3 și decât 1.' },
      { t: 'choice', d: 1, q: 'Câte degete are o mână?', o: ['5', '3', '10'], h: 'Numără-le pe mâna ta.', x: 'O mână are 5 degete.' },
      { t: 'choice', d: 2, q: 'Continuă: 1, 2, 3, …', o: ['4', '6', '8'], h: 'Adaugă 1 la ultimul număr.', x: 'După 3 vine 4.' },
      { t: 'choice', d: 1, q: 'Câți spiriduși sunt? 🧝🧝', o: ['2', '1', '3'], h: 'Unul, doi…', x: 'Sunt 2 spiriduși.' },
      { t: 'choice', d: 2, q: 'Ce număr vine înainte de 7?', o: ['6', '5', '8'], h: 'Numără înapoi: 7, …', x: '5, 6, 7: înainte de 7 este 6.' },
      { t: 'choice', d: 2, q: 'Câte triunghiuri sunt? 🔺🔺🔺🔺', o: ['4', '3', '5'], h: 'Atinge fiecare triunghi cu degetul.', x: 'Sunt 4 triunghiuri.' },
      { t: 'choice', d: 2, q: 'Care grupă are cele mai puține bomboane?', o: ['2 bomboane', '5 bomboane', '4 bomboane'], h: 'Caută numărul cel mai mic.', x: '2 este mai mic decât 4 și decât 5.' },
      { t: 'choice', d: 1, q: 'Câte roți are o bicicletă?', o: ['2', '1', '4'], h: 'Gândește-te la bicicleta ta.', x: 'Bicicleta are 2 roți.' },
      { t: 'match', d: 2, q: 'Trage fiecare număr la grupa potrivită.', pairs: [['🎁🎁🎁', '3'], ['🎁', '1'], ['🎁🎁🎁🎁🎁', '5']], h: 'Numără cadourile din fiecare grupă.' },
      { t: 'sort', d: 3, q: 'Pune numerele în cutia potrivită.', bins: [{ label: 'mai mici decât 5', items: ['2', '1', '3'] }, { label: 'mai mari decât 5', items: ['8', '9', '7'] }], h: 'Numără până la 10: cele dinainte de 5 sunt mai mici.' },
      { t: 'pattern', d: 2, q: 'Continuă modelul cu globuri.', seq: ['🔴', '🔵', '🔴', '🔵', '?', '?'], answer: ['🔴', '🔵'], palette: ['🔴', '🔵', '🟡'], h: 'Culorile se repetă: roșu, albastru…' },
      { t: 'puzzle', d: 2, q: 'Reface imaginea trenulețului!', pic: 'tren', n: 2, h: 'Începe cu colțurile.' },
      { t: 'order', d: 3, q: 'Așază numerele de la cel mai mic la cel mai mare.', items: ['1', '3', '6', '9'], h: 'Care este cel mai mic? Pune-l primul.' }
    ],
    [ // clasele I–II
      { t: 'choice', d: 1, q: 'Cât fac 15 − 7?', o: ['8', '7', '9'], h: 'Scade întâi 5, apoi încă 2.', x: '15 − 5 = 10, iar 10 − 2 = 8.' },
      { t: 'choice', d: 1, q: 'Continuă șirul: 5, 10, 15, …', o: ['20', '18', '25'], h: 'Se adaugă 5 de fiecare dată.', x: '15 + 5 = 20.' },
      { t: 'choice', d: 2, q: 'Sunt 4 sănii cu câte 3 cadouri. Câte cadouri sunt în total?', o: ['12', '7', '16'], h: '3 + 3 + 3 + 3', x: '4 grupe de câte 3: 3 + 3 + 3 + 3 = 12.' },
      { t: 'text', d: 2, q: 'Cât fac 24 + 18?', a: ['42'], h: 'Adună întâi 24 + 20, apoi scade 2.', x: '24 + 20 = 44, iar 44 − 2 = 42.' },
      { t: 'choice', d: 1, q: 'Câte minute are o oră?', o: ['60', '30', '100'], h: 'Jumătate de oră are 30 de minute.', x: 'O oră are 60 de minute.' },
      { t: 'choice', d: 2, q: 'Cât fac 9 × 3?', o: ['27', '24', '30'], h: '9 + 9 + 9', x: '9 + 9 + 9 = 27.' },
      { t: 'text', d: 3, q: 'Cât fac 100 − 45?', a: ['55'], h: 'Scade întâi 40, apoi 5.', x: '100 − 40 = 60, iar 60 − 5 = 55.' },
      { t: 'choice', d: 1, q: 'Cât este jumătate din 20?', o: ['10', '5', '15'], h: 'Împarte 20 în două părți egale.', x: '10 + 10 = 20, deci jumătatea lui 20 este 10.' },
      { t: 'choice', d: 3, q: 'Un deceniu are 10 ani. Câți ani au două decenii?', o: ['20', '10', '30'], h: '10 + 10', x: '10 + 10 = 20 de ani.' },
      { t: 'choice', d: 1, q: 'Care număr este par?', o: ['12', '7', '9'], h: 'Numerele pare se împart exact la 2.', x: '12 se termină în 2, deci este par.' },
      { t: 'match', d: 2, q: 'Trage fiecare rezultat la calculul lui.', pairs: [['6 + 4', '10'], ['9 − 3', '6'], ['2 × 4', '8']], h: 'Rezolvă fiecare calcul pe rând.' },
      { t: 'sort', d: 2, q: 'Sortează numerele: pare și impare.', bins: [{ label: 'pare', items: ['4', '10', '16'] }, { label: 'impare', items: ['7', '13', '21'] }], h: 'Uită-te la ultima cifră: 0, 2, 4, 6, 8 înseamnă par.' },
      { t: 'order', d: 2, q: 'Ordonează numerele crescător.', items: ['40', '47', '70', '74'], h: 'Compară întâi zecile, apoi unitățile.' },
      { t: 'text', d: 3, q: 'Un spiriduș are 35 de bomboane. Dă 12 colegilor și primește 8 de la Moș. Câte bomboane are acum?', a: ['31'], h: 'Întâi scade, apoi adună.', x: '35 − 12 = 23, iar 23 + 8 = 31.' },
      { t: 'pattern', d: 2, q: 'Construiește șirul mai departe.', seq: ['2', '4', '6', '?', '?'], answer: ['8', '10'], palette: ['8', '9', '10', '12'], h: 'Numărăm din 2 în 2.' }
    ],
    [ // clasele III–IV
      { t: 'choice', d: 1, q: 'Cât fac 125 + 75?', o: ['200', '190', '210'], h: 'Adună întâi unitățile: 5 + 5.', x: '125 + 75 = 200 (5 + 5 = 10, 20 + 70 + 10 = 100, 100 + 100 = 200).' },
      { t: 'choice', d: 1, q: 'Cât fac 8 × 7?', o: ['56', '54', '64'], h: '8 × 5 + 8 × 2', x: '8 × 5 = 40, 8 × 2 = 16, iar 40 + 16 = 56.' },
      { t: 'choice', d: 2, q: '96 de jucării se pun în mod egal în 8 cutii. Câte jucării sunt într-o cutie?', o: ['12', '10', '14'], h: '96 : 8 = ?', x: '96 : 8 = 12, pentru că 8 × 12 = 96.' },
      { t: 'text', d: 2, q: 'Un atelier face 45 de jucării pe oră. Câte jucării face în 6 ore?', a: ['270'], h: '45 × 6 = 40 × 6 + 5 × 6', x: '240 + 30 = 270 de jucării.' },
      { t: 'choice', d: 2, q: 'Cât este (12 + 8) × 3?', o: ['60', '36', '72'], h: 'Întâi se calculează paranteza.', x: '12 + 8 = 20, apoi 20 × 3 = 60.' },
      { t: 'text', d: 2, q: 'Cât este 144 : 12?', a: ['12'], h: 'Ce număr înmulțit cu 12 dă 144?', x: '12 × 12 = 144, deci 144 : 12 = 12.' },
      { t: 'choice', d: 3, q: 'Un tren are 7 vagoane cu câte 24 de locuri. Câte locuri sunt în total?', o: ['168', '148', '178'], h: '7 × 20 + 7 × 4', x: '140 + 28 = 168 de locuri.' },
      { t: 'choice', d: 2, q: 'Cât este un sfert din 80?', o: ['20', '40', '25'], h: 'Un sfert înseamnă că împărțim la 4.', x: '80 : 4 = 20.' },
      { t: 'text', d: 3, q: 'Cât este 350 − 178?', a: ['172'], h: '350 − 180, apoi adaugă 2.', x: '350 − 180 = 170, iar 170 + 2 = 172.' },
      { t: 'choice', d: 3, q: 'Care este cel mai mare număr de trei cifre cu toate cifrele diferite?', o: ['987', '999', '998'], h: 'Cifrele nu au voie să se repete.', x: 'Folosim cele mai mari cifre diferite: 9, 8, 7.' },
      { t: 'match', d: 2, q: 'Trage fiecare rezultat la operația lui.', pairs: [['3 × 25', '75'], ['120 : 4', '30'], ['7 × 9', '63']], h: 'Rezolvă fiecare operație pe rând.' },
      { t: 'sort', d: 3, q: 'Sortează: se împart exact la 5 sau nu?', bins: [{ label: 'se împart la 5', items: ['35', '60', '95'] }, { label: 'nu se împart la 5', items: ['42', '81', '13'] }], h: 'Numerele care se împart la 5 se termină în 0 sau 5.' },
      { t: 'order', d: 2, q: 'Ordonează numerele crescător.', items: ['1 009', '1 090', '1 099', '1 900'], h: 'Compară sutele, apoi zecile și unitățile.' },
      { t: 'text', d: 3, q: 'Moș Crăciun are 4 saci cu câte 125 de cadouri. Împarte 180 de cadouri înainte de miezul nopții. Câte cadouri mai are?', a: ['320'], h: 'Află întâi câte cadouri are în total.', x: '4 × 125 = 500, iar 500 − 180 = 320.' },
      { t: 'pattern', d: 3, q: 'Construiește șirul mai departe.', seq: ['3', '6', '12', '24', '?', '?'], answer: ['48', '96'], palette: ['30', '36', '48', '96'], h: 'Fiecare număr se dublează.' },
      { t: 'puzzle', d: 2, q: 'Reface imaginea rachetei!', pic: 'racheta', n: 3, h: 'Caută întâi piesele cu vârful rachetei.' }
    ]
  ],

  /* ─────────────────────────── 2. ATELIERUL CUVINTELOR ─────────────────────────── */
  cuv: [
    [
      { t: 'choice', d: 1, q: 'Cu ce sunet începe cuvântul „ren”?', o: ['r', 'm', 's'], h: 'Spune cuvântul rar: rrr-en.', x: '„Ren” începe cu sunetul „r”.' },
      { t: 'choice', d: 1, q: 'Care dintre acestea este un personaj?', o: ['spiridușul', 'bradul', 'cadoul'], h: 'Cine vorbește și lucrează în fabrică?', x: 'Spiridușul este un personaj.' },
      { t: 'choice', d: 1, q: 'Care cuvânt rimează cu „ninsoare”?', o: ['floare', 'sanie', 'glob'], h: 'Ascultă cum se termină cuvintele.', x: 'Ninsoare – floare: se termină la fel.' },
      { t: 'choice', d: 2, q: 'Câte litere are cuvântul „brad”?', o: ['4', '3', '5'], h: 'B-R-A-D', x: 'B, R, A, D: 4 litere.' },
      { t: 'choice', d: 1, q: 'Care este litera mare pentru „m”?', o: ['M', 'N', 'W'], h: 'Are aceeași formă, dar mai mare.', x: 'Litera mică „m” – litera mare „M”.' },
      { t: 'choice', d: 2, q: 'Care cuvânt este scris corect?', o: ['zăpadă', 'zapadă', 'zăpadâ'], h: 'Atenție la semnele de deasupra literelor.', x: 'Se scrie „zăpadă”, cu „ă” de două ori.' },
      { t: 'choice', d: 1, q: 'Ce se potrivește: „Moș Crăciun aduce ___.”', o: ['cadouri', 'ploaie', 'supărare'], h: 'Ce primești de Crăciun?', x: 'Moș Crăciun aduce cadouri.' },
      { t: 'choice', d: 2, q: 'Care cuvânt este cel mai lung?', o: ['spiriduș', 'om', 'brad'], h: 'Numără literele fiecărui cuvânt.', x: '„Spiriduș” are 8 litere.' },
      { t: 'choice', d: 3, q: 'Care sunt vocalele din cuvântul „sanie”?', o: ['a, i, e', 's, n', 'a, e'], h: 'Vocalele se pot cânta lung: aaa, iii, eee.', x: 'S-a-n-i-e: vocalele sunt a, i, e.' },
      { t: 'choice', d: 2, q: 'Un glob, două…', o: ['globuri', 'globi', 'globe'], h: 'Spune cu voce tare: două…', x: 'Un glob – două globuri.' },
      { t: 'match', d: 1, q: 'Trage fiecare cuvânt la imaginea lui.', pairs: [['🎄', 'brad'], ['⛄', 'om de zăpadă'], ['🎁', 'cadou']], h: 'Spune numele fiecărei imagini.' },
      { t: 'fill', d: 2, q: 'Completează litera care lipsește.', word: 'SANIE', blanks: [1], tiles: ['A', 'O', 'E'], h: 'Spune rar: s-a-n-i-e.' },
      { t: 'sort', d: 3, q: 'Cu ce sunet încep cuvintele? Pune-le în cutia potrivită.', bins: [{ label: 'încep cu M', items: ['mamă', 'minge', 'moș'] }, { label: 'încep cu S', items: ['sanie', 'soare', 'stea'] }], h: 'Spune fiecare cuvânt și ascultă primul sunet.' },
      { t: 'order', d: 2, q: 'Pune silabele în ordine ca să formezi cuvântul „zăpadă”.', items: ['ză', 'pa', 'dă'], h: 'Bate din palme: ză-pa-dă.' },
      { t: 'puzzle', d: 2, q: 'Reface imaginea ursulețului!', pic: 'urs', n: 2, h: 'Începe cu capul ursulețului.' }
    ],
    [
      { t: 'choice', d: 1, q: 'Alege forma corectă: „Moșul ___ daruri.”', o: ['aduce', 'aduci', 'aduc'], h: 'Cine aduce? Moșul – unul singur.', x: '„Moșul aduce daruri.”' },
      { t: 'choice', d: 1, q: 'Care este opusul cuvântului „vesel”?', o: ['trist', 'bucuros', 'voios'], h: 'Cum te simți când ești supărat?', x: 'Vesel – trist au înțeles opus.' },
      { t: 'choice', d: 2, q: 'Alege propoziția scrisă corect.', o: ['Copiii împodobesc bradul.', 'copiii împodobesc bradul', 'Copiii împodobesc bradul'], h: 'Literă mare la început, punct la final.', x: 'Propoziția începe cu literă mare și se termină cu punct.' },
      { t: 'text', d: 2, q: 'Completează: „Spiridușii ___ (a lucra) în atelier.”', a: ['lucrează'], alt: ['lucrează', 'lucrez', 'lucra'], h: 'Ce fac ei acum?', x: '„Spiridușii lucrează în atelier.”' },
      { t: 'choice', d: 2, q: 'Câte silabe are cuvântul „jucărie”?', o: ['4', '3', '2'], h: 'Bate din palme: ju-că-ri-e.', x: 'Ju-că-ri-e: patru silabe.' },
      { t: 'choice', d: 1, q: 'Care cuvânt arată o acțiune?', o: ['aleargă', 'zăpadă', 'alb'], h: 'Ce poți face?', x: '„Aleargă” arată ce face cineva.' },
      { t: 'choice', d: 2, q: 'Alege forma corectă: „Ei ___ la fabrică.”', o: ['merg', 'merge', 'mergeți'], h: 'Ei – mai mulți.', x: '„Ei merg la fabrică.”' },
      { t: 'text', d: 1, q: 'Scrie opusul cuvântului „cald”.', a: ['rece'], alt: ['rece', 'fierbinte', 'călduț'], h: 'Cum este zăpada?', x: 'Cald – rece.' },
      { t: 'choice', d: 1, q: 'Ce semn punem la sfârșitul unei întrebări?', o: ['?', '.', '!'], h: 'Cum întrebi: „Ninge afară…”', x: 'O întrebare se termină cu semnul întrebării.' },
      { t: 'choice', d: 2, q: 'Un cadou, două…', o: ['cadouri', 'cadouuri', 'cadou'], h: 'Spune cu voce tare: două…', x: 'Un cadou – două cadouri.' },
      { t: 'fill', d: 2, q: 'Completează litera care lipsește.', word: 'JUCĂRIE', blanks: [3], tiles: ['Ă', 'A', 'Â'], h: 'Spune rar: ju-că-ri-e.' },
      { t: 'match', d: 2, q: 'Trage fiecare cuvânt la opusul lui.', pairs: [['mare', 'mic'], ['sus', 'jos'], ['zi', 'noapte'], ['cald', 'rece']], h: 'Cuvintele opuse au înțeles contrar.' },
      { t: 'order', d: 2, q: 'Ordonează cuvintele ca să formezi o propoziție.', items: ['Moș', 'Crăciun', 'vine', 'cu', 'sania.'], h: 'Propoziția începe cu literă mare și se termină cu punct.' },
      { t: 'sort', d: 2, q: 'Sortează: ființe și lucruri.', bins: [{ label: 'ființe', items: ['spiriduș', 'ren', 'pisică'] }, { label: 'lucruri', items: ['sanie', 'glob', 'carte'] }], h: 'Ființele respiră și cresc.' },
      { t: 'fill', d: 3, q: 'Completează literele care lipsesc.', word: 'IARNĂ', blanks: [0, 4], tiles: ['I', 'Ă', 'A', 'E'], h: 'Este anotimpul cu zăpadă.' }
    ],
    [
      { t: 'choice', d: 1, q: 'În propoziția „Spiridușii harnici construiesc jucării”, care este verbul?', o: ['construiesc', 'spiridușii', 'harnici'], h: 'Verbul arată acțiunea.', x: '„Construiesc” arată ce fac spiridușii.' },
      { t: 'choice', d: 2, q: 'Alege adjectivul potrivit pentru „zăpadă”.', o: ['pufoasă', 'aleargă', 'repede'], h: 'Cum este zăpada?', x: '„Pufoasă” arată o însușire a zăpezii.' },
      { t: 'text', d: 2, q: 'Scrie un cuvânt cu înțeles asemănător (sinonim) pentru „vesel”.', a: ['bucuros', 'voios', 'fericit', 'vioi', 'zâmbitor', 'jovial', 'bine dispus'], alt: ['bucuros', 'trist', 'supărat'], h: 'Cum te simți când primești un cadou?', x: 'Sinonime pentru „vesel”: bucuros, voios, fericit.' },
      { t: 'choice', d: 2, q: 'Care propoziție arată că mai multe persoane fac aceeași acțiune?', o: ['Ana și Dan citesc.', 'Ana citește.', 'Cartea este nouă.'], h: 'Caută două nume.', x: 'Ana și Dan citesc amândoi.' },
      { t: 'text', d: 2, q: 'Scrie un cuvânt cu înțeles opus (antonim) pentru „generos”.', a: ['zgârcit', 'avar', 'zgîrcit'], alt: ['zgârcit', 'darnic', 'bun'], h: 'Cum este cineva care nu vrea să dea nimic?', x: 'Generos – zgârcit.' },
      { t: 'choice', d: 2, q: 'Alege forma corectă: „Mâine ei ___ la fabrică.”', o: ['vor veni', 'va veni', 'vine'], h: 'Ei – mai mulți; mâine – în viitor.', x: '„Mâine ei vor veni la fabrică.”' },
      { t: 'choice', d: 3, q: 'Ce figură de stil apare în „zăpada ca un covor alb”?', o: ['comparația', 'personificarea', 'enumerația'], h: 'Observă cuvântul „ca”.', x: 'Zăpada este asemănată cu un covor: comparație.' },
      { t: 'choice', d: 2, q: 'Ce parte de vorbire este „trei” din „trei spiriduși”?', o: ['numeral', 'substantiv', 'verb'], h: 'Arată un număr.', x: '„Trei” arată numărul spiridușilor: numeral.' },
      { t: 'choice', d: 3, q: 'Care cuvânt este un substantiv propriu?', o: ['Laponia', 'fabrică', 'jucărie'], h: 'Substantivele proprii se scriu cu literă mare.', x: '„Laponia” este numele unui ținut anume.' },
      { t: 'choice', d: 2, q: 'Alege scrierea corectă: „Moșul ___ adus daruri copiilor.”', o: ['le-a', 'lea', 'le a'], h: 'Cui a adus? Lor – le-a adus.', x: '„Le-a adus” se scrie cu cratimă.' },
      { t: 'sort', d: 2, q: 'Sortează cuvintele: substantive și verbe.', bins: [{ label: 'substantive', items: ['brad', 'sanie', 'cadou'] }, { label: 'verbe', items: ['cântă', 'aleargă', 'pictează'] }], h: 'Verbele arată acțiuni.' },
      { t: 'match', d: 2, q: 'Trage fiecare sinonim la perechea lui.', pairs: [['a dărui', 'a oferi'], ['frumos', 'minunat'], ['a privi', 'a se uita'], ['nea', 'zăpadă']], h: 'Sinonimele au înțeles asemănător.' },
      { t: 'order', d: 3, q: 'Ordonează propozițiile ca să formezi o poveste.', items: ['Spiridușii au primit o comandă mare.', 'Au lucrat toată noaptea în fabrică.', 'Dimineața, darurile erau gata.', 'Moș Crăciun le-a mulțumit zâmbind.'], h: 'Gândește-te: început, mijloc, sfârșit.' },
      { t: 'fill', d: 3, q: 'Completează literele care lipsesc.', word: 'ÎMPODOBESC', blanks: [0, 8], tiles: ['Î', 'Â', 'S', 'Z'], h: 'Ce facem cu bradul?' },
      { t: 'puzzle', d: 3, q: 'Reface imaginea brăduțului!', pic: 'brad', n: 3, h: 'Steaua este în vârf.' }
    ]
  ],

  /* ─────────────────────────── 3. ATELIERUL ISTEȚIMII ─────────────────────────── */
  ist: [
    [
      { t: 'choice', d: 1, q: 'Ce urmează: cerc, pătrat, cerc, pătrat, …?', o: ['cerc', 'triunghi', 'stea'], h: 'Modelul se repetă.', x: 'După pătrat vine din nou cerc.' },
      { t: 'odd', d: 1, q: 'Care nu este jucărie?', o: ['🥕 morcov', '⚽ minge', '🪆 păpușă'], h: 'Una dintre ele se mănâncă.', x: 'Morcovul este o legumă, nu o jucărie.' },
      { t: 'choice', d: 2, q: 'Două mănuși au câte 5 degete. Câte degete au în total?', o: ['10', '5', '12'], h: '5 + 5', x: '5 + 5 = 10 degete.' },
      { t: 'odd', d: 1, v: true, q: 'Care culoare este diferită?', o: ['🟦', '🟥', '🟥'], h: 'Privește atent culorile.', x: 'Pătratul albastru este diferit.' },
      { t: 'choice', d: 1, v: true, q: 'Ce urmează: 🔺 🔵 🔺 🔵 …?', o: ['🔺', '🔵', '🟩'], h: 'Formele se repetă pe rând.', x: 'După cerc vine din nou triunghiul.' },
      { t: 'choice', d: 3, q: 'Spiridușul sare din 2 în 2: 0, 2, 4, 6, 8. Câte sărituri a făcut?', o: ['4', '5', '3'], h: 'Numără săriturile, nu numerele.', x: '0→2, 2→4, 4→6, 6→8: 4 sărituri.' },
      { t: 'odd', d: 1, q: 'Care nu este rotund?', o: ['📕 cartea', '⚽ mingea', '🌞 soarele'], h: 'Care are colțuri?', x: 'Cartea are colțuri, nu este rotundă.' },
      { t: 'choice', d: 2, q: 'Ce urmează: 1, 3, 5, …?', o: ['7', '6', '8'], h: 'Sări peste un număr de fiecare dată.', x: '1, 3, 5, 7: din 2 în 2.' },
      { t: 'choice', d: 2, q: 'Sunt 3 cutii cu câte 2 bile. Câte bile sunt?', o: ['6', '5', '7'], h: '2 + 2 + 2', x: '2 + 2 + 2 = 6 bile.' },
      { t: 'choice', d: 1, q: 'Ce este mai greu?', o: ['🪨 piatra', '🪶 pana', '🍃 frunza'], h: 'Pe care ai putea-o sufla din palmă?', x: 'Piatra este cea mai grea.' },
      { t: 'sort', d: 2, q: 'Ce folosim iarna și ce folosim vara?', bins: [{ label: '❄️ iarna', items: ['🧤 mănuși', '🛷 sanie', '🧣 fular'] }, { label: '☀️ vara', items: ['🩴 șlapi', '🩳 pantaloni scurți', '👒 pălărie de soare'] }], h: 'Gândește-te: e frig sau e cald?' },
      { t: 'pattern', d: 2, q: 'Continuă modelul.', seq: ['⭐', '🎄', '⭐', '🎄', '?', '?'], answer: ['⭐', '🎄'], palette: ['⭐', '🎄', '🎁'], h: 'Steaua și bradul se repetă.' },
      { t: 'match', d: 1, shadow: true, q: 'Trage fiecare jucărie la umbra ei.', pairs: [['🧸', '🧸'], ['🚂', '🚂'], ['🪁', '🪁']], h: 'Privește forma fiecărei umbre.' },
      { t: 'puzzle', d: 2, q: 'Reface imaginea cadoului!', pic: 'cadou', n: 2, h: 'Funda este sus.' },
      { t: 'order', d: 2, q: 'Așază animalele de la cel mai mic la cel mai mare.', items: ['🐭 șoricelul', '🐱 pisica', '🐻 ursul'], h: 'Care este cel mai mic?' }
    ],
    [
      { t: 'choice', d: 1, q: 'Ce număr lipsește? 3, 6, 9, __, 15', o: ['12', '10', '13'], h: 'Numărăm din 3 în 3.', x: '9 + 3 = 12.' },
      { t: 'choice', d: 1, q: 'Ana e mai înaltă decât Dan. Dan e mai înalt decât Mihai. Cine e cel mai scund?', o: ['Mihai', 'Dan', 'Ana'], h: 'Așază-i în ordine, de la cel mai înalt.', x: 'Ana, Dan, Mihai: Mihai este cel mai scund.' },
      { t: 'choice', d: 1, q: 'Trei spiriduși poartă câte o căciulă. Câte căciuli sunt?', o: ['3', '2', '4'], h: 'Câte una pentru fiecare.', x: 'Un spiriduș – o căciulă: 3 căciuli.' },
      { t: 'order', d: 1, q: 'Ordonează etapele pregătirii unui cadou.', items: ['Aleg darul', 'Împachetez darul', 'Pun fundița'], h: 'Mai întâi alegi, apoi împachetezi.' },
      { t: 'choice', d: 2, q: 'Dacă azi e miercuri, ce zi va fi peste 3 zile?', o: ['sâmbătă', 'vineri', 'joi'], h: 'Numără zilele pe degete.', x: 'Joi (1), vineri (2), sâmbătă (3).' },
      { t: 'choice', d: 2, q: 'Toate cutiile mari stau sus. Cutia roșie este mare. Unde stă cutia roșie?', o: ['sus', 'jos', 'nu știm'], h: 'Regula este valabilă pentru toate cutiile mari.', x: 'Este mare, deci stă sus, ca toate cutiile mari.' },
      { t: 'choice', d: 1, q: 'Ce literă urmează: A, B, C, …?', o: ['D', 'E', 'F'], h: 'Spune alfabetul.', x: 'A, B, C, D.' },
      { t: 'order', d: 1, q: 'Pune numerele în ordine crescătoare.', items: ['7', '12', '20', '35'], h: 'De la cel mai mic la cel mai mare.' },
      { t: 'choice', d: 2, q: 'Culorile se repetă: roșu, galben, albastru, verde. Ce culoare este pe locul 5?', o: ['roșu', 'galben', 'verde'], h: 'După verde, modelul o ia de la capăt.', x: 'Locul 5 începe din nou modelul: roșu.' },
      { t: 'odd', d: 1, q: 'Care nu se potrivește?', o: ['🍎 mărul', '⚪ cercul', '⬛ pătratul'], h: 'Două dintre ele sunt forme geometrice.', x: 'Mărul nu este o formă geometrică.' },
      { t: 'sort', d: 2, q: 'Sortează jucăriile: cu roți și fără roți.', bins: [{ label: 'cu roți', items: ['🚗 mașinuță', '🚂 tren', '🛴 trotinetă'] }, { label: 'fără roți', items: ['🧸 ursuleț', '🪁 zmeu', '🪀 yo-yo'] }], h: 'Care se pot rostogoli pe podea?' },
      { t: 'pattern', d: 2, q: 'Continuă modelul.', seq: ['🔴', '🔴', '🔵', '🔴', '🔴', '🔵', '🔴', '?', '?'], answer: ['🔴', '🔵'], palette: ['🔴', '🔵', '🟡'], h: 'Două roșii, apoi unul albastru.' },
      { t: 'match', d: 2, q: 'Trage fiecare meserie la unealta ei.', pairs: [['🔨 ciocan', 'tâmplar'], ['🖌️ pensulă', 'pictor'], ['🩺 stetoscop', 'medic']], h: 'Cine folosește fiecare unealtă?' },
      { t: 'puzzle', d: 3, q: 'Reface imaginea trenulețului!', pic: 'tren', n: 3, h: 'Locomotiva este în dreapta.' },
      { t: 'choice', d: 3, q: 'Un tată are 3 fiice și fiecare fiică are un frate. Câți copii are tatăl?', o: ['4', '6', '3'], h: 'Fratele este același pentru toate fetele.', x: '3 fiice și un singur fiu: 4 copii.' }
    ],
    [
      { t: 'choice', d: 2, q: 'Culorile se repetă: roșu, galben, albastru, verde. Ce culoare este pe locul 10?', o: ['galben', 'albastru', 'verde'], h: 'Grupul are 4 culori. Unde începe al treilea grup?', x: 'Locurile 9 și 10 încep al treilea grup: roșu, galben.' },
      { t: 'choice', d: 2, q: 'Dacă azi e miercuri, ce zi va fi peste 9 zile?', o: ['vineri', 'joi', 'sâmbătă'], h: '9 zile = o săptămână și încă 2 zile.', x: 'Peste 7 zile e tot miercuri; încă 2 zile: vineri.' },
      { t: 'order', d: 1, q: 'Ordonează pașii rezolvării unei probleme.', items: ['Citesc problema', 'Aleg operațiile', 'Calculez', 'Verific rezultatul'], h: 'Începe cu citirea.' },
      { t: 'choice', d: 3, q: '5 mașini fac 5 jucării în 5 minute. În cât timp fac 10 mașini 10 jucării?', o: ['5 minute', '10 minute', '20 de minute'], h: 'În cât timp face o mașină o jucărie?', x: 'Fiecare mașină face o jucărie în 5 minute, deci 10 mașini fac 10 jucării tot în 5 minute.' },
      { t: 'choice', d: 3, q: 'Ce număr urmează: 2, 6, 12, 20, …?', o: ['30', '28', '32'], h: 'Uită-te la diferențe: +4, +6, +8…', x: 'Următoarea diferență este +10: 20 + 10 = 30.' },
      { t: 'choice', d: 1, q: 'Un cub are 6 fețe. Câte fețe au 4 cuburi?', o: ['24', '12', '30'], h: '4 × 6', x: '4 × 6 = 24 de fețe.' },
      { t: 'odd', d: 2, q: 'Care figură nu are colțuri?', o: ['cercul', 'triunghiul', 'pătratul'], h: 'Desenează-le în aer.', x: 'Cercul nu are colțuri.' },
      { t: 'choice', d: 3, q: 'Ana are 3 frați. Fiecare frate are 2 surori. Câte fete sunt în familie?', o: ['2', '3', '4'], h: 'Surorile sunt aceleași pentru toți frații.', x: 'Surorile fraților sunt Ana și încă o fată: 2 fete.' },
      { t: 'choice', d: 2, q: 'Ce număr urmează: 1, 1, 2, 3, 5, 8, …?', o: ['13', '11', '15'], h: 'Adună ultimele două numere.', x: '5 + 8 = 13.' },
      { t: 'choice', d: 3, q: 'Toate pisicile au mustăți. Tom are mustăți. Este Tom sigur o pisică?', o: ['nu știm sigur', 'da, sigur', 'sigur nu'], h: 'Doar pisicile au mustăți?', x: 'Și alte animale au mustăți, deci nu știm sigur.' },
      { t: 'sort', d: 2, q: 'Sortează figurile: cu colțuri și fără colțuri.', bins: [{ label: 'cu colțuri', items: ['⬛ pătrat', '🔺 triunghi', '▬ dreptunghi'] }, { label: 'fără colțuri', items: ['⚪ cerc', '🥚 oval', '🍩 inel'] }], h: 'Desenează fiecare figură în aer.' },
      { t: 'pattern', d: 3, q: 'Continuă modelul.', seq: ['🔴', '🔵', '🔵', '🔴', '🔵', '🔵', '🔴', '?', '?'], answer: ['🔵', '🔵'], palette: ['🔴', '🔵', '🟡'], h: 'Un roșu, apoi două albastre.' },
      { t: 'match', d: 3, q: 'Trage fiecare număr la șirul pe care îl continuă.', pairs: [['2, 4, 8, 16', '32'], ['1, 4, 7, 10', '13'], ['50, 45, 40', '35']], h: 'Află regula fiecărui șir.' },
      { t: 'puzzle', d: 3, q: 'Reface imaginea omului de zăpadă!', pic: 'om', n: 3, h: 'Pălăria este sus.' },
      { t: 'order', d: 3, q: 'Tim a fost primul la cursa cu sănii, iar Nora a fost ultima. Bobi a sosit după Lili. Ordonează-i de la primul la ultimul.', items: ['Tim', 'Lili', 'Bobi', 'Nora'], h: 'Pune întâi primul și ultimul.' }
    ]
  ],

  /* ─────────────────────────── 4. ATELIERUL CREATIV ─────────────────────────── */
  cre: [
    [
      { t: 'build', d: 2, q: 'Împodobește bradul! Pune pe el cel puțin 5 decorațiuni.', base: 'brad', palette: ['🔴', '🟡', '🔵', '⭐', '🎀', '🍬', '🔔'], min: 5, h: 'Atinge o decorațiune, apoi atinge bradul.' },
      { t: 'build', d: 2, q: 'Construiește un om de zăpadă: pune-i ochi, nas, fular și pălărie.', base: 'om', palette: ['⚫', '🥕', '🧣', '🎩', '🧤', '🔴'], min: 4, h: 'Ce are un om de zăpadă pe cap?' },
      { t: 'open', d: 1, q: 'Spune o jucărie pe care ai inventa-o pentru un prieten. Ce ar putea face?', a: ['O jucărie care ajută', 'O jucărie care învață', 'O jucărie care amuză'], h: 'Gândește-te ce i-ar plăcea prietenului tău.' },
      { t: 'open', d: 1, q: 'Alege un cadou care nu costă bani, dar aduce bucurie.', a: ['O felicitare făcută de mine', 'Un joc împreună', 'Un gest de ajutor'], h: 'Bucuria nu se cumpără.' },
      { t: 'open', d: 2, q: 'Imaginează-ți o jucărie care protejează natura. Ce face ea?', a: ['Strânge gunoaiele', 'Economisește energie', 'Îi învață pe copii să recicleze'], h: 'Gândește-te la ce are nevoie natura.' },
      { t: 'open', d: 1, q: 'Ce culoare ar avea atelierul tău preferat? De ce?', a: ['Albastru, ca cerul', 'Roșu, ca focul', 'Verde, ca bradul'], h: 'Alege o culoare și spune de ce.' },
      { t: 'open', d: 2, q: 'Descrie un spiriduș inventat de tine.', a: ['Un spiriduș curajos', 'Un spiriduș vesel', 'Un spiriduș isteț'], h: 'Dă-i un nume și o calitate.' },
      { t: 'open', d: 1, q: 'Ce cadou i-ai face lui Moș Crăciun?', a: ['O scrisoare de mulțumire', 'Un desen', 'O poveste'], h: 'Ce l-ar bucura?' },
      { t: 'open', d: 3, q: 'Inventează două versuri despre iarnă.', a: ['Zăpada cade lin', 'Bradul strălucește', 'Copiii cântă veseli'], h: 'Caută cuvinte care rimează: nea – stea, brad – cad.' },
      { t: 'open', d: 2, q: 'Ce jucărie ai construi din materiale reciclate?', a: ['Un robot din cutii', 'O mașinuță din sticle', 'O păpușă din resturi de material'], h: 'Ce ai acasă și ai arunca?' },
      { t: 'open', d: 1, q: 'Cum ai ajuta un spiriduș obosit?', a: ['I-aș aduce apă', 'L-aș ajuta să termine', 'L-aș încuraja'], h: 'Ce te ajută pe tine când ești obosit?' },
      { t: 'open', d: 2, q: 'Descrie fabrica ta ideală în trei cuvinte.', a: ['Colorată, veselă, magică', 'Mare, luminoasă, caldă', 'Creativă, prietenoasă, sigură'], h: 'Alege trei cuvinte care arată cum este.' }
    ],
    [
      { t: 'build', d: 2, q: 'Decorează cadoul pentru un coleg! Pune cel puțin 5 decorațiuni.', base: 'cadou', palette: ['🎀', '⭐', '❄️', '💖', '🌟', '🎄', '🔔'], min: 5, h: 'Atinge o decorațiune, apoi atinge cutia.' },
      { t: 'build', d: 3, q: 'Inventează un robot-jucărie: adaugă cel puțin 6 piese.', base: 'robot', palette: ['🔩', '⚙️', '🔋', '💡', '📡', '🦾', '🦿', '👁️'], min: 6, h: 'Ce face robotul tău? Alege piesele potrivite.' },
      { t: 'open', d: 1, q: 'Spune o propoziție despre un spiriduș harnic.', a: ['Spiridușul harnic construiește jucării.', 'Spiridușul harnic îi ajută pe copii.', 'Spiridușul harnic lucrează cu drag.'], h: 'Cine? Ce face?' },
      { t: 'open', d: 1, q: 'Alege un titlu pentru o poveste despre fabrică.', a: ['Fabrica magică', 'Spiridușii iscusiți', 'Darurile Moșului'], h: 'Titlul trebuie să te facă curios.' },
      { t: 'open', d: 1, q: 'Ce i-ai spune lui Moș Crăciun dacă l-ai întâlni?', a: ['Mulțumesc pentru daruri!', 'Ai nevoie de ajutor?', 'Îmi place fabrica ta!'], h: 'Fii politicos și sincer.' },
      { t: 'open', d: 2, q: 'Descrie un cadou perfect pentru un coleg.', a: ['O carte', 'Un joc de societate', 'Un set de desen'], h: 'Gândește-te la ce îi place colegului.' },
      { t: 'open', d: 1, q: 'Spune o urare de Crăciun.', a: ['Crăciun fericit!', 'Sărbători luminoase!', 'Un an nou plin de bucurii!'], h: 'Ce îi dorești celuilalt?' },
      { t: 'open', d: 2, q: 'Ce ai pune într-o cutie a amintirilor?', a: ['O fotografie', 'O scrisoare', 'Un obiect drag'], h: 'Ce te face fericit când îți amintești?' },
      { t: 'open', d: 3, q: 'Inventează un dialog scurt între doi spiriduși.', a: ['– Ce construiești? – Un tren!', '– Ai terminat? – Aproape!', '– Hai să sărbătorim!'], h: 'Replici scurte, cu linie de dialog.' },
      { t: 'open', d: 2, q: 'Descrie mirosul din fabrica de jucării.', a: ['A scorțișoară', 'A brad', 'A ciocolată caldă'], h: 'Folosește-ți imaginația și simțurile.' },
      { t: 'open', d: 2, q: 'Ce joc ai inventa pentru spiriduși?', a: ['Prinde cadoul', 'Ghicește jucăria', 'Cursa săniilor'], h: 'Spune numele și o regulă.' },
      { t: 'open', d: 2, q: 'Spune o propoziție cu cuvintele „zăpadă” și „bucurie”.', a: ['Zăpada aduce bucurie.', 'Copiii simt bucurie în zăpadă.', 'Bucuria copiilor crește odată cu zăpada.'], h: 'Folosește ambele cuvinte.' }
    ],
    [
      { t: 'build', d: 3, q: 'Proiectează un robot-jucărie care ajută la curățenie: cel puțin 6 piese.', base: 'robot', palette: ['🔩', '⚙️', '🔋', '💡', '📡', '🦾', '🦿', '🧹'], min: 6, h: 'Ce piese îl ajută să facă ordine?' },
      { t: 'build', d: 2, q: 'Împodobește bradul clasei: cel puțin 7 decorațiuni, într-un model care se repetă.', base: 'brad', palette: ['🔴', '🟡', '🔵', '⭐', '🎀', '🍬', '🔔'], min: 7, h: 'Poți alterna două culori.' },
      { t: 'open', d: 2, q: 'Spune un paragraf scurt despre fabrică.', a: ['Fabrica este plină de spiriduși harnici care construiesc jucării.', 'În fabrică domnește bucuria, iar spiridușii lucrează cu drag.', 'Fabrica este un loc magic, unde fiecare jucărie are o poveste.'], h: 'Trei propoziții legate între ele.' },
      { t: 'open', d: 2, q: 'Inventează o poveste de Crăciun în trei propoziții.', a: ['Era o iarnă geroasă. Spiridușii lucrau de zor. Moșul zâmbea fericit.'], h: 'Început, mijloc, sfârșit.' },
      { t: 'open', d: 2, q: 'Scrie începutul unei scrisori către Moș Crăciun.', a: ['Dragă Moșule, îți mulțumesc pentru tot.', 'Dragă Moșule, îmi doresc un cadou special.', 'Dragă Moșule, te rog să-i ajuți pe copiii care au nevoie.'], h: 'Începe cu o formulă de adresare.' },
      { t: 'open', d: 3, q: 'Descrie o jucărie care ar putea schimba lumea.', a: ['O jucărie care îi învață pe copii să fie buni.', 'O jucărie care curăță aerul.', 'O jucărie care aduce prieteni împreună.'], h: 'Ce problemă rezolvă?' },
      { t: 'open', d: 2, q: 'Inventează o reclamă de trei propoziții pentru fabrică.', a: ['Vino la Fabrica de jucării! Aici magia prinde viață. Te așteptăm cu drag!'], h: 'Convinge-ți ascultătorii.' },
      { t: 'open', d: 2, q: 'Inventează un cântec scurt despre iarnă.', a: ['Iarna vine, zăpada cade, copiii cântă, bucuria e mare.'], h: 'Rime simple, ritm vesel.' },
      { t: 'open', d: 1, q: 'Ce le-ai spune colegilor despre fabrică?', a: ['Este un loc unde înveți jucându-te.', 'Spiridușii te ajută să înveți.', 'Aici fiecare răspuns aduce o jucărie.'], h: 'Convinge-i să o viziteze.' },
      { t: 'open', d: 1, q: 'Descrie un cadou care nu se vede, dar se simte.', a: ['O îmbrățișare', 'Un zâmbet', 'O vorbă bună'], h: 'Nu se poate împacheta.' },
      { t: 'open', d: 1, q: 'Spune o propoziție despre prietenie.', a: ['Prietenia este un cadou neprețuit.', 'Prietenii te ajută mereu.', 'Un prieten adevărat este o comoară.'], h: 'De ce sunt importanți prietenii?' },
      { t: 'open', d: 2, q: 'Inventează un final fericit pentru povestea fabricii.', a: ['Toți copiii au primit daruri și au zâmbit.', 'Spiridușii au sărbătorit toată noaptea.', 'Moșul a promis că va reveni.'], h: 'Cum se termină cu bine?' }
    ]
  ],

  /* ─────────────────────────── 5. ATELIERUL DESCOPERIRILOR ─────────────────────────── */
  des: [
    [
      { t: 'choice', d: 1, q: 'În ce anotimp sărbătorim Crăciunul în România?', o: ['iarna', 'vara', 'primăvara'], h: 'Când ninge?', x: 'Crăciunul este pe 25 decembrie, iarna.' },
      { t: 'choice', d: 2, q: 'Ce parte a plantei absoarbe apa din pământ?', o: ['rădăcina', 'floarea', 'frunza'], h: 'Este ascunsă în pământ.', x: 'Rădăcina absoarbe apa din sol.' },
      { t: 'choice', d: 1, q: 'Ce facem cu hârtia folosită, ca să ocrotim natura?', o: ['o reciclăm', 'o aruncăm pe jos', 'o ardem'], h: 'O punem în containerul albastru.', x: 'Hârtia se reciclează și devine hârtie nouă.' },
      { t: 'choice', d: 2, q: 'Care animal doarme toată iarna (hibernează)?', o: ['ariciul', 'rândunica', 'calul'], h: 'Are țepi și se face ghem.', x: 'Ariciul hibernează toată iarna.' },
      { t: 'choice', d: 1, q: 'Ce ne dă Soarele?', o: ['lumină și căldură', 'ploaie', 'zăpadă'], h: 'Privește cerul vara.', x: 'Soarele ne dă lumină și căldură.' },
      { t: 'choice', d: 1, q: 'Câte picioare are o pasăre?', o: ['2', '4', '6'], h: 'Gândește-te la o vrabie.', x: 'Păsările au 2 picioare.' },
      { t: 'choice', d: 1, q: 'Unde trăiește peștele?', o: ['în apă', 'în copac', 'în pământ'], h: 'Peștele înoată.', x: 'Peștele trăiește în apă.' },
      { t: 'odd', d: 2, q: 'Care nu este un animal?', o: ['🌻 floarea-soarelui', '🐶 cățelul', '🐦 vrabia'], h: 'Una dintre ele este o plantă.', x: 'Floarea-soarelui este o plantă.' },
      { t: 'choice', d: 2, q: 'Ce se întâmplă cu zăpada când se încălzește?', o: ['se topește', 'crește', 'se face nisip'], h: 'Ce se întâmplă cu înghețata la soare?', x: 'Zăpada se topește și devine apă.' },
      { t: 'choice', d: 1, q: 'Cu ce auzim?', o: ['cu urechile', 'cu ochii', 'cu nasul'], h: 'Arată pe capul tău.', x: 'Auzim cu urechile.' },
      { t: 'match', d: 1, q: 'Trage fiecare loc la animalul care trăiește acolo.', pairs: [['🐟', 'apă'], ['🐦', 'cuib'], ['🐻', 'pădure']], h: 'Unde își are casa fiecare?' },
      { t: 'sort', d: 2, q: 'Sortează: fructe și legume.', bins: [{ label: 'fructe', items: ['🍎 măr', '🍐 pară', '🍇 struguri'] }, { label: 'legume', items: ['🥕 morcov', '🥔 cartof', '🥒 castravete'] }], h: 'Fructele sunt de obicei dulci.' },
      { t: 'order', d: 2, q: 'Cum crește o plantă? Pune imaginile în ordine.', items: ['🌰 sămânța', '🌱 firul mic', '🌿 planta', '🌻 floarea'], h: 'Totul începe cu o sămânță.' },
      { t: 'puzzle', d: 2, q: 'Reface imaginea omului de zăpadă!', pic: 'om', n: 2, h: 'Pălăria este sus.' }
    ],
    [
      { t: 'choice', d: 1, q: 'Care sunt lunile de iarnă?', o: ['decembrie, ianuarie, februarie', 'iunie, iulie, august', 'martie, aprilie, mai'], h: 'În ce lună este Crăciunul?', x: 'Iarna: decembrie, ianuarie și februarie.' },
      { t: 'choice', d: 2, q: 'În ce stare este apa când devine gheață?', o: ['solidă', 'lichidă', 'gazoasă'], h: 'Gheața o poți ține în mână.', x: 'Gheața este apă în stare solidă.' },
      { t: 'choice', d: 1, q: 'Ce pasăre pleacă toamna în țările calde?', o: ['barza', 'vrabia', 'cioara'], h: 'Are picioare lungi și cuib pe stâlpi.', x: 'Barza este o pasăre călătoare.' },
      { t: 'choice', d: 1, q: 'De ce avem nevoie ca să respirăm?', o: ['de aer', 'de nisip', 'de zahăr'], h: 'Inspiră adânc!', x: 'Respirăm aer.' },
      { t: 'choice', d: 3, q: 'Ce rol au frunzele pentru plantă?', o: ['o hrănesc, folosind lumina Soarelui', 'o fixează în pământ', 'o fac să miroasă frumos'], h: 'Frunzele „prind” lumina.', x: 'Frunzele folosesc lumina ca să facă hrana plantei.' },
      { t: 'choice', d: 1, q: 'Câte zile are o săptămână?', o: ['7', '5', '10'], h: 'Luni, marți…', x: 'Săptămâna are 7 zile.' },
      { t: 'choice', d: 2, q: 'Ce obiect este atras de magnet?', o: ['un cui de fier', 'o radieră', 'o bucată de lemn'], h: 'Magnetul atrage fierul.', x: 'Cuiul de fier este atras de magnet.' },
      { t: 'choice', d: 2, q: 'De ce purtăm haine groase iarna?', o: ['ca să păstrăm căldura corpului', 'ca să fim mai înalți', 'ca să alergăm mai repede'], h: 'Cum te simți afară fără geacă?', x: 'Hainele groase păstrează căldura corpului.' },
      { t: 'choice', d: 1, q: 'Care animal este domestic?', o: ['vaca', 'lupul', 'vulpea'], h: 'Trăiește lângă casa omului.', x: 'Vaca este un animal domestic.' },
      { t: 'choice', d: 3, q: 'Ce instrument măsoară temperatura?', o: ['termometrul', 'rigla', 'cântarul'], h: 'Îl folosim când avem febră.', x: 'Termometrul măsoară temperatura.' },
      { t: 'sort', d: 2, q: 'Sortează animalele: domestice și sălbatice.', bins: [{ label: 'domestice', items: ['🐄 vacă', '🐑 oaie', '🐕 câine'] }, { label: 'sălbatice', items: ['🐺 lup', '🦊 vulpe', '🐻 urs'] }], h: 'Care trăiesc lângă om?' },
      { t: 'match', d: 2, q: 'Trage fiecare simț la organul lui.', pairs: [['👂', 'auzul'], ['👁️', 'văzul'], ['👃', 'mirosul'], ['👅', 'gustul']], h: 'Cu ce auzim? Cu ce vedem?' },
      { t: 'order', d: 2, q: 'Ordonează anotimpurile, începând cu primăvara.', items: ['🌸 primăvara', '☀️ vara', '🍂 toamna', '❄️ iarna'], h: 'Ce vine după primăvară?' },
      { t: 'sort', d: 3, q: 'Sortează: viețuitoare și lucruri fără viață.', bins: [{ label: 'viețuitoare', items: ['🌳 copac', '🐞 buburuză', '🍄 ciupercă'] }, { label: 'fără viață', items: ['🪨 piatră', '💧 apă', '🧊 gheață'] }], h: 'Viețuitoarele cresc și se hrănesc.' }
    ],
    [
      { t: 'choice', d: 1, q: 'La ce temperatură îngheață apa?', o: ['0 °C', '10 °C', '100 °C'], h: 'Este punctul de pornire al termometrului.', x: 'Apa îngheață la 0 °C și fierbe la 100 °C.' },
      { t: 'choice', d: 2, q: 'Ce organ pompează sângele în corp?', o: ['inima', 'plămânii', 'stomacul'], h: 'O simți bătând în piept.', x: 'Inima pompează sângele.' },
      { t: 'choice', d: 2, q: 'Care animal este mamifer?', o: ['delfinul', 'rechinul', 'pinguinul'], h: 'Mamiferele își hrănesc puii cu lapte.', x: 'Delfinul respiră aer și își hrănește puii cu lapte.' },
      { t: 'choice', d: 3, q: 'Ce gaz eliberează plantele în timpul fotosintezei?', o: ['oxigenul', 'dioxidul de carbon', 'azotul'], h: 'Este gazul pe care îl respirăm.', x: 'Plantele produc oxigen în prezența luminii.' },
      { t: 'choice', d: 2, q: 'Câte planete are Sistemul Solar?', o: ['8', '9', '7'], h: 'Mercur, Venus, Pământ, Marte…', x: 'Sistemul Solar are 8 planete.' },
      { t: 'choice', d: 2, q: 'Ce produce alternanța zi – noapte?', o: ['rotația Pământului în jurul axei sale', 'mișcarea Lunii', 'norii'], h: 'Se întâmplă o dată la 24 de ore.', x: 'Pământul se rotește în jurul axei sale în aproximativ 24 de ore.' },
      { t: 'choice', d: 3, q: 'Ce ne trebuie pentru un circuit electric simplu?', o: ['o baterie, fire și un bec', 'doar un bec', 'apă și sare'], h: 'Curentul are nevoie de o sursă și de un drum închis.', x: 'Bateria, firele și becul formează un circuit.' },
      { t: 'choice', d: 2, q: 'Care este cea mai mare planetă din Sistemul Solar?', o: ['Jupiter', 'Marte', 'Venus'], h: 'Este o planetă gazoasă uriașă.', x: 'Jupiter este cea mai mare planetă.' },
      { t: 'choice', d: 3, q: 'De ce iarna, afară, ne iese „abur” din gură?', o: ['vaporii din respirație se condensează în aerul rece', 'aerul îngheață în gură', 'respirăm fum'], h: 'Aerul expirat este cald și umed.', x: 'Vaporii de apă se răcesc și formează picături foarte mici.' },
      { t: 'choice', d: 2, q: 'Din ce material ar fi cea mai călduroasă mănușă?', o: ['lână', 'metal', 'sticlă'], h: 'Din ce sunt făcute puloverele de iarnă?', x: 'Lâna păstrează bine căldura.' },
      { t: 'sort', d: 2, q: 'Sortează: conduc electricitatea sau nu?', bins: [{ label: 'conduc', items: ['🔩 cui de fier', '🥄 lingură de metal', '📎 agrafă'] }, { label: 'nu conduc', items: ['🪵 lemn', '🎈 balon de cauciuc', '🧸 jucărie de pluș'] }], h: 'Metalele conduc electricitatea.' },
      { t: 'order', d: 3, q: 'Ordonează planetele, începând cu cea mai apropiată de Soare.', items: ['Mercur', 'Venus', 'Pământ', 'Marte'], h: 'Pământul este a treia planetă.' },
      { t: 'match', d: 2, q: 'Trage fiecare rol la organul potrivit.', pairs: [['❤️ inima', 'pompează sângele'], ['🫁 plămânii', 'ne ajută să respirăm'], ['🧠 creierul', 'coordonează corpul']], h: 'Gândește-te la ce face fiecare organ.' },
      { t: 'sort', d: 3, q: 'Sortează apa după starea ei: solidă sau lichidă.', bins: [{ label: 'solidă', items: ['🧊 gheață', '❄️ fulg de zăpadă', '🏔️ ghețar'] }, { label: 'lichidă', items: ['💧 picătură de ploaie', '🌊 valul mării', '🚰 apă de la robinet'] }], h: 'Care se poate turna?' }
    ]
  ]
};
