
### nav-01 — „Primul salt”

```
S.G
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Copilul descoperă că o apăsare pe săgeată înseamnă un salt și asociază cuvântul „dreapta” cu direcția. |
| New concept | O săgeată = un salt spre dreapta. |
| Builds on | — |
| Competencies | `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 3 × 1, theme `meadow-morning`; start (0,0); goal morcov at (2,0); 0 blocked cell(s) |
| Control | `direct`; palette: → |
| Expected solution | → → — 2 command(s), 2 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Apasă săgeata spre dreapta până ajunge Țup la morcov.” (`nav-01.intro`) |
| Hints | 1. „Apasă săgeata portocalie. Țup sare spre dreapta.” — trigger `{"idleMs":9000}`, points at `command:right`<br>2. „Încă un salt spre dreapta și Țup ajunge la morcov.” — trigger `{"movesWithoutSuccess":6}`, points at `command:right` |
| English: title, instruction, hints | “The first hop” · “Press the right arrow until Țup reaches the carrot.” · 1. “Press the orange arrow. Țup hops to the right.” 2. “One more hop to the right and Țup reaches the carrot.” |
| English: teacher notes | Objective: The child discovers that one press on an arrow means one hop, and links the word “right” with the direction. New concept: One arrow = one hop to the right. Builds on: — |
| Demo | `{"kind":"ghost-tap","target":"command:right","repeat":2}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `carrot/sun` |

### nav-02 — „Spre stânga”

```
G.S
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Asocierea cuvântului „stânga” cu direcția, în oglindă față de nivelul 1. |
| New concept | Direcția stânga. |
| Builds on | Nivelul 1 (o apăsare = un salt). |
| Competencies | `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 3 × 1, theme `meadow-morning`; start (2,0); goal morcov at (0,0); 0 blocked cell(s) |
| Control | `direct`; palette: ← |
| Expected solution | ← ← — 2 command(s), 2 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Morcovul e în partea cealaltă. Apasă săgeata spre stânga.” (`nav-02.intro`) |
| Hints | 1. „Apasă săgeata roz. Țup sare spre stânga.” — trigger `{"idleMs":9000}`, points at `command:left`<br>2. „Morcovul e în stânga. Apasă de două ori săgeata roz.” — trigger `{"movesWithoutSuccess":6}`, points at `command:left` |
| English: title, instruction, hints | “To the left” · “The carrot is on the other side. Press the arrow pointing left.” · 1. “Press the pink arrow. Țup hops to the left.” 2. “The carrot is on the left. Press the pink arrow twice.” |
| English: teacher notes | Objective: Linking the word “left” with the direction, as a mirror image of level 1. New concept: The direction left. Builds on: Level 1 (one press = one hop). |
| Demo | `{"kind":"ghost-tap","target":"command:left","repeat":1}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `burrow/sun` |

### nav-03 — „Stânga sau dreapta?”

```
.S..G
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Discriminarea stânga/dreapta: copilul alege singur direcția corectă dintre două. |
| New concept | Alegerea între două direcții. |
| Builds on | Nivelurile 1–2 (fiecare direcție, separat). |
| Competencies | `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 5 × 1, theme `meadow-morning`; start (1,0); goal morcov at (4,0); 0 blocked cell(s) |
| Control | `direct`; palette: ← → |
| Expected solution | → → → — 3 command(s), 3 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Stânga sau dreapta? Tu alegi drumul!” (`nav-03.intro`) |
| Hints | 1. „Uită-te unde e morcovul. Apoi alege săgeata.” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Morcovul e în dreapta. Apasă săgeata spre dreapta.” — trigger `{"movesWithoutSuccess":7}`, points at `command:right` |
| English: title, instruction, hints | “Left or right?” · “Left or right? You choose the way!” · 1. “Look where the carrot is. Then pick an arrow.” 2. “The carrot is on the right. Press the right arrow.” |
| English: teacher notes | Objective: Telling left from right: the child picks the correct direction out of two, unaided. New concept: Choosing between two directions. Builds on: Levels 1–2 (each direction on its own). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `rock/sun` |

