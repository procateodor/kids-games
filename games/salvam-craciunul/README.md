# Salvăm Crăciunul – Misterul Stelei Furate · V2.4

Aventură educațională în cinci probe pentru **clasa pregătitoare – clasa a IV-a**, realizată pentru **CRED ÎN EDUCAȚIE**.

**Fișierul de folosit în clasă:** [`Salvam_Craciunul_Misterul_Stelei_Furate_V2_4.html`](Salvam_Craciunul_Misterul_Stelei_Furate_V2_4.html). Este un singur fișier HTML, fără internet, fără biblioteci externe. Se deschide cu dublu clic în Chrome sau Edge (Windows) și funcționează pe Smartboard, tabletă, laptop, cu mouse-ul sau cu degetul.

![Coperta](screenshots/intro.webp)

## Povestea și parcursul

Steaua de Aur a dispărut din vârful Bradului Fermecat. Spiridușul Păstrător cere ajutorul copiilor. Fiecare probă rezolvată aduce înapoi o bucată din Stea. La final, scrisoarea lui Morozel (spiridușul de gheață care se simțea singur) dezvăluie adevărul, iar finalul cinematic arată steaua reîntregită, luminile bradului și sania Moșului pe cer.

1. **Copertă și poveste**, apoi **alegerea clasei** (5 clase), a numărului de echipe (1–4, cu nume) și a opțiunilor (cronometru, animații reduse).
2. **Harta probelor**: cinci stații care se deschid pe rând, steaua care se completează, stelele câștigate de fiecare echipă.
3. **Cinci probe delimitate**, fiecare cu narațiune, instrucțiune, indicator de progres, feedback imediat, ajutor progresiv și recompensă (bucata de stea + 1–3 stele + indiciul descoperit).
4. **Final cinematic** și **diplomă** pentru tipărire.

![Harta probelor](screenshots/harta-probelor.webp)

## Cele cinci probe, diferențiate pe clase

| Proba | Pregătitoare | Clasa I | Clasa a II-a | Clasa a III-a | Clasa a IV-a |
|---|---|---|---|---|---|
| 1. Puzzle (imagine diferită pe clasă) | 2 × 2 cu contur ajutător | 2 × 2 cu contur ajutător | 3 × 3 | 4 × 4 | 5 × 5 |
| 2. Potrivire exercițiu → rezultat (generate la fiecare joc) | 3 desene de numărat (până la 10) | 4 calcule până la 20, zeci întregi | 5 calcule până la 100, × și : cu 2, 3, 4, 5, 10 | 6 calcule: tabla înmulțirii, până la 1000, a × b + c | 6 calcule în mai mulți pași, paranteze, numere de 4 cifre |
| 3. Harta satului (indicii progresive) | locul din imagine, culoarea acoperișului | numere pe case, stânga – dreapta | punctele cardinale | coordonate (A1–E4), calcule pentru rând | trasee, coordonate, raționament logic cu 3 condiții |
| 4. Ordinea corectă (baloanele) | cadouri de la mic la mare, 1–4 steluțe | numere până la 20 crescător/descrescător, grupe de obiecte | numere până la 1000, doar numerele pare (cu baloane-capcană) | rezultate ale operațiilor, ordine alfabetică, numere de 4 cifre | numere mari cu aceleași cifre, ordinea operațiilor, fracții, ordine alfabetică |
| 5. Scrisoarea finală | 3 fragmente cu imagini (și citire cu voce tare, dacă există voce românească) | 4 fragmente | 5 fragmente | 6 fragmente, verificare la final | 7 fragmente cu cuvinte de legătură, verificare la final |

Conținutul nu depășește nivelul clasei alese: generatoarele pentru o clasă nu folosesc niciodată operații sau numere ale clasei următoare.

| | |
|---|---|
| ![Puzzle](screenshots/proba1-puzzle.webp) | ![Potrivire](screenshots/proba2-potrivire.webp) |
| ![Harta satului](screenshots/proba3-harta.webp) | ![Baloanele](screenshots/proba4-baloane.webp) |
| ![Scrisoarea](screenshots/proba5-scrisoare.webp) | ![Finalul](screenshots/final.webp) |

## Interacțiuni (Smartboard, tabletă, mouse)

