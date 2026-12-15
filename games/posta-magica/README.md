# Poșta Magică – CRED ÎN EDUCAȚIE · V2.0

Aplicație educațională pentru **clasa pregătitoare – clasa a IV-a**, construită pornind de la „Poșta Magică – CRED ÎN
EDUCAȚIE V1.0”. Banca de sarcini V1.0 este păstrată **integral și nemodificată** (5 niveluri × 5 scrisori).

**Fișierul de distribuit:** [`Poșta_Magică_CRED_ÎN_EDUCAȚIE_V2_0.html`](Poșta_Magică_CRED_ÎN_EDUCAȚIE_V2_0.html) –
un singur fișier (454 KB), funcționează **fără internet**, deschis direct în browser.

## Raport de livrare

### 1. Modificările vizuale
- Oficiul poștal din Ținutul Iernii, ilustrat integral în cod (SVG, fără emoji): ferestre cu orășelul nins și ninsoare
  animată, lampioane, firmă arcuită „POȘTA MAGICĂ”, raft cu căsuțe pentru scrisori, cutie poștală, brad împodobit,
  tejghea din lemn masiv cu clopoțel, ștampile și cadouri; lumină ambientală caldă.
- Spiriduș poștaș original: ochi mari cu reflexe, clipește, șase expresii (liniștit, curios, gânditor, încurajator,
  bucuros, sărbătorește) care răspund acțiunilor copilului.
- Plicuri tridimensionale cu textură, umbre, sigiliu de ceară, timbru decorativ; sigiliul se rupe la livrare.
- Deschiderea plicului: plicul se deplasează spre centru, clapa se deschide, scrisoarea iese, apoi devine interactivă
  (≈1,2 s). La reușită: ștampila „LIVRAT CU BUCURIE!”, confetti, reacția spiridușului, timbrul primit.
- Imagini desenate pentru cuvintele și momentele din sarcinile claselor pregătitoare și I (sanie, brad, sac, bec, ren…).
- Identitatea CRED ÎN EDUCAȚIE: sigla originală, bleumarin, auriu, roșu, crem, motto-ul.

### 2. Funcționalitățile noi
- Manipulare directă: trage și așază (mouse, deget, creion, tablă interactivă) **și** alternativa prin atingere
  (cartonaș → loc) și prin tastatură, pentru clasificare și ordonare; răspunsurile se pot modifica înainte de verificare.
- Variantele de răspuns sunt amestecate (în V1.0 răspunsul corect era mereu A); ordonarea nu pornește din ordinea corectă.
- Autocontrol: după verificare, fiecare cartonaș arată „potrivit” sau „mai gândește-te” (text + pictogramă, nu doar culoare).
- Indicii graduale: indiciul din bancă → indiciu țintit, calculat din alegerile copilului → rezolvarea explicată,
  disponibilă **doar după două verificări** și doar la cerere.
- Feedback formativ specific („Ai așezat potrivit 4 din 6…”, „Ai ales «…». Această variantă nu răspunde la cerință.”).
- Redactare: contor de caractere, salvare automată, lista „Verific singur(ă)”; la clasa pregătitoare, urarea se poate dicta.
- Reflecție după fiecare scrisoare: cum mi s-a părut, cum am lucrat (singur, cu un coleg, cu sprijinul adultului).
- Gamificare fără clasamente: 25 de timbre colecționabile, 10 insigne pentru perseverență, autocorectare, colaborare,
  reflecție; albumul meu; progres vizual pe tejghea.
- Raportul poștei: elev, nivel, scrisori livrate, rezultat pe fiecare sarcină (corect din prima / după revenire / cu
  sprijin / răspuns deschis), încercări, indicii, răspunsurile și reflecțiile elevului, criteriile de evaluare pentru
  răspunsurile deschise (fără calificative automate), observații generate și observațiile cadrului didactic.
  Tipărire și PDF (prin „Salvează ca PDF”), descărcare ca fișier HTML; nivelul curent sau toate nivelurile.