### nav-04 — „Sus, la morcov”

```
G
.
S
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Asocierea cuvântului „sus” cu direcția pe verticală. |
| New concept | Direcția sus. |
| Builds on | Nivelurile 1–3 (mecanica săriturii). |
| Competencies | `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 1 × 3, theme `meadow-morning`; start (0,2); goal morcov at (0,0); 0 blocked cell(s) |
| Control | `direct`; palette: ↑ |
| Expected solution | ↑ ↑ — 2 command(s), 2 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Morcovul e sus. Apasă săgeata în sus!” (`nav-04.intro`) |
| Hints | 1. „Apasă săgeata albastră. Țup sare în sus.” — trigger `{"idleMs":9000}`, points at `command:up`<br>2. „Apasă de două ori săgeata albastră, în sus.” — trigger `{"movesWithoutSuccess":6}`, points at `command:up` |
| English: title, instruction, hints | “Up to the carrot” · “The carrot is up there. Press the up arrow!” · 1. “Press the blue arrow. Țup hops up.” 2. “Press the blue arrow twice, upwards.” |
| English: teacher notes | Objective: Linking the word “up” with the vertical direction. New concept: The direction up. Builds on: Levels 1–3 (how hopping works). |
| Demo | `{"kind":"ghost-tap","target":"command:up","repeat":1}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `bush/sun` |

### nav-05 — „Sus sau jos?”

```
.
S
.
G
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 2 / 5 |
| Educational objective | Introducerea direcției „jos” și discriminarea sus/jos. |
| New concept | Direcția jos. |
| Builds on | Nivelul 4 (sus) și nivelul 3 (alegerea între două direcții). |
| Competencies | `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 1 × 4, theme `meadow-morning`; start (0,1); goal morcov at (0,3); 0 blocked cell(s) |
| Control | `direct`; palette: ↑ ↓ |
| Expected solution | ↓ ↓ — 2 command(s), 2 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Acum morcovul e jos. Du-l pe Țup la morcov!” (`nav-05.intro`) |
| Hints | 1. „Uită-te unde e morcovul: sus sau jos?” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Morcovul e jos. Apasă săgeata în jos.” — trigger `{"movesWithoutSuccess":6}`, points at `command:down` |
| English: title, instruction, hints | “Up or down?” · “Now the carrot is down below. Take Țup to the carrot!” · 1. “Look where the carrot is: up or down?” 2. “The carrot is down below. Press the down arrow.” |
| English: teacher notes | Objective: Introducing the direction “down” and telling up from down. New concept: The direction down. Builds on: Level 4 (up) and level 3 (choosing between two directions). |
| Demo | `{"kind":"ghost-tap","target":"command:down","repeat":1}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `butterfly/sun` |

### nav-06 — „După colț”

```
..G
...
S..
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 2 / 5 |
| Educational objective | Combinarea a două direcții pentru a ajunge la o țintă aflată pe diagonală; mai multe drumuri corecte. |
| New concept | Un drum făcut din două direcții. |
| Builds on | Nivelurile 1–5 (cele patru direcții, pe rând). |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.et2019.A.2.2` (proposed) |
| Grid / environment | 3 × 3, theme `meadow-noon`; start (0,2); goal morcov at (2,0); 0 blocked cell(s) |
| Control | `direct`; palette: ↑ ↓ ← → |
| Expected solution | ↑ ↑ → → — 4 command(s), 4 hop(s); 6 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Morcovul e sus, în dreapta. Ai nevoie de două feluri de săgeți!” (`nav-06.intro`) |
| Hints | 1. „Du-l pe Țup întâi în sus. Apoi vezi încotro e morcovul.” — trigger `{"idleMs":9000}`, points at `command:up`<br>2. „Sari de două ori în sus, apoi de două ori spre dreapta.” — trigger `{"movesWithoutSuccess":8}`, points at `command:up` |
| English: title, instruction, hints | “Around the corner” · “The carrot is up on the right. Use two kinds of arrows!” · 1. “Take Țup up first. Then see which way the carrot is.” 2. “Hop up twice, then twice to the right.” |
| English: teacher notes | Objective: Combining two directions to reach a target that lies diagonally; several correct paths. New concept: A path made of two directions. Builds on: Levels 1–5 (the four directions, one at a time). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `carrot/violet` |

