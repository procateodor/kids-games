# Pilot protocol (prototype)

The plan for "Between Phase 12 and the platform" (doc 13):

- 2–3 schools;
- 2 weeks;
- the `VITE_PLATFORM=off` build;
- the evidence listed in doc 01 §8, collected below.

The observation sheet (§4) and the information text (§5) are in Romanian because they are used in Romanian schools.

**The information and consent text in §5 is a draft, not legal advice.** Before any session:

- the school must approve it;
- a data-protection specialist must review it.

Whether any record made during the pilot is personal data, and what follows if it is, is a question for that specialist (doc 01 §9 item 6, doc 11 §B.4). It is not answered here.

## 1. What the pilot must answer (doc 01 §8)

| # | Question | Evidence | How it is collected |
|---|---|---|---|
| P1 | Does a teacher get from opening the app to a playing child in 30 seconds? | timed runs on a real board with three teachers; target ≤ 22 s on a cached visit | §3.1 |
| P2 | Do children aged 4–5 understand the first levels without adult explanation? | 5–8 children per age band; count of adult interventions per level | §3.2, sheet §4 |
| P3 | Does touch work on real boards? | at least two board brands, one with an embedded Android browser; user-agent and failures | §3.3 |
| P4 | Do children aged 7–9 reason on the „Cântărește” levels, or try blocks until one fits? | 5–8 children on balance levels 8–15; weighings per level; does the child compute before placing? | §3.2, sheet §4 |
| P5 | Is content authoring cheap? | a non-developer adds a level by copying a JSON file and passes the validator | §3.4 |
| P6 | Does the voice sound acceptable to teachers? | blind preference between the generated voice and a short human sample | **blocked**: no voice files exist yet (D-030). Run it only once the voice is generated. |

The Phase 12 acceptance criteria are two of these, and both are **observed, not assumed**:

- **P1:** a teacher who has never seen the product launches a level on a board in under 30 s without help.
- **P2:** a five-year-old completes `nav-01` and `bal-01` without an adult explaining the controls.

Until the pilot runs, both are untested (`docs/known-issues.md`).

## 2. Before the pilot

1. The school approves the information text (§5). A data-protection specialist has reviewed it.
2. Choose dates. Avoid holidays and evaluation weeks in that year's official school calendar.
3. On each board, record the following on the device sheet (§3.3):
   - the board's brand and model;
   - whether it is driven by a laptop or has an embedded browser;
   - the browser and its version.
4. Open the app once with internet access, and wait for „Disponibil offline ✓”.
5. Leave the teacher guide (`docs/ghid-profesor.md`) with the teacher **after** the P1 timing, not before.
6. Bring a stopwatch (or a phone stopwatch) and paper copies of the observation sheet.

## 3. Sessions

### 3.1 Teacher launch (P1)

Three teachers who have not seen the product.

1. Give the instruction: „Porniți primul nivel din «Drumul lui Țup» pentru clasă.”
2. Start the stopwatch when the browser opens the app's address.
3. Stop it when the level is playing.
4. Do not help.
5. Record:
   - the time;
   - every hesitation, in the teacher's own words if they think aloud;
   - whether help was needed.

Run it twice per teacher:

- once on a first visit;
- once after the app is cached (the second time the same day).

### 3.2 Children (P2, P4)

The groups are:

- **3–6 years:** 5–8 children, `nav-01` to `nav-08` and `bal-01` to `bal-07`;
- **7–10 years:** 5–8 children, `nav-09` to `nav-15` and `bal-08` to `bal-15`.

Rules for every session:

- One child at a time at the board, or pairs on a tablet.
- The adult says only: „Ascultă și încearcă.”
- The adult does not explain the controls. If the child is stuck for about 30 seconds, the adult may say „Ce crezi că face butonul acesta?”.
- **Every** adult intervention is counted on the sheet.
- No names on any sheet. Use the session code and a letter per child (A, B, C…).

The app's own report (`/progres`, CSV export) gives per level:

- completions;
- attempts;
- retries;
- hints.

Export it at the end of each day. It holds no child identifiers. On a board it describes the class, not a child.