- **Tragere și plasare** cu mouse-ul, cu degetul sau cu creionul (Pointer Events), cu piesa care urmărește degetul și locul-țintă evidențiat; pagina se derulează singură dacă piesa este ținută la marginea ecranului.
- **Atingere în doi pași** pentru Smartboard: atingeți piesa (se evidențiază), apoi locul.
- **Tastatură**: Tab până la piesă, Enter; Tab până la loc, Enter.
- Greșelile nu blochează jocul: piesa se întoarce, apare explicația, iar butonul **Ajutor** oferă indicii progresive. Stelele răsplătesc lucrul atent (3 stele fără greșeli), dar orice probă dusă la capăt este răsplătită.

![Pe telefon](screenshots/telefon.webp)

## Probleme găsite în V2.3 și ce s-a schimbat

| V2.3 | V2.4 |
|---|---|
| Puzzle-ul folosea HTML5 drag-and-drop, care nu funcționează cu degetul pe tabletă sau Smartboard | Tragere cu Pointer Events (mouse, deget, creion) + atingere în doi pași + tastatură |
| Aceeași imagine și aceeași grilă pentru toate clasele | Imagine diferită pe clasă (2 × 2 … 5 × 5), cu buton „Vezi imaginea întreagă” |
| Puzzle-ul anunța greșeala abia la final; butoanele „Reia” se adunau | Feedback imediat la fiecare piesă, fără butoane duplicate |
| Potrivirea avea exerciții fixe, cu rezultate care se puteau confunda (două exerciții cu același rezultat) | Exerciții generate la fiecare joc, cu rezultate diferite, verificate automat |
| Feedback-ul roșu rămânea pe ecran | Mesajele de greșeală dispar singure, cele de reușită rămân |
| Pe hartă, răspunsul era mereu bradul | Traseu cu 3–5 indicii diferite la fiecare joc, obiecte descoperite, ajutor în trei trepte |
| Baloane cu cerințe simple, identice pe clase | Reguli diferite pe clase, baloane-capcană, explicație la fiecare alegere, cronometru opțional |
| Scrisoarea avea 13 cuvinte de așezat chiar și la pregătitoare și nu permitea corectarea | Fragmente de propoziție pe măsura clasei, mutare și corectare oricând |
| Selectorul de echipe nu avea efect; progresul nu se salva | Echipe reale (probele se joacă pe rând, stelele se adună pe echipă); salvare automată și „Continuăm jocul salvat” |
| Simbol în loc de siglă, eticheta „V2.2”, fără sunet | Sigla CRED ÎN EDUCAȚIE nedeformată, eticheta V2.4, sunete sintetizate (cu buton de oprire), motto în subsol |

## Verificări efectuate

- Generatoarele de conținut: 3 000 de jocuri × 5 clase verificate automat (rezultate corecte, distincte, fără numere negative, fără conținut peste nivel; fiecare indiciu de pe hartă indică un singur loc; ordinea baloanelor strict corectă).
- Joc complet, automat, pentru **toate cele 5 clase**: toate cele 5 probe rezolvate cu mouse-ul (tragere) și prin atingere, cu greșeli intenționate (respinse, cu mesaj), ajutor, reîncărcarea paginii la jumătatea jocului (progresul rămâne), final, „Joc nou” (progresul se șterge), fără nicio eroare JavaScript.
- Tablă tactilă/tabletă (iPad emulat): puzzle 4 × 4 și scrisoarea completate doar prin tragere cu degetul, inclusiv derularea automată la marginea ecranului.
- Aspect verificat pe telefon (fără derulare orizontală), tabletă, laptop și 1920 × 1080 (Smartboard).
- Fișierul se deschide direct din disc (`file://`), fără nicio resursă externă.

## Structura sursei

```
src/index.html   – ecranele și ferestrele
src/styles.css   – stilurile (fonturile sunt încorporate la construire)
src/content.js   – generatoarele de conținut pe clase (puzzle, potrivire, hartă, ordine, scrisoare)
src/art.js       – ilustrațiile SVG: harta satului, personajele, steaua, baloanele, bradul, sania
src/app.js       – logica: ecrane, tragere/atingere, cele cinci probe, recompense, salvare, sunet
src/assets/      – sigla, iconița, ilustrația principală (din V2.3), fonturile
build.mjs        – produce fișierul unic: node build.mjs
```

Fonturi: Baloo 2 și Nunito (SIL Open Font License 1.1, licențele sunt în `src/assets/fonts/`). Ilustrația principală provine din versiunea V2.3 a aplicației.

---

„Învăț cu sens. Gândesc cu încredere. Cresc prin descoperire.”