### nav-07 — „Ocolește piatra”

```
S#G
...
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 3 / 5 |
| Educational objective | Copilul înțelege că un obstacol blochează drumul direct și caută un drum ocolitor. |
| New concept | Obstacolul: pe aici nu se poate trece. |
| Builds on | Nivelul 6 (drum din două direcții). |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.et2019.A.2.2` (proposed), `ro.et2019.E.1.4` (proposed) |
| Grid / environment | 3 × 2, theme `meadow-noon`; start (0,0); goal morcov at (2,0); 1 blocked cell(s) |
| Control | `direct`; palette: ↑ ↓ ← → |
| Expected solution | ↓ → → ↑ — 4 command(s), 4 hop(s); 1 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „O piatră îi stă în cale. Ocolește piatra!” (`nav-07.intro`) |
| Hints | 1. „Piatra închide drumul. Încearcă prin partea de jos.” — trigger `{"idleMs":9000}`, points at `command:down`<br>2. „Coboară întâi, apoi mergi spre dreapta.” — trigger `{"movesWithoutSuccess":8}`, points at `command:down` |
| English: title, instruction, hints | “Go around the rock” · “A rock is in the way. Go around the rock!” · 1. “The rock blocks the way. Try going underneath.” 2. “Go down first, then go right.” |
| English: teacher notes | Objective: The child understands that an obstacle blocks the direct way and looks for a way around. New concept: The obstacle: you cannot get through here. Builds on: Level 6 (a path of two directions). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `burrow/violet` |

### nav-08 — „Prin poiană”

```
S.B..
..B.G
.....
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 3 / 5 |
| Educational objective | Consolidare: un drum mai lung, cu obstacole, parcurs pas cu pas. |
| New concept | — (consolidare, fără concept nou). |
| Builds on | Nivelurile 6–7. |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.et2019.A.2.2` (proposed), `ro.et2019.E.1.4` (proposed) |
| Grid / environment | 5 × 3, theme `meadow-noon`; start (0,0); goal morcov at (4,1); 2 blocked cell(s) |
| Control | `direct`; palette: ↑ ↓ ← → |
| Expected solution | ↓ ↓ → → → ↑ → — 7 command(s), 7 hop(s); 6 optimal solution(s) |
| Validation | Success when Țup enters the goal cell. Bumps never fail the level. |
| Voice instruction | „Găsește drumul printre tufișuri, până la morcov.” (`nav-08.intro`) |
| Hints | 1. „Tufișurile închid drumul. Încearcă prin partea de jos.” — trigger `{"idleMs":9000}`, points at `command:down`<br>2. „Coboară de două ori, apoi mergi spre dreapta.” — trigger `{"movesWithoutSuccess":11}`, points at `command:down` |
| English: title, instruction, hints | “Through the meadow” · “Find the way between the bushes, all the way to the carrot.” · 1. “The bushes block the way. Try going along the bottom.” 2. “Go down twice, then go right.” |
| English: teacher notes | Objective: Practice: a longer path with obstacles, taken step by step. New concept: — (practice, no new concept). Builds on: Levels 6–7. |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `rock/violet` |

### nav-09 — „Planul lui Țup”

