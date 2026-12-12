# Brăduțul cu surprize – CRED în Educație

Joc educativ de iarnă pentru **clasele pregătitoare – a IV-a**, gândit pentru tabla interactivă, laptop sau tabletă.
Funcționează complet **offline**, dintr-un singur fișier HTML.

**Fișierul de distribuit:** [`Bradutul_cu_Surprize_CRED_in_Educatie.html`](Bradutul_cu_Surprize_CRED_in_Educatie.html)
(se deschide direct în Chrome, Edge, Firefox sau Safari; nu are nevoie de internet).

## Ce conține

- **20 de globuri** pe brad, fiecare cu o provocare din 6 categorii: Logică, Limba română, Matematică, Științe,
  Cultură generală, Creativitate.
- **240 de provocări** adaptate pe clase (pregătitoare, I, II, III, IV sau „Amestecat”), cu variante de răspuns
  verificate automat, indicii și explicații; sarcinile deschise sunt validate de profesor.
- **Seturi de logică** de dificultate medie, câte 20 pentru fiecare clasă (șiruri, intrusul, deducții, ghicitori, probleme
  de gândire); butonul „🧩 Doar logică” face un joc numai cu ele.
- Jocul **nu folosește niciodată întrebări de la o clasă mai mare** decât cea aleasă; dacă o categorie nu are destule
  provocări, completează cu altele de la aceeași clasă sau, la nevoie, de la clasele mai mici.
- **Toată clasa sau 2–4 echipe** cu nume editabile; pergamentul arată cine urmează și clasamentul.
- **Puncte**: 10 din prima încercare, 5 din a doua; un **glob magic** ascuns dublează punctele.
- **Cronometru** opțional (30 / 60 / 90 s), **citire cu voce tare** (dacă sistemul are o voce românească),
  efecte sonore și muzică („O, brad frumos”) generate în browser, ecran complet, ninsoare animată.
- **Diplomă tipăribilă** (A4, orizontal) la final, cu logo-ul CRED în Educație.
- Jocul **se salvează automat** în browser: dacă pagina se reîncarcă, poți continua de unde ai rămas.
- Accesibil: navigare cu tastatura (`1`–`3` pentru variante, `F` ecran complet, `M` muzică, `S` sunet, `Esc`),
  respectă setarea „mișcare redusă” a sistemului.

## Pentru cine modifică jocul

```
src/
  index.html     structura paginii
  styles.css     aspectul
  app.js         logica jocului
  questions.js   banca de provocări (aici se adaugă / se corectează întrebările)
  assets/        ilustrația, logo-ul, fonturile (Baloo 2 și Nunito, licență SIL OFL 1.1)
build.mjs        creează fișierul unic Bradutul_cu_Surprize_CRED_in_Educatie.html
```

În `questions.js`, fiecare provocare are: `c` (categoria: `log`, `ro`, `mate`, `st`, `cg`, `cr`), `g` (clasa: 0 = pregătitoare … 4 = a IV-a), `q` (cerința),
`o` (variantele – **prima este cea corectă**, jocul le amestecă), `h` (indiciul) și `x` (explicația).
Fără `o`, provocarea devine o sarcină deschisă, validată de profesor.

Pentru a lucra pe sursă, servește folderul `src/` (de exemplu `python3 -m http.server -d src`), apoi
reconstruiește fișierul unic:

```bash
node games/bradutul-cu-surprize/build.mjs
```

## Capturi de ecran

| | |
|---|---|
| ![Ecranul de start](screenshots/1-ecran-start.webp) | ![Bradul](screenshots/2-bradul.webp) |
| ![Întrebare](screenshots/3-intrebare.webp) | ![Răspuns corect](screenshots/4-raspuns-corect.webp) |
| ![Joc în desfășurare](screenshots/5-joc-in-desfasurare.webp) | ![Final](screenshots/6-final.webp) |
| ![Diplomă](screenshots/7-diploma.webp) | |
