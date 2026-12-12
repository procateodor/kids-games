/*
 * Banca de provocări – „Brăduțul cu surprize” (CRED în Educație)
 *
 * c  – categoria: ro (Limba română), mate (Matematică), st (Științe),
 *      cg (Cultură generală), cr (Creativitate)
 * g  – clasa: 0 = pregătitoare, 1 = I, 2 = a II-a, 3 = a III-a, 4 = a IV-a
 * q  – cerința
 * o  – variantele de răspuns (PRIMA este cea corectă; jocul le amestecă).
 *      Fără „o”, provocarea este o sarcină deschisă validată de profesor.
 * h  – indiciu / variantă de adaptare
 * x  – explicația afișată după răspuns
 */
window.BRADUT_BANK = [
  // ───────────────────────── LIMBA ROMÂNĂ ─────────────────────────
  { c: 'ro', g: 0, q: 'Cu ce sunet începe cuvântul „brad”?', o: ['b', 'r', 'd'], h: 'Spune rar: b-r-a-d.', x: '„Brad” începe cu sunetul „b”, ca „bunică” și „bomboană”.' },
  { c: 'ro', g: 0, q: 'Câte silabe are cuvântul „zăpadă”? Bate din palme!', o: ['3', '2', '4'], h: 'Bate din palme la fiecare parte: ză-pa-dă.', x: 'Ză-pa-dă: trei bătăi din palme, trei silabe.' },
  { c: 'ro', g: 0, q: 'Care cuvânt rimează cu „stea”?', o: ['nea', 'brad', 'glob'], h: 'Ascultă cum se termină cuvintele.', x: 'Stea – nea: amândouă se termină la fel.' },
  { c: 'ro', g: 0, q: 'Cu ce sunet se termină cuvântul „glob”?', o: ['b', 'g', 'o'], h: 'Spune cuvântul încet și ascultă ultimul sunet.', x: 'Glo-b: ultimul sunet este „b”.' },
  { c: 'ro', g: 0, q: 'Spune trei cuvinte care încep cu sunetul „s”.', h: 'De exemplu: sanie, soare, spiriduș…' },
  { c: 'ro', g: 0, q: 'Spune-ți prenumele și bate din palme pentru fiecare silabă.', h: 'Colegii te pot ajuta să desparți prenumele în silabe.' },

  { c: 'ro', g: 1, q: 'Câte silabe are cuvântul „spiriduș”?', o: ['3', '2', '4'], h: 'Bate din palme: spi-ri-duș.', x: 'Spi-ri-duș are trei silabe.' },
  { c: 'ro', g: 1, q: 'Ce semn de punctuație punem la sfârșitul unei întrebări?', o: ['semnul întrebării (?)', 'punctul (.)', 'semnul exclamării (!)'], h: 'Gândește-te la propoziția „Ninge afară?”', x: 'O întrebare se încheie cu semnul întrebării: „?”.' },
  { c: 'ro', g: 1, q: 'Care este opusul cuvântului „cald”?', o: ['rece', 'fierbinte', 'mare'], h: 'Cum este zăpada?', x: 'Cald – rece sunt cuvinte cu înțeles opus.' },
  { c: 'ro', g: 1, q: 'Ce literă lipsește din cuvântul „b _ a d”?', o: ['r', 'l', 'n'], h: 'Copacul care se împodobește de Crăciun…', x: 'Cuvântul este „brad”: lipsește litera „r”.' },
  { c: 'ro', g: 1, q: 'Care cuvânt este scris corect?', o: ['Crăciun', 'Craciun', 'Crăcun'], h: 'Atenție la „ă” și la grupul „ci”.', x: 'Se scrie „Crăciun”, cu „ă” și cu grupul „ci”.' },
  { c: 'ro', g: 1, q: 'Alcătuiește o propoziție cu cuvântul „sanie”.', h: 'Nu uita: propoziția începe cu literă mare și se încheie cu punct.' },

  { c: 'ro', g: 2, q: 'Alege forma corectă: „Moș Crăciun ___ adus un cadou.”', o: ['i-a', 'ia', 'i a'], h: 'Poți spune „lui i-a adus”?', x: '„I-a” (lui i-a adus) se scrie cu cratimă.' },
  { c: 'ro', g: 2, q: 'Care este forma de plural a cuvântului „brad”?', o: ['brazi', 'bradi', 'brăzi'], h: 'Un brad, doi…', x: 'Un brad – doi brazi.' },
  { c: 'ro', g: 2, q: 'Care cuvânt are același înțeles cu „zăpadă”?', o: ['nea', 'ploaie', 'gheață'], h: 'Gândește-te la expresia „alb ca …”.', x: '„Nea” și „omăt” sunt sinonime pentru „zăpadă”.' },
  { c: 'ro', g: 2, q: 'Câte litere are cuvântul „iarnă”?', o: ['5', '4', '6'], h: 'Scrie cuvântul în aer, literă cu literă.', x: 'I-a-r-n-ă: cinci litere.' },
  { c: 'ro', g: 2, q: 'Ce fel de propoziție este: „Ce frumos ninge!”?', o: ['exclamativă', 'interogativă', 'enunțiativă'], h: 'Uită-te la semnul de la sfârșit.', x: 'Exprimă o emoție puternică, deci este exclamativă.' },
  { c: 'ro', g: 2, q: 'Găsește trei cuvinte care rimează cu „ninge”.', h: 'De exemplu: atinge, împinge, stinge…' },

  { c: 'ro', g: 3, q: 'Ce parte de vorbire este cuvântul „albă” din „zăpada albă”?', o: ['adjectiv', 'substantiv', 'verb'], h: 'Cum este zăpada?', x: '„Albă” arată o însușire a zăpezii: este adjectiv.' },
  { c: 'ro', g: 3, q: 'Care este predicatul în propoziția: „Copiii construiesc un om de zăpadă.”?', o: ['construiesc', 'copiii', 'zăpadă'], h: 'Ce fac copiii?', x: '„Construiesc” spune ce fac copiii: este predicatul.' },
  { c: 'ro', g: 3, q: 'Alege scrierea corectă:', o: ['într-o zi', 'într o zi', 'întro zi'], h: 'Între „într” și „o” punem un semn special.', x: '„Într-o” se scrie cu cratimă.' },
  { c: 'ro', g: 3, q: 'Care dintre cuvinte este un substantiv propriu?', o: ['București', 'oraș', 'munte'], h: 'Substantivele proprii se scriu cu literă mare.', x: '„București” este numele unui oraș anume: substantiv propriu.' },
  { c: 'ro', g: 3, q: 'Care este antonimul verbului „a deschide”?', o: ['a închide', 'a desface', 'a dărui'], h: 'Ce faci cu ușa când intră frigul?', x: 'A deschide – a închide au înțelesuri opuse.' },
  { c: 'ro', g: 3, q: 'Spune trei însușiri (adjective) potrivite pentru un brad de Crăciun.', h: 'De exemplu: înalt, verde, strălucitor…' },

  { c: 'ro', g: 4, q: 'Care este subiectul în propoziția: „Fulgii de nea cad liniștit.”?', o: ['fulgii', 'cad', 'liniștit'], h: 'Cine cad?', x: '„Fulgii” arată cine face acțiunea: este subiectul.' },
  { c: 'ro', g: 4, q: 'Ce parte de vorbire este „noi” din propoziția „Noi colindăm.”?', o: ['pronume personal', 'substantiv', 'verb'], h: 'Ține locul numelor unor persoane.', x: '„Noi” este pronume personal, persoana I, numărul plural.' },
  { c: 'ro', g: 4, q: 'Alege forma corectă: „Ei ___ cumpărat un brad.”', o: ['și-au', 'șiau', 'și au'], h: 'Pronumele „își” și verbul „au” se leagă printr-un semn.', x: '„Și-au cumpărat” se scrie cu cratimă.' },
  { c: 'ro', g: 4, q: 'Completează corect: „___ au împodobit bradul.”', o: ['Copiii', 'Copii', 'Copi'], h: 'Care copii? Cei cunoscuți – deci cu articol.', x: 'Cu articol hotărât, „copiii” se scrie cu trei de „i”.' },
  { c: 'ro', g: 4, q: 'Ce înseamnă expresia „a avea inimă de aur”?', o: ['a fi foarte bun', 'a fi bogat', 'a purta un colier de aur'], h: 'Este o expresie cu sens figurat.', x: 'Cine are „inimă de aur” este foarte bun și generos.' },
  { c: 'ro', g: 4, q: 'Povestește în trei propoziții o întâmplare de iarnă, folosind cuvintele „brad”, „colind” și „prieten”.', h: 'Gândește-te la început, mijloc și sfârșit.' },

  // ───────────────────────── MATEMATICĂ ─────────────────────────
  { c: 'mate', g: 0, q: 'Câte globuri vezi aici? 🔴 🔴 🔴 🔵 🔵', o: ['5', '4', '6'], h: 'Arată fiecare glob cu degetul și numără.', x: 'Trei globuri roșii și două albastre: cinci globuri.' },
  { c: 'mate', g: 0, q: 'Cât fac 3 + 2?', o: ['5', '6', '4'], h: 'Ridică 3 degete, apoi încă 2.', x: '3 + 2 = 5' },
  { c: 'mate', g: 0, q: 'Ce număr vine după 7?', o: ['8', '6', '9'], h: 'Numără: 5, 6, 7, …', x: 'După 7 urmează 8.' },
  { c: 'mate', g: 0, q: 'Câte laturi are un triunghi?', o: ['3', '4', '2'], h: 'Desenează-l în aer cu degetul.', x: 'Triunghiul are 3 laturi (și 3 colțuri).' },
  { c: 'mate', g: 0, q: 'Pe brad erau 6 globuri. Unul a căzut. Câte globuri au rămas?', o: ['5', '7', '4'], h: 'Ridică 6 degete și strânge unul.', x: '6 – 1 = 5' },
  { c: 'mate', g: 0, q: 'Care număr este mai mare: 4 sau 9?', o: ['9', '4'], h: 'Care număr vine mai târziu când numeri?', x: '9 este mai mare decât 4.' },

  { c: 'mate', g: 1, q: 'Cât fac 8 + 7?', o: ['15', '14', '16'], h: 'Completează mai întâi până la 10: 8 + 2, apoi încă 5.', x: '8 + 7 = 15' },
  { c: 'mate', g: 1, q: 'Cât fac 20 – 9?', o: ['11', '12', '9'], h: 'Scade întâi 10, apoi adaugă 1.', x: '20 – 9 = 11' },
  { c: 'mate', g: 1, q: 'Câte zeci are numărul 47?', o: ['4 zeci', '7 zeci', '47 de zeci'], h: 'Prima cifră arată zecile.', x: '47 = 4 zeci și 7 unități.' },
  { c: 'mate', g: 1, q: 'Care sunt vecinii numărului 50?', o: ['49 și 51', '40 și 60', '48 și 52'], h: 'Numărul dinainte și numărul de după.', x: 'Vecinii lui 50 sunt 49 și 51.' },
  { c: 'mate', g: 1, q: 'Pe brad sunt 8 globuri roșii și 6 albastre. Câte globuri sunt în total?', o: ['14', '13', '2'], h: '„În total” înseamnă că adunăm.', x: '8 + 6 = 14 globuri' },
  { c: 'mate', g: 1, q: 'Ce număr lipsește: 10, 20, 30, __, 50?', o: ['40', '35', '60'], h: 'Numărăm din 10 în 10.', x: 'Șirul crește din 10 în 10: urmează 40.' },

  { c: 'mate', g: 2, q: 'Cât fac 5 × 4?', o: ['20', '9', '25'], h: '5 + 5 + 5 + 5', x: '5 × 4 = 20' },
  { c: 'mate', g: 2, q: 'Cât fac 10 : 2?', o: ['5', '8', '20'], h: 'Împarte 10 bomboane la 2 copii.', x: '10 : 2 = 5' },
  { c: 'mate', g: 2, q: 'Moș Crăciun are 3 saci cu câte 5 cadouri. Câte cadouri are în total?', o: ['15', '8', '12'], h: '5 + 5 + 5 sau 3 × 5', x: '3 × 5 = 15 cadouri' },
  { c: 'mate', g: 2, q: 'Câți centimetri are un metru?', o: ['100', '10', '1000'], h: 'Gândește-te la rigla de un metru a clasei.', x: '1 m = 100 cm' },
  { c: 'mate', g: 2, q: 'Cât fac 345 + 120?', o: ['465', '455', '565'], h: 'Adună unitățile, zecile, apoi sutele.', x: '345 + 120 = 465' },
  { c: 'mate', g: 2, q: 'Care dintre numere este par?', o: ['18', '13', '21'], h: 'Numerele pare se termină în 0, 2, 4, 6 sau 8.', x: '18 se termină în 8, deci este par.' },

  { c: 'mate', g: 3, q: 'Cât fac 7 × 8?', o: ['56', '54', '63'], h: '7 × 8 = 7 × 4 × 2', x: '7 × 8 = 56' },
  { c: 'mate', g: 3, q: 'Cât fac 63 : 9?', o: ['7', '6', '8'], h: 'Ce număr înmulțit cu 9 dă 63?', x: '63 : 9 = 7, pentru că 7 × 9 = 63.' },
  { c: 'mate', g: 3, q: 'Spiridușul împarte în mod egal 24 de bomboane la 6 copii. Câte bomboane primește fiecare?', o: ['4', '6', '3'], h: '„În mod egal” înseamnă împărțire.', x: '24 : 6 = 4 bomboane' },
  { c: 'mate', g: 3, q: 'Cât este sfertul lui 20?', o: ['5', '4', '10'], h: 'Sfertul înseamnă că împărțim la 4.', x: '20 : 4 = 5' },
  { c: 'mate', g: 3, q: 'Ce număr este scris cu cifre romane: XII?', o: ['12', '11', '7'], h: 'X = 10, I = 1', x: 'XII = 10 + 1 + 1 = 12' },
  { c: 'mate', g: 3, q: 'Un brad costă 150 de lei, iar o ghirlandă 35 de lei. Cât costă împreună?', o: ['185 de lei', '175 de lei', '115 lei'], h: '„Împreună” înseamnă adunare.', x: '150 + 35 = 185 de lei' },
  { c: 'mate', g: 3, q: 'Câte minute are o oră și jumătate?', o: ['90', '60', '130'], h: 'O oră are 60 de minute, jumătate de oră are…', x: '60 + 30 = 90 de minute' },

  { c: 'mate', g: 4, q: 'Cât fac 125 × 4?', o: ['500', '450', '400'], h: '100 × 4 + 25 × 4', x: '125 × 4 = 500' },
  { c: 'mate', g: 4, q: 'Cât reprezintă 3/4 din 100?', o: ['75', '25', '34'], h: 'Află întâi o pătrime: 100 : 4.', x: '100 : 4 = 25, iar 25 × 3 = 75.' },
  { c: 'mate', g: 4, q: 'Cât face 2 + 3 × 4?', o: ['14', '20', '9'], h: 'Înmulțirea se face înaintea adunării.', x: '3 × 4 = 12, apoi 2 + 12 = 14.' },
  { c: 'mate', g: 4, q: 'Care este perimetrul unui dreptunghi cu lungimea de 6 cm și lățimea de 4 cm?', o: ['20 cm', '24 cm', '10 cm'], h: 'Adună toate cele patru laturi.', x: '6 + 4 + 6 + 4 = 20 cm' },
  { c: 'mate', g: 4, q: 'Cum se scrie anul 2026 cu cifre romane?', o: ['MMXXVI', 'MMXXIV', 'MCMXXVI'], h: 'M = 1000, X = 10, V = 5, I = 1', x: 'MM = 2000, XX = 20, VI = 6' },
  { c: 'mate', g: 4, q: 'Care este succesorul numărului 99 999?', o: ['100 000', '99 998', '1 000 000'], h: 'Succesorul este numărul care urmează.', x: '99 999 + 1 = 100 000' },

  // ───────────────────────── ȘTIINȚE ─────────────────────────
  { c: 'st', g: 0, q: 'Ce anotimp vine după toamnă?', o: ['iarna', 'primăvara', 'vara'], h: 'Este anotimpul cu zăpadă.', x: 'După toamnă vine iarna.' },
  { c: 'st', g: 0, q: 'Ce animal ne dă lapte?', o: ['vaca', 'găina', 'peștele'], h: 'Face „muuu”!', x: 'Vaca ne dă lapte.' },
  { c: 'st', g: 0, q: 'Ce se întâmplă cu omul de zăpadă când vine căldura?', o: ['se topește', 'crește', 'îngheață'], h: 'Ce se întâmplă cu înghețata la soare?', x: 'La căldură, zăpada se topește și devine apă.' },
  { c: 'st', g: 0, q: 'Cu ce simțim mirosul unei portocale?', o: ['cu nasul', 'cu urechile', 'cu ochii'], h: 'Arată pe fața ta!', x: 'Mirosim cu nasul.' },
  { c: 'st', g: 0, q: 'Arată și numește trei părți ale corpului tău.', h: 'De exemplu: capul, umerii, genunchii…' },

  { c: 'st', g: 1, q: 'Care animal are pene?', o: ['vrabia', 'câinele', 'pisica'], h: 'Animalul acesta zboară.', x: 'Păsările, ca vrabia, au corpul acoperit cu pene.' },
  { c: 'st', g: 1, q: 'Care este prima lună de iarnă?', o: ['decembrie', 'ianuarie', 'noiembrie'], h: 'În această lună sărbătorim Crăciunul.', x: 'Lunile de iarnă sunt decembrie, ianuarie și februarie.' },
  { c: 'st', g: 1, q: 'Ce face ariciul în timpul iernii?', o: ['hibernează (doarme)', 'zboară în țările calde', 'construiește un om de zăpadă'], h: 'Se ascunde într-un culcuș cald…', x: 'Ariciul hibernează: doarme toată iarna.' },
  { c: 'st', g: 1, q: 'Câte zile are o săptămână?', o: ['7', '5', '10'], h: 'Luni, marți, miercuri…', x: 'Săptămâna are 7 zile.' },
  { c: 'st', g: 1, q: 'De ce are nevoie o plantă ca să crească?', o: ['de apă, lumină și aer', 'doar de întuneric', 'doar de zăpadă'], h: 'Gândește-te cum îngrijim florile din clasă.', x: 'Plantele au nevoie de apă, lumină, aer și hrană din sol.' },

  { c: 'st', g: 2, q: 'În ce stare se află apa când devine gheață?', o: ['solidă', 'lichidă', 'gazoasă'], h: 'Gheața o poți ține în mână ca pe o piatră.', x: 'Gheața este apă în stare solidă.' },
  { c: 'st', g: 2, q: 'Ce pasăre pleacă toamna în țările calde?', o: ['barza', 'vrabia', 'cioara'], h: 'Are picioare lungi și își face cuibul pe stâlpi.', x: 'Barza este o pasăre călătoare.' },
  { c: 'st', g: 2, q: 'Care parte a plantei absoarbe apa din pământ?', o: ['rădăcina', 'floarea', 'frunza'], h: 'Este ascunsă în sol.', x: 'Rădăcina fixează planta și absoarbe apa.' },
  { c: 'st', g: 2, q: 'Câte luni are un an?', o: ['12', '10', '52'], h: 'Ianuarie, februarie, martie…', x: 'Anul are 12 luni.' },
  { c: 'st', g: 2, q: 'Ce obiect este atras de magnet?', o: ['un cui de fier', 'o radieră', 'o bucată de lemn'], h: 'Magnetul atrage obiecte din metal.', x: 'Magnetul atrage obiectele din fier.' },

  { c: 'st', g: 3, q: 'La ce temperatură îngheață apa?', o: ['0 °C', '10 °C', '100 °C'], h: 'Este punctul de pornire al termometrului.', x: 'Apa îngheață la 0 °C (și fierbe la 100 °C).' },
  { c: 'st', g: 3, q: 'Ce organ pompează sângele în tot corpul?', o: ['inima', 'plămânii', 'stomacul'], h: 'Pune mâna pe piept și simte-l bătând.', x: 'Inima pompează sângele în tot corpul.' },
  { c: 'st', g: 3, q: 'Care dintre aceste animale este mamifer?', o: ['delfinul', 'rechinul', 'pinguinul'], h: 'Mamiferele își hrănesc puii cu lapte.', x: 'Delfinul este mamifer: respiră aer și își hrănește puii cu lapte.' },
  { c: 'st', g: 3, q: 'Ce organe ne ajută să respirăm?', o: ['plămânii', 'rinichii', 'ficatul'], h: 'Se umplu cu aer când inspiri.', x: 'Plămânii preiau oxigenul din aer.' },
  { c: 'st', g: 3, q: 'De ce iarna, afară, ne iese „abur” din gură?', o: ['vaporii din respirație se răcesc și formează picături mici', 'aerul îngheață în gură', 'respirăm fum'], h: 'Aerul pe care îl expiri este cald și umed.', x: 'Vaporii de apă se condensează în aerul rece și formează picături fine.' },

  { c: 'st', g: 4, q: 'Câte planete are Sistemul Solar?', o: ['8', '9', '7'], h: 'Mercur, Venus, Pământ, Marte…', x: 'Sistemul Solar are 8 planete.' },
  { c: 'st', g: 4, q: 'A câta planetă de la Soare este Pământul?', o: ['a treia', 'a doua', 'a cincea'], h: 'Mercur, Venus, apoi…', x: 'Mercur, Venus, Pământ: Pământul este a treia planetă.' },
  { c: 'st', g: 4, q: 'Ce produce rotația Pământului în jurul axei sale?', o: ['alternanța zi – noapte', 'anotimpurile', 'fazele Lunii'], h: 'Se întâmplă o dată la 24 de ore.', x: 'O rotație durează aproximativ 24 de ore: așa apar ziua și noaptea.' },
  { c: 'st', g: 4, q: 'Ce ne trebuie pentru un circuit electric simplu?', o: ['o baterie, fire și un bec', 'doar un bec', 'apă și sare'], h: 'Curentul are nevoie de o sursă și de un drum închis.', x: 'Sursa (bateria), conductorii (firele) și consumatorul (becul) formează circuitul.' },
  { c: 'st', g: 4, q: 'Ce gaz eliberează plantele în aer, în timpul fotosintezei?', o: ['oxigenul', 'dioxidul de carbon', 'azotul'], h: 'Este gazul pe care îl respirăm noi.', x: 'Plantele produc oxigen în prezența luminii.' },
  { c: 'st', g: 4, q: 'Care este cea mai mare planetă din Sistemul Solar?', o: ['Jupiter', 'Marte', 'Venus'], h: 'Este o planetă gazoasă uriașă.', x: 'Jupiter este cea mai mare planetă.' },

  // ───────────────────────── CULTURĂ GENERALĂ ─────────────────────────
  { c: 'cg', g: 0, q: 'Care sunt culorile drapelului României?', o: ['albastru, galben, roșu', 'alb, roșu, verde', 'negru, roșu, galben'], h: 'Le vezi și pe logo-ul CRED!', x: 'Drapelul României este albastru, galben și roșu.' },
  { c: 'cg', g: 0, q: 'Cine aduce cadouri în noaptea de Crăciun?', o: ['Moș Crăciun', 'Iepurașul', 'Zâna Măseluță'], h: 'Are barbă albă și sanie cu reni.', x: 'Moș Crăciun aduce darurile.' },
  { c: 'cg', g: 0, q: 'Ce punem, de obicei, în vârful bradului?', o: ['o stea', 'un ghiocel', 'o umbrelă'], h: 'Uită-te în imagine!', x: 'Steaua strălucește în vârful bradului.' },
  { c: 'cg', g: 0, q: 'În ce poveste apar iezii și lupul?', o: ['„Capra cu trei iezi”', '„Scufița Roșie”', '„Albă-ca-Zăpada”'], h: 'Mama lor este o capră.', x: '„Capra cu trei iezi” a fost scrisă de Ion Creangă.' },
  { c: 'cg', g: 0, q: 'Cântă sau recită primele versuri dintr-un colind cunoscut.', h: 'Poți cânta împreună cu un coleg: „O, ce veste minunată…”' },

  { c: 'cg', g: 1, q: 'Ce sărbătorim pe 1 Decembrie?', o: ['Ziua Națională a României', 'Crăciunul', 'Anul Nou'], h: 'Este ziua țării noastre.', x: 'Pe 1 Decembrie sărbătorim Ziua Națională a României.' },
  { c: 'cg', g: 1, q: 'Care este capitala României?', o: ['București', 'Cluj-Napoca', 'Iași'], h: 'Este cel mai mare oraș al țării.', x: 'Capitala României este Bucureștiul.' },
  { c: 'cg', g: 1, q: 'Cu ce umblă copiii în dimineața de Anul Nou ca să ureze?', o: ['cu Sorcova', 'cu ouă roșii', 'cu mărțișoare'], h: '„Sorcova, vesela…”', x: 'Pe 1 ianuarie, copiii umblă cu Sorcova.' },
  { c: 'cg', g: 1, q: 'Cine a scris povestea „Punguța cu doi bani”?', o: ['Ion Creangă', 'Mihai Eminescu', 'Petre Ispirescu'], h: 'A scris și „Capra cu trei iezi”.', x: '„Punguța cu doi bani” este scrisă de Ion Creangă.' },
  { c: 'cg', g: 1, q: 'Câte zile are luna decembrie?', o: ['31', '30', '28'], h: 'Numără pe pumni: ianuarie, februarie…', x: 'Decembrie are 31 de zile.' },

  { c: 'cg', g: 2, q: 'În ce oraș s-a hotărât Marea Unire de la 1 Decembrie 1918?', o: ['Alba Iulia', 'București', 'Brașov'], h: 'Orașul are o cetate în formă de stea.', x: 'Marea Unire a fost proclamată la Alba Iulia.' },
  { c: 'cg', g: 2, q: 'Cine a scris poezia „Somnoroase păsărele”?', o: ['Mihai Eminescu', 'George Coșbuc', 'Ion Creangă'], h: 'Este numit „poetul nepereche”.', x: '„Somnoroase păsărele” este o poezie de Mihai Eminescu.' },
  { c: 'cg', g: 2, q: 'Ce urare se face în ajunul Anului Nou, cu clopoței și pocnete de bici?', o: ['Plugușorul', 'Sorcova', 'Mărțișorul'], h: '„Aho, aho, copii și frați…”', x: 'Plugușorul se spune în ajunul Anului Nou.' },
  { c: 'cg', g: 2, q: 'Pe ce continent se află România?', o: ['Europa', 'Asia', 'Africa'], h: 'Este același continent cu Franța și Italia.', x: 'România se află în Europa.' },
  { c: 'cg', g: 2, q: 'Ce fluviu se varsă în Marea Neagră, formând o deltă?', o: ['Dunărea', 'Mureșul', 'Oltul'], h: 'Delta poartă numele lui.', x: 'Dunărea formează Delta Dunării.' },

  { c: 'cg', g: 3, q: 'Cine a scris „Amintiri din copilărie”?', o: ['Ion Creangă', 'Mihai Eminescu', 'Ion Luca Caragiale'], h: 'Copilăria lui s-a petrecut la Humulești.', x: 'Ion Creangă și-a povestit copilăria în „Amintiri din copilărie”.' },
  { c: 'cg', g: 3, q: 'Ce munți străbat România ca un arc?', o: ['Munții Carpați', 'Munții Alpi', 'Munții Himalaya'], h: 'Pe hartă arată ca o potcoavă.', x: 'Carpații formează un arc în mijlocul țării.' },
  { c: 'cg', g: 3, q: 'Care este cel mai înalt vârf din România?', o: ['Moldoveanu', 'Omu', 'Ceahlău'], h: 'Se află în Munții Făgăraș.', x: 'Vârful Moldoveanu are 2544 m.' },
  { c: 'cg', g: 3, q: 'Cine a scris poezia „Iarna pe uliță”?', o: ['George Coșbuc', 'Vasile Alecsandri', 'Tudor Arghezi'], h: 'Poetul s-a născut în satul Hordou, care astăzi îi poartă numele.', x: '„Iarna pe uliță” este o poezie de George Coșbuc.' },
  { c: 'cg', g: 3, q: 'Cum se numește ursul polar din cartea lui Cezar Petrescu?', o: ['Fram', 'Martin', 'Bruno'], h: 'A lucrat la circ.', x: '„Fram, ursul polar” de Cezar Petrescu.' },

  { c: 'cg', g: 4, q: 'Cine a realizat, în 1600, prima unire a Țării Românești, Moldovei și Transilvaniei?', o: ['Mihai Viteazul', 'Ștefan cel Mare', 'Vlad Țepeș'], h: 'Numele lui înseamnă „curajos”.', x: 'Mihai Viteazul a realizat prima unire, în 1600.' },
  { c: 'cg', g: 4, q: 'Ce domnitor a realizat Unirea Principatelor din 1859?', o: ['Alexandru Ioan Cuza', 'Carol I', 'Mihai Viteazul'], h: 'Ne amintim de el pe 24 ianuarie.', x: 'Alexandru Ioan Cuza a fost ales domn în Moldova și în Țara Românească.' },
  { c: 'cg', g: 4, q: 'Care era regele dacilor în războaiele cu romanii conduși de Traian?', o: ['Decebal', 'Burebista', 'Dromichete'], h: 'Chipul lui e sculptat pe o stâncă la Dunăre.', x: 'Decebal a fost ultimul rege al dacilor.' },
  { c: 'cg', g: 4, q: 'La ce mare se află litoralul României?', o: ['Marea Neagră', 'Marea Mediterană', 'Marea Baltică'], h: 'Constanța este port la această mare.', x: 'România are ieșire la Marea Neagră.' },
  { c: 'cg', g: 4, q: 'Ce poet a scris „Luceafărul”?', o: ['Mihai Eminescu', 'George Coșbuc', 'Lucian Blaga'], h: 'Ziua lui de naștere, 15 ianuarie, este Ziua Culturii Naționale.', x: '„Luceafărul” este capodopera lui Mihai Eminescu.' },
  { c: 'cg', g: 4, q: 'În ce județ se află cea mai mare parte a Deltei Dunării?', o: ['Tulcea', 'Constanța', 'Galați'], h: 'Orașul-poartă al Deltei are același nume.', x: 'Delta Dunării se află, în cea mai mare parte, în județul Tulcea.' },

  // ───────────────────────── CREATIVITATE ─────────────────────────
  { c: 'cr', g: 0, q: 'Mimează un fulg de nea care plutește încet până la pământ.', h: 'Mișcă-te încet, apoi oprește-te ca o statuie.' },
  { c: 'cr', g: 0, q: 'Arată fața unui om de zăpadă vesel, apoi surprins, apoi somnoros!', h: 'Colegii pot ghici ce emoție arăți.' },
  { c: 'cr', g: 0, q: 'Desenează în aer, cu degetul, un brad, apoi o stea.', h: 'Bradul seamănă cu un triunghi mare.' },
  { c: 'cr', g: 0, q: 'Imită sunetul clopoțeilor de la sanie și inventează un ritm.', h: 'Cling-cling, cling-cling-cling!' },
  { c: 'cr', g: 0, q: 'Prefă-te că împodobești bradul cu globuri și beteală.', h: 'Arată cât de sus ajungi cu ultimul glob!' },

  { c: 'cr', g: 1, q: 'Inventează un nume amuzant pentru spiridușul din imagine și spune de ce l-ai ales.', h: 'Gândește-te la cum arată sau ce îi place.' },
  { c: 'cr', g: 1, q: 'Creează un salut vesel de iarnă din două gesturi și învață-i pe colegi.', h: 'De exemplu: un pas în față și o fluturare de mână.' },
  { c: 'cr', g: 1, q: 'Imaginează-ți că ești un ren. Arată cum alergi prin zăpadă!', h: 'Ridică genunchii sus, zăpada e mare!' },
  { c: 'cr', g: 1, q: 'Desenează în aer un om de zăpadă: trei cercuri, o pălărie și un nas-morcov.', h: 'Începe cu cercul cel mai mare, jos.' },
  { c: 'cr', g: 1, q: 'Cântă un vers dintr-un colind cu vocea unui uriaș, apoi a unui șoricel.', h: 'Uriașul cântă rar și gros, șoricelul repede și subțire.' },

  { c: 'cr', g: 2, q: 'Inventează o ghicitoare despre iarnă. Colegii trebuie să o ghicească.', h: 'De exemplu: „Albă, rece și pufoasă, / Cade lin pe orice casă.” (zăpada)' },
  { c: 'cr', g: 2, q: 'Ce cadou i-ai face naturii de Crăciun? Spune și de ce.', h: 'Poate fi o faptă: să plantezi un copac, să hrănești păsările…' },
  { c: 'cr', g: 2, q: 'Creează un ritm din bătăi din palme și pocnete din degete. Colegii îl repetă.', h: 'Începe cu un ritm scurt: palme, palme, pocnet!' },
  { c: 'cr', g: 2, q: 'Ce s-ar întâmpla dacă ar ninge cu bomboane? Spune două idei amuzante.', h: 'Gândește-te la oameni, la animale, la mașini…' },
  { c: 'cr', g: 2, q: 'Mimează o activitate de iarnă (patinaj, săniuș, bătaie cu bulgări). Colegii ghicesc!', h: 'Fără cuvinte – doar mișcări!' },

  { c: 'cr', g: 3, q: 'Inventează două versuri care rimează despre brăduț.', h: 'Caută rime pentru „brăduț”: drăguț, micuț, pufuț…' },
  { c: 'cr', g: 3, q: 'Globul tău este magic! Ce dorință bună ar îndeplini pentru clasa ta?', h: 'Explică de ce ar fi bună pentru toți.' },
  { c: 'cr', g: 3, q: 'Creează o reclamă de 20 de secunde pentru „Sania super-rapidă a spiridușului”.', h: 'Spune ce o face specială și de ce merită s-o încerci.' },
  { c: 'cr', g: 3, q: 'Continuă povestea: „Într-o noapte, steaua din vârful bradului a coborât și…”', h: 'Gândește-te: unde merge steaua? Pe cine întâlnește?' },
  { c: 'cr', g: 3, q: 'Găsește trei întrebuințări neobișnuite pentru un fular.', h: 'Fii creativ: poate deveni altceva?' },

  { c: 'cr', g: 4, q: 'Compune o strofă de patru versuri despre iarnă, cu rimă.', h: 'Poți folosi rima împerecheată (aabb) sau încrucișată (abab).' },
  { c: 'cr', g: 4, q: 'Inventează o tradiție nouă de iarnă pentru clasa ta. Cum se numește și ce facem?', h: 'Gândește-te la ceva care ne aduce împreună.' },
  { c: 'cr', g: 4, q: 'Ești reporter la Polul Nord. Prezintă o știre de 30 de secunde despre atelierul spiridușilor.', h: 'Răspunde la întrebările: cine? ce? unde? când?' },
  { c: 'cr', g: 4, q: 'Propune o faptă bună pe care clasa ar putea să o facă luna aceasta. Cum o organizăm?', h: 'Spune pașii: ce facem, cine ajută, de ce avem nevoie.' },
  { c: 'cr', g: 4, q: 'Descrie bradul din imagine folosind cel puțin trei comparații („ca un…”, „precum…”).', h: 'De exemplu: „Globurile strălucesc ca niște mici sori.”' }
];