```
S..G
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 2 / 5 |
| Educational objective | Trecerea de la mișcare directă la planificare: copilul construiește întâi șirul de comenzi, apoi îl pornește. |
| New concept | Planul: pui săgețile în șir, apoi apeși „Pornește”. |
| Builds on | Nivelurile 1–8 (direcțiile); o singură direcție, ca atenția să rămână pe ideea de plan. |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.mem.c1.2.1` (direct) |
| Grid / environment | 4 × 1, theme `forest-edge`; start (0,0); goal morcov at (3,0); 0 blocked cell(s) |
| Control | `program`, 3 slots; palette: → |
| Expected solution | → → → — 3 command(s), 3 hop(s); 1 optimal solution(s); spare slots: 0 |
| Validation | Success when Țup enters the goal cell. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Acum faci un plan. Pune săgețile în șir, apoi apasă pe Pornește.” (`nav-09.intro`) |
| Hints | 1. „Numără pașii până la morcov.” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Țup are nevoie de trei săgeți spre dreapta.” — trigger `{"failedRuns":2}`, points at `command:right` |
| English: title, instruction, hints | “Țup’s plan” · “Now you make a plan. Put the arrows in a row, then press Go.” · 1. “Count the steps to the carrot.” 2. “Țup needs three arrows pointing right.” |
| English: teacher notes | Objective: Moving from direct movement to planning: the child first builds the row of commands, then starts it. New concept: The plan: you put the arrows in a row, then press “Go”. Builds on: Levels 1–8 (the directions); one direction only, so attention stays on the idea of a plan. |
| Demo | `{"kind":"ghost-program","commands":["right","right","right"],"thenTap":"run"}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `bush/violet` |

### nav-10 — „Două feluri de săgeți”

```
...G
....
S...
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 2 / 5 |
| Educational objective | Planificarea unui traseu cu schimbare de direcție; numărarea pașilor pe fiecare direcție. |
| New concept | Un plan cu două direcții. |
| Builds on | Nivelul 9 (planul) și nivelul 6 (drum din două direcții). |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.mem.c1.2.1` (direct) |
| Grid / environment | 4 × 3, theme `forest-edge`; start (0,2); goal morcov at (3,0); 0 blocked cell(s) |
| Control | `program`, 6 slots; palette: ↑ ↓ ← → |
| Expected solution | ↑ ↑ → → → — 5 command(s), 5 hop(s); 10 optimal solution(s); spare slots: 1 |
| Validation | Success when Țup enters the goal cell. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Fă un plan cu două feluri de săgeți.” (`nav-10.intro`) |
| Hints | 1. „Numără: câți pași spre dreapta și câți în sus?” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Trei săgeți spre dreapta și două în sus.” — trigger `{"failedRuns":2}`, points at `command:right` |
| English: title, instruction, hints | “Two kinds of arrows” · “Make a plan with two kinds of arrows.” · 1. “Count: how many steps to the right, and how many up?” 2. “Three arrows to the right and two up.” |
| English: teacher notes | Objective: Planning a route with a change of direction; counting the steps in each direction. New concept: A plan with two directions. Builds on: Level 9 (the plan) and level 6 (a path of two directions). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `butterfly/violet` |

### nav-11 — „Atenție la pietre”

```
S.#.
..#G
....
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1, clasa-2 |
| Difficulty | 3 / 5 |
| Educational objective | Planificarea în jurul obstacolelor și corectarea planului după o încercare nereușită (depanare). |
| New concept | Planul trebuie să ocolească obstacolele; dacă Țup se lovește, repari planul. |
| Builds on | Nivelul 10 (plan cu două direcții) și nivelul 7 (obstacol). |
| Competencies | `ro.mem.cp.2.1` (direct), `ro.mem.c1.2.1` (direct), `ro.mem.c1.4.2` (proposed), `ro.mem.c2.2.1` (proposed) |
| Grid / environment | 4 × 3, theme `forest-edge`; start (0,0); goal morcov at (3,1); 2 blocked cell(s) |
| Control | `program`, 7 slots; palette: ↑ ↓ ← → |
| Expected solution | ↓ ↓ → → → ↑ — 6 command(s), 6 hop(s); 3 optimal solution(s); spare slots: 1 |
| Validation | Success when Țup enters the goal cell. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Atenție la pietre! Gândește drumul înainte să pornești.” (`nav-11.intro`) |
| Hints | 1. „Pietrele închid drumul de sus. Încearcă pe dedesubt.” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Coboară de două ori, mergi de trei ori spre dreapta, apoi urcă.” — trigger `{"failedRuns":2}`, points at `command:down` |
| English: title, instruction, hints | “Mind the rocks” · “Mind the rocks! Think about the way before you start.” · 1. “The rocks block the way at the top. Try going underneath.” 2. “Go down twice, go right three times, then go up.” |
| English: teacher notes | Objective: Planning around obstacles and fixing the plan after a failed try (debugging). New concept: The plan must go around obstacles; if Țup bumps into something, you fix the plan. Builds on: Level 10 (a plan with two directions) and level 7 (obstacle). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `carrot/mint` |

