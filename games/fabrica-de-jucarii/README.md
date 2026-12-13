# Fabrica de jucării a Moșului 2.0 – CRED ÎN EDUCAȚIE

Aventură educativă de iarnă pentru **clasa pregătitoare – clasa a IV-a**: copilul intră în fabrica lui Moș Crăciun,
rezolvă provocările celor cinci spiriduși și, atelier cu atelier, pornește întreaga fabrică.

**Fișierul de distribuit:** [`Fabrica_de_jucarii_CRED_in_Educatie.html`](Fabrica_de_jucarii_CRED_in_Educatie.html) –
un singur fișier, funcționează **offline**, fără instalare (Chrome, Edge, Firefox, Safari; calculator, tabletă, telefon).

## Ce conține

- **Scena fabricii**, desenată integral în cod: ferestre cu ninsoare, ghirlande, mașinăria de daruri, firma luminoasă,
  banda transportoare, mașina de pictat, bradul și rafturile care se umplu cu jucăriile câștigate.
- **Cinci ateliere și cinci spiriduși** cu expresii și reacții: Matematicianul (numere), Povestitorul (cuvinte),
  Inventatorul (istețime), Artistul (creativ), Spiridușul Naturii (descoperiri). Fiecare atelier terminat pornește o
  parte a fabricii; la final se aprind toate luminile, merge banda, apar darurile și Moș Crăciun transmite un mesaj.
- **Trei niveluri** (pregătitoare, I–II, III–IV) cu **214 sarcini** (12–16 pe atelier și nivel), alese aleatoriu, fără
  repetare în același joc.
- **11 tipuri de interacțiune**: alegere, găsește intrusul, răspuns scris, ordonare (trage sau săgeți), asociere
  imagine–cuvânt și umbră–jucărie, sortare în cutii, completarea literelor, construirea unui model, puzzle cu imagini,
  construcție liberă (bradul, omul de zăpadă, cadoul, robotul) și provocări creative cu răspuns deschis.
- **Adaptare**: răspuns corect din prima → sarcină mai grea (cu puncte în plus); greșeală → indiciu; a doua greșeală →
  variantă simplificată; a treia → răspunsul explicat. Nu se pierd niciodată puncte.
- **Recompense**: puncte, jucării pentru rafturi, steluțe pe ateliere, 12 insigne, colecția de 24 de jucării și
  „Vitrina mea” (se păstrează între jocuri).
- **Sunet** generat în browser (efecte și „Jingle Bells” – domeniu public), buton permanent de sunet și de muzică,
  citire cu voce tare (dacă dispozitivul are voce românească), opțiune „Mai puține animații”.
- **Trage și plasează** cu mouse-ul, degetul sau creionul; alternativ: atinge piesa, apoi locul ei (și din tastatură).
- **Progresul se salvează automat** (localStorage) și se reia după reîncărcarea paginii.

## Pentru cine modifică jocul

```
src/
  index.html   structura paginii         styles.css  aspectul
  art.js       ilustrațiile (SVG)        tasks.js    banca de sarcini (aici se adaugă / corectează)
  app.js       logica jocului            assets/     sigla, fonturile (Baloo 2, Nunito – SIL OFL 1.1)
build.mjs      creează fișierul unic Fabrica_de_jucarii_CRED_in_Educatie.html
```

Formatul fiecărei sarcini este descris la începutul fișierului `src/tasks.js`. După modificări:

```bash
node games/fabrica-de-jucarii/build.mjs
```

## Capturi de ecran

| | |
|---|---|
| ![Povestea de început](screenshots/1-poveste.webp) | ![Fabrica la început](screenshots/2-fabrica.webp) |
| ![Puzzle](screenshots/3-puzzle.webp) | ![Sortare](screenshots/4-sortare.webp) |
| ![Construcție](screenshots/5-constructie.webp) | ![Fabrica pornită](screenshots/6-fabrica-pornita.webp) |