### 3.3 Devices (P3)

For each board or tablet, record:

- **Device:** brand and model, and whether it is laptop-driven or has an embedded browser.
- **Browser:**
  - the user-agent string, copied from the diagnostics block (`?diag=1` on the app's address opens Settings with it);
  - whether the old-browser page appeared.
- **Touch:**
  - do taps register;
  - do drags work, with small fingers and with a sleeve or palm on the panel;
  - can children reach the controls at the bottom of the stage.
- **Sound:**
  - is it audible through the panel;
  - did it start after the first tap.
- **Fullscreen and screen sleep:** does fullscreen work, and does the screen stay on while a level is open.
- **Performance:** the frame rate, from the diagnostics block or `?fps=1` on a build with developer tools.

### 3.4 Content authoring (P5)

A non-developer (for example a teacher on the team):

1. copies `content/levels/drumul-lui-tup/nav-15.json` to `nav-16.json`;
2. changes the id, the order, the title and the grid;
3. runs `npm run validate:content`.

Record:

- the time taken;
- every validator message they did not understand.

Delete the file afterwards. The same check was done by the implementer in Phase 11 (`docs/test-report.md`).

## 4. Fișa de observație (una pe copil și sesiune)

| Câmp | Valoare |
|---|---|
| Cod sesiune / copil | ____ / A, B, C… (fără nume) |
| Grupa de vârstă | 3–6 ani / 7–10 ani |
| Dispozitiv | tablă (marca) / tabletă |
| Data | |

| Nivel | Rezolvat? (da / nu) | Timp (min:s) | Intervenții ale adultului (număr și ce s-a spus) | Cântăriri (doar nivelurile 8–15 ale balanței) | A calculat înainte să pună cuburile? (da / nu / neclar) | Note |
|---|---|---|---|---|---|---|
| | | | | | | |
| | | | | | | |
| | | | | | | |

La final, pentru fiecare copil:

- Ce a înțeles singur?
- Unde s-a blocat?
- Ce a spus copilul despre joc, cu cuvintele lui?

## 5. Informare pentru părinți: **PROIECT**

> **Proiect. Textul trebuie aprobat de școală și verificat de un specialist în protecția datelor înainte de folosire. Nu este o opinie juridică.**
>
> Stimați părinți,
>
> În perioada ____ clasa copilului dumneavoastră participă la încercarea unui prototip de jocuri educative, „Poiana”, pe tabla interactivă a clasei, sub îndrumarea cadrului didactic.
>
> - Jocurile nu cer conturi și nu afișează reclame. Aplicația nu păstrează numele, vârsta, fotografia sau alt identificator al copilului. Ea reține pe dispozitivul clasei doar ce niveluri s-au jucat și de câte ori.
> - Un membru al echipei Poiana observă cum se joacă copiii și notează pe hârtie, fără nume, dacă au înțeles jocul și unde s-au blocat.
> - Nu se fac fotografii, înregistrări audio sau video ale copiilor. *(Dacă școala dorește altfel, este nevoie de un acord separat.)*
> - Participarea este voluntară. Un copil care nu participă desfășoară o activitate obișnuită a clasei.
>
> Pentru întrebări: ____ (persoana de contact desemnată de școală).
>
> Am luat la cunoștință. Sunt de acord / nu sunt de acord ca fiul / fiica mea să participe.
>
> Nume părinte: ____ Semnătura: ____ Data: ____

Note for the specialist (in English, not for the parents):

- Is a signed form needed at all, and what legal basis applies? This is open.
- A signed form contains a parent's and a child's name. How long it is kept, and by whom, must be decided before it is printed.

## 6. After the pilot

- Collect the following in one folder per school:
  - the timing records;
  - the observation sheets;
  - the device sheets;
  - the CSV exports.
- Write a short findings note against P1–P5.
- The decision is "continue, change mechanic, or stop" (doc 13), and it belongs to the product owner.
- Record the outcome of each open question of doc 01 §9 that the pilot touched (items 1, 2, 5, 10 and 16) in `DECISIONS.md`.