### nav-12 — „Morcovul din drum”

```
S.C.
...H
```

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 3 / 5 |
| Educational objective | Un traseu cu punct intermediar: ordinea pașilor contează (întâi morcovul, apoi vizuina). |
| New concept | Obiectiv în doi pași: aduni morcovul, apoi mergi acasă. |
| Builds on | Nivelul 11 (plan cu obstacole). |
| Competencies | `ro.mem.c1.2.1` (direct), `ro.mem.c1.4.2` (proposed), `ro.mem.c2.2.1` (proposed) |
| Grid / environment | 4 × 2, theme `forest-edge`; start (0,0); goal vizuină at (3,1); 1 morcov(i) de adunat; 0 blocked cell(s) |
| Control | `program`, 5 slots; palette: ↑ ↓ ← → |
| Expected solution | → → ↓ → — 4 command(s), 4 hop(s); 2 optimal solution(s); spare slots: 1 |
| Validation | Success when Țup enters the burrow cell after collecting every carrot. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Ia morcovul, apoi du-l pe Țup acasă, la vizuină.” (`nav-12.intro`) |
| Hints | 1. „Treci întâi pe la morcov.” — trigger `{"idleMs":9000}`, points at `collectible:0`<br>2. „Vizuina se deschide doar după ce Țup are morcovul.” — trigger `{"failedRuns":2}`, points at `goal` |
| English: title, instruction, hints | “The carrot on the way” · “Get the carrot, then take Țup home to the burrow.” · 1. “Go past the carrot first.” 2. “The burrow opens only after Țup has the carrot.” |
| English: teacher notes | Objective: A route with a stop on the way: the order of the steps matters (first the carrot, then the burrow). New concept: A two-step goal: you collect the carrot, then you go home. Builds on: Level 11 (a plan with obstacles). |
| Demo | none |
| Success feedback | voice `nav.success.burrow` + shared success line; sticker `burrow/mint` |

### nav-14 — „Săgeata care repetă” (played 13th)