- Citire cu voce tare (dacă dispozitivul are voce românească), buton permanent „Ecran complet”, sunet pornit/oprit,
  animații reduse; preluarea automată a progresului salvat de V1.0 pe același dispozitiv.

### 3. Optimizările tehnice
- Module separate: banca de sarcini (`bank.js`), ilustrațiile (`art.js`), motorul (`app.js`: Bank, Store, Sound, Ui, Main,
  Dnd, Tasks, Letter, Rewards, Report), stilurile; un singur fișier la livrare (`build.mjs`).
- Verificarea datelor din bancă (o sarcină incompletă nu se deschide, dar aplicația continuă).
- Delegarea evenimentelor (raft, cartonașe), fără reconstruirea paginii la fiecare acțiune.
- Animații doar cu `transform` și `opacity`; ninsoare limitată la ferestre; respectă preferința „mișcare redusă”.
- Sigla optimizată (385 KB → 68 KB) fără modificarea ei; fonturi și sunete locale (sunetele sunt sintetizate).
- Salvare locală cu întârziere scurtă și la închiderea paginii; textele redactate nu se pierd la reîncărcare.
- Confirmare la regenerare și la resetare (cu opțiunea de a descărca întâi raportul).

### 4. Testele efectuate (automat, Chromium, fișierul deschis direct de pe disc)
- Toate cele 25 de scrisori, la toate cele 5 niveluri, rezolvate prin interfață: tragere cu mouse-ul și atingere;
  verificări incomplete, răspunsuri greșite, indicii, rezolvarea explicată, redactare prea scurtă și fără autoverificare.
- Banca din V2.0 este identică cu V1.0; toate răspunsurile din bancă sunt acceptate de mecanismele de verificare.
- Salvarea și reluarea după reîncărcare (cartonașe așezate, text redactat, bife), regenerarea, schimbarea nivelului,
  resetarea nivelului / renunțarea, ecranul complet, sunetul, animațiile reduse, albumul, instrucțiunile, raportul
  (vizualizare, descărcare, tipărire/PDF), migrarea din V1.0, navigarea cu tastatura.
- Tragere cu degetul (evenimente touch) pe tabletă; afișare pe telefon (portret și peisaj), tabletă, laptop, tablă
  interactivă 1920 × 1080: fără derulare orizontală, butoane de cel puțin 40 px. Nicio eroare JavaScript.

### 5. Limitări rămase
- Ilustrațiile sunt vectoriale, desenate în cod, cu lumini și umbre; nu sunt randări 3D reale. Pentru un nivel
  cinematografic propriu-zis ar fi nevoie de ilustrații realizate de un artist (pot fi integrate ușor).
- PDF-ul se obține prin fereastra de tipărire a browserului („Salvează ca PDF”), fără servicii externe.
- Citirea cu voce tare depinde de vocile instalate pe dispozitiv.
- Progresul se salvează doar în browserul de pe acel dispozitiv (fără conturi și fără server).
- Testele au fost automate; recomandăm și o probă la clasă, pe tabla interactivă a școlii.

## Pentru cine modifică aplicația

```
src/ index.html · styles.css · bank.js (banca V1.0) · art.js (ilustrații) · app.js (motorul) · assets/
build.mjs → Poșta_Magică_CRED_ÎN_EDUCAȚIE_V2_0.html
```

```bash
node games/posta-magica/build.mjs
```

## Capturi de ecran

| | |
|---|---|
| ![Oficiul poștal](screenshots/1-oficiul-postal.webp) | ![Clasificare](screenshots/2-clasificare.webp) |
| ![Scrisoare livrată](screenshots/3-livrat.webp) | ![Nivel finalizat](screenshots/4-nivel-finalizat.webp) |
| ![Raportul poștei](screenshots/5-raport.webp) | ![Telefon](screenshots/6-telefon.webp) |