```
S.....G
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2, clasa-3 |
| Difficulty | 4 / 5 |
| Educational objective | Repetarea unei comenzi ca adunare repetată: „de două ori câte trei salturi” fac șase salturi. |
| New concept | Săgeata care repetă (×2, ×3). |
| Builds on | Nivelurile 9–12 (planul, cu locuri numărate), pe un traseu drept, ca atenția să rămână pe repetare. |
| Competencies | `ro.mem.c1.2.1` (direct), `ro.mem.c1.1.5` (proposed) |
| Grid / environment | 7 × 1, theme `sunset`; start (0,0); goal morcov at (6,0); 0 blocked cell(s) |
| Control | `program`, 2 slots; palette: → →×2 →×3 |
| Expected solution | →×3 →×3 — 2 command(s), 6 hop(s); 1 optimal solution(s); spare slots: 0 |
| Validation | Success when Țup enters the goal cell. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Săgeata cu „×3” îl face pe Țup să sară de trei ori.” (`nav-14.intro`) |
| Hints | 1. „Sunt șase pași până la morcov și doar două locuri.” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Folosește de două ori săgeata cu ori trei.” — trigger `{"failedRuns":2}`, points at `command:right*3` |
| English: title, instruction, hints | “The repeating arrow” · “The “×3” arrow makes Țup hop three times.” · 1. “It’s six steps to the carrot, and there are only two places.” 2. “Use the times-three arrow twice.” |
| English: teacher notes | Objective: Repeating a command as repeated addition: “two times three hops” make six hops. New concept: The repeating arrow (×2, ×3). Builds on: Levels 9–12 (the plan, with counted places), on a straight route, so attention stays on repeating. |
| Demo | `{"kind":"ghost-tap","target":"command:right*3","repeat":1}` |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `bush/mint` |

### nav-13 — „Cel mai scurt drum” (played 14th)

```
.....
S###G
.#...
...#.
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 4 / 5 |
| Educational objective | Compararea a două trasee posibile (șase și opt pași) și alegerea celui mai scurt, cu un număr limitat de comenzi. |
| New concept | Număr limitat de locuri în plan: cauți drumul cel mai scurt. |
| Builds on | Nivelurile 11–12 (obstacole, un loc de oprire) și nivelul 13 (locuri puține). |
| Competencies | `ro.mem.c1.2.1` (direct), `ro.mem.c2.2.1` (proposed) |
| Grid / environment | 5 × 4, theme `sunset`; start (0,1); goal morcov at (4,1); 5 blocked cell(s) |
| Control | `program`, 6 slots; palette: ↑ ↓ ← → |
| Expected solution | ↑ → → → → ↓ — 6 command(s), 6 hop(s); 1 optimal solution(s); spare slots: 0 |
| Validation | Success when Țup enters the goal cell. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Ai doar șase locuri. Găsește cel mai scurt drum!” (`nav-13.intro`) |
| Hints | 1. „Sunt două drumuri. Numără pașii pe fiecare.” — trigger `{"idleMs":9000}`, points at `goal`<br>2. „Drumul pe sus are șase pași. Cel pe jos are opt.” — trigger `{"failedRuns":2}`, points at `command:up` |
| English: title, instruction, hints | “The shortest way” · “You’ve only got six places. Find the shortest way!” · 1. “There are two ways. Count the steps on each.” 2. “The way over the top has six steps. The one below has eight.” |
| English: teacher notes | Objective: Comparing two possible routes (six and eight steps) and choosing the shorter one, with a limited number of commands. New concept: A limited number of places in the plan: you look for the shortest way. Builds on: Levels 11–12 (obstacles, a stop on the way) and level 13 (few places). |
| Demo | none |
| Success feedback | voice `nav.success.carrot` + shared success line; sticker `rock/mint` |

### nav-15 — „Marea aventură”

```
S..C.#
.##..#
...#C.
#....H
```

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-2, clasa-3 |
| Difficulty | 5 / 5 |
| Educational objective | Sinteză: traseu cu doi morcovi, obstacole, blocuri cu repetare și locuri limitate. |
| New concept | — (sinteză, fără concept nou). |
| Builds on | Nivelurile 11–14. |
| Competencies | `ro.mem.c2.2.1` (proposed), `ro.mem.c2.1.5` (proposed), `ro.mat.c3.3.1` (proposed) |
| Grid / environment | 6 × 4, theme `sunset`; start (0,0); goal vizuină at (5,3); 2 morcov(i) de adunat; 6 blocked cell(s) |
| Control | `program`, 5 slots; palette: ↑ ↓ ← → →×2 →×3 ↓×2 |
| Expected solution | → →×3 ↓ ↓×2 → — 5 command(s), 8 hop(s); 27 optimal solution(s); spare slots: 0 |
| Validation | Success when Țup enters the burrow cell after collecting every carrot. A run that ends elsewhere or hits a blocked cell is a retry. |
| Voice instruction | „Adună morcovii, apoi du-l pe Țup acasă. Ai doar cinci locuri!” (`nav-15.intro`) |
| Hints | 1. „Începe cu morcovul de sus.” — trigger `{"idleMs":9000}`, points at `collectible:0`<br>2. „Săgeata cu ori trei te duce direct la primul morcov.” — trigger `{"failedRuns":2}`, points at `command:right*3` |
| English: title, instruction, hints | “The big adventure” · “Collect both carrots, then take Țup home. Only five places!” · 1. “Start with the carrot at the top.” 2. “The times-three arrow takes you straight to the first carrot.” |
| English: teacher notes | Objective: Synthesis: a route with two carrots, obstacles, repeating arrows and limited places. New concept: — (synthesis, no new concept). Builds on: Levels 11–14. |
| Demo | none |
| Success feedback | voice `nav.success.burrow` + shared success line; sticker `butterfly/mint` |
