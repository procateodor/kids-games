
### bal-01 — „Un măr și încă un măr”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Copilul descoperă ce înseamnă „balanța stă dreaptă”: aceeași cantitate pe ambele talere. |
| New concept | Echilibrul: la fel de mult în stânga și în dreapta. |
| Builds on | — |
| Competencies | `ro.et2019.E.2.2` (direct), `ro.et2019.E.2.1` (proposed) |
| Initial state | Left pan: 1 măr. Right pan: —. Tray: 2 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +1 (=1) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Pune un măr pe talerul gol, ca balanța să stea dreaptă.” (`bal-01.intro`) |
| Hints | 1. „Ia un măr din coș și pune-l pe taler.” — trigger `{"idleMs":12000}`, points at `tray:first`<br>2. „Pune un singur măr pe talerul din dreapta.” — trigger `{"movesWithoutSuccess":5}`, points at `pan:right` |
| English: title, instruction, hints | “One apple and one more” · “Put an apple on the empty pan, so the scale is level.” · 1. “Take an apple from the basket and put it on the pan.” 2. “Put just one apple on the right pan.”  |
| English: teacher notes | Objective: The child discovers what “the scale is level” means: the same amount on both pans. New concept: Balance: just as much on the left as on the right. Builds on: — |
| Demo | `{"kind":"ghost-drag","from":"tray:first","to":"pan:right"}` |
| Success feedback | voice `bal.balanced` + shared success line; sticker `apple/sun` |

### bal-02 — „Trei și trei”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 1 / 5 |
| Educational objective | Formarea unei mulțimi cu tot atâtea elemente (1–3) prin punere în corespondență și numărare. |
| New concept | Numeri și pui „tot atâtea”. |
| Builds on | Nivelul 1 (echilibrul). |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.et2019.E.2.2` (direct) |
| Initial state | Left pan: 3 mere. Right pan: —. Tray: 5 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +1+1+1 (=3) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Numără merele și pune tot atâtea în partea cealaltă.” (`bal-02.intro`) |
| Hints | 1. „Balanța coboară unde sunt mai multe mere. Fă-le la fel!” — trigger `{"idleMs":12000}`, points at `pan:right`<br>2. „Pune trei mere pe talerul din dreapta, ca în stânga.” — trigger `{"movesWithoutSuccess":7}`, points at `pan:right` |
| English: title, instruction, hints | “Three and three” · “Count the apples and put just as many on the other side.” · 1. “The pan with more apples goes down. Make them the same!” 2. “Put three apples on the right pan, like on the left.”  |
| English: teacher notes | Objective: Making a set with just as many items (1–3) by matching one to one and counting. New concept: You count and put “just as many”. Builds on: Level 1 (balance). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `number-block/sun` |

### bal-03 — „Cinci mere”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 2 / 5 |
| Educational objective | Numărarea și formarea mulțimilor echivalente în limitele 1–5. |
| New concept | Cantități până la 5. |
| Builds on | Nivelul 2 (tot atâtea, până la 3). |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.et2019.E.2.2` (direct) |
| Initial state | Left pan: 5 mere. Right pan: —. Tray: 7 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +1+1+1+1+1 (=5) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Câte mere sunt? Pune la fel de multe.” (`bal-03.intro`) |
| Hints | 1. „Numără merele din stânga: unu, doi, trei, patru, cinci.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Pune cinci mere pe talerul din dreapta, ca în stânga.” — trigger `{"movesWithoutSuccess":9}`, points at `pan:right` |
| English: title, instruction, hints | “Five apples” · “How many apples are there? Put just as many.” · 1. “Count the apples on the left: one, two, three, four, five.” 2. “Put five apples on the right pan, like on the left.”  |
| English: teacher notes | Objective: Counting and making equal sets within 1–5. New concept: Amounts up to 5. Builds on: Level 2 (just as many, up to 3). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `scale/sun` |

### bal-04 — „Prea multe mere”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 3-6 · prescolar-3-5, prescolar-5-6 |
| Difficulty | 2 / 5 |
| Educational objective | Echilibrarea prin luare: copilul scoate elemente dintr-o mulțime mai mare până obține tot atâtea. |
| New concept | Poți și să iei înapoi, nu doar să pui. |
| Builds on | Nivelurile 1–3 (echilibrare prin adăugare). |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.et2019.E.2.2` (direct) |
| Initial state | Left pan: 3 mere. Right pan: 5 mere. Tray: —. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +1+1+1 (=3) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Aici sunt prea multe mere. Pune câteva înapoi în coș.” (`bal-04.intro`) |
| Hints | 1. „Pe fiecare taler trebuie să fie trei mere.” — trigger `{"idleMs":12000}`, points at `pan:right`<br>2. „Lasă doar trei mere pe talerul din dreapta.” — trigger `{"movesWithoutSuccess":6}`, points at `pan:right` |
| English: title, instruction, hints | “Too many apples” · “This pan has too many apples. Put some back in the basket.” · 1. “Each pan needs three apples.” 2. “Leave only three apples on the right pan.”  |
| English: teacher notes | Objective: Balancing by taking away: the child removes items from a larger set until there are just as many. New concept: You can also take back, not only put. Builds on: Levels 1–3 (balancing by adding). |
| Demo | `{"kind":"ghost-drag","from":"pan:right","to":"tray"}` |
| Success feedback | voice `bal.balanced` + shared success line; sticker `sack/sun` |

### bal-05 — „Cubul cu numărul 3”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 2 / 5 |
| Educational objective | Asocierea cifrei cu numărul de obiecte: cubul „3” cântărește cât trei mere. |
| New concept | Cubul cu număr: cifra arată câte mere cântărește. |
| Builds on | Nivelurile 1–4 (cantități cu obiecte). |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.mem.cp.1.1` (proposed) |
| Initial state | Left pan: cub 3. Right pan: —. Tray: 5 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: yes |
| Expected solution(s) | 1 valid end state(s): right +1+1+1 (=3) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Cubul acesta are numărul trei. Câte mere cântărește?” (`bal-05.intro`) |
| Hints | 1. „Numără bulinele de pe cub, apoi pune tot atâtea mere.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Cubul cântărește cât trei mere. Pune trei mere.” — trigger `{"movesWithoutSuccess":7}`, points at `pan:right` |
| English: title, instruction, hints | “The number 3 block” · “This block says three. How many apples does it weigh?” · 1. “Count the dots on the block, then put just as many apples.” 2. “The block weighs as much as three apples. Put three apples.”  |
| English: teacher notes | Objective: Linking the digit with the number of objects: the “3” block weighs as much as three apples. New concept: The number block: the digit shows how many apples it weighs. Builds on: Levels 1–4 (amounts shown with objects). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `bear-paw/sun` |

### bal-06 — „Care cub se potrivește?”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 3 / 5 |
| Educational objective | Alegerea cifrei care corespunde unei cantități numărate (drumul invers față de nivelul 5). |
| New concept | Alegi cifra potrivită pentru o cantitate. |
| Builds on | Nivelul 5 (cifră → cantitate). |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.mem.cp.1.1` (proposed) |
| Initial state | Left pan: 4 mere. Right pan: —. Tray: cub 2 + cub 3 + cub 4 + cub 5. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; exactly 1 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: yes |
| Expected solution(s) | 1 valid end state(s): right +4 (=4) |
| Validation | left sum = right sum, both > 0, and exactly 1 free item(s) on the pans |
| Voice instruction | „Numără merele. Care cub are același număr?” (`bal-06.intro`) |
| Hints | 1. „Numără merele, apoi bulinele de pe cuburi.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Sunt patru mere. Alege cubul cu numărul patru.” — trigger `{"movesWithoutSuccess":5}`, points at `item:T4` |
| English: title, instruction, hints | “Which block fits?” · “Count the apples. Which block has the same number?” · 1. “Count the apples, then the dots on the blocks.” 2. “There are four apples. Choose the block with the number four.”  |
| English: teacher notes | Objective: Choosing the digit that matches a counted amount (the reverse of level 5). New concept: You choose the right digit for an amount. Builds on: Level 5 (digit → amount). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `apple/violet` |

### bal-07 — „Până la zece”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 3-6 · prescolar-5-6, clasa-pregatitoare |
| Difficulty | 3 / 5 |
| Educational objective | Numărarea în limitele 1–10 și formarea unei mulțimi după un număr dat. |
| New concept | Cantități până la 10. |
| Builds on | Nivelul 5 (cubul cu număr), cu numere mai mari. |
| Competencies | `ro.et2019.E.2.1` (direct), `ro.mem.cp.1.1` (proposed) |
| Initial state | Left pan: cub 7. Right pan: —. Tray: 10 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: yes |
| Expected solution(s) | 1 valid end state(s): right +1+1+1+1+1+1+1 (=7) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Cubul are numărul șapte. Pune tot atâtea mere.” (`bal-07.intro`) |
| Hints | 1. „Numără cu voce tare în timp ce pui merele.” — trigger `{"idleMs":12000}`, points at `tray:first`<br>2. „Pune șapte mere pe talerul din dreapta.” — trigger `{"movesWithoutSuccess":11}`, points at `pan:right` |
| English: title, instruction, hints | “Up to ten” · “The block has the number seven. Put just as many apples.” · 1. “Count out loud while you put the apples.” 2. “Put seven apples on the right pan.”  |
| English: teacher notes | Objective: Counting within 1–10 and making a set for a given number. New concept: Amounts up to 10. Builds on: Level 5 (the number block), with larger numbers. |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `number-block/violet` |

### bal-08 — „Două cuburi fac cinci”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 2 / 5 |
| Educational objective | Compunerea unui număr din două numere mai mici; există mai multe soluții corecte. |
| New concept | Două numere împreună fac un alt număr. Întâi te gândești, apoi cântărești. |
| Builds on | Nivelurile 5–7 (cuburile cu numere). |
| Competencies | `ro.mem.cp.1.4` (direct) |
| Initial state | Left pan: cub 5. Right pan: —. Tray: cub 1 + cub 2 + cub 3 + cub 4. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 2 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `none`; pips on blocks: yes |
| Expected solution(s) | 2 valid end state(s): right +2+3 (=5) · right +1+4 (=5) |
| Validation | left sum = right sum, both > 0, and exactly 2 free item(s) on the pans |
| Voice instruction | „Pune două cuburi care fac cinci. Apoi apasă pe Cântărește.” (`bal-08.intro`) |
| Hints | 1. „Pune un cub și gândește-te cât mai lipsește până la cinci.” — trigger `{"idleMs":12000}`, points at `tray:first`<br>2. „Dacă talerul din dreapta coboară, ia un cub mai mic.” — trigger `{"failedRuns":2}`, points at `pan:right` |
| English: title, instruction, hints | “Two blocks make five” · “Put two blocks that make five. Then press Weigh.” · 1. “Put one block and think how much is still missing to make five.” 2. “If the right pan goes down, take a smaller block.”  |
| English: teacher notes | Objective: Composing a number from two smaller numbers; there are several correct solutions. New concept: Two numbers together make another number. First you think, then you weigh. Builds on: Levels 5–7 (the number blocks). |
| Demo | `{"kind":"ghost-tap","target":"weigh","repeat":1}` |
| Success feedback | voice `bal.balanced` + shared success line; sticker `scale/violet` |

### bal-09 — „Semnul egal”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 2 / 5 |
| Educational objective | Citirea scrierii matematice a ceea ce se vede pe balanță: 4 + 2 = 6; semnul „=” înseamnă „cântărește la fel”. |
| New concept | Scrierea cu + și =, afișată deasupra balanței. |
| Builds on | Nivelul 8 (două numere fac împreună un număr). |
| Competencies | `ro.mem.cp.1.4` (direct), `ro.mem.cp.1.6` (direct) |
| Initial state | Left pan: cub 4 + cub 2. Right pan: —. Tray: cub 3 + cub 5 + cub 6 + cub 7. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 1 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `equals`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +6 (=6) |
| Validation | left sum = right sum, both > 0, and exactly 1 free item(s) on the pans |
| Voice instruction | „Patru plus doi. Care cub cântărește la fel?” (`bal-09.intro`) |
| Hints | 1. „Uită-te deasupra balanței. Acolo scrie ce e pe talere.” — trigger `{"idleMs":12000}`, points at `equation`<br>2. „Pornește de la patru și numără încă doi pași.” — trigger `{"failedRuns":2}`, points at `pan:left` |
| English: title, instruction, hints | “The equals sign” · “Four plus two. Which block weighs the same?” · 1. “Look above the scale. It shows what’s on the pans.” 2. “Start from four and count two more steps.”  |
| English: teacher notes | Objective: Reading the written maths for what is on the scale: 4 + 2 = 6; the “=” sign means “weighs the same”. New concept: Writing with + and =, shown above the scale. Builds on: Level 8 (two numbers together make a number). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `sack/violet` |

### bal-10 — „Numărul care lipsește”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 3 / 5 |
| Educational objective | Aflarea termenului necunoscut: 3 + ? = 8; copilul calculează, apoi verifică pe balanță. |
| New concept | Numărul care lipsește stă lângă celălalt termen, nu singur pe taler. |
| Builds on | Nivelul 9 (scrierea cu + și =). |
| Competencies | `ro.mem.cp.1.6` (direct), `ro.mem.c1.1.6` (direct) |
| Initial state | Left pan: cub 3. Right pan: cub 8. Tray: cub 3 + cub 4 + cub 5 + cub 6. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: left pan; exactly 1 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `equals`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): left +5; right: nothing added (=8) |
| Validation | left sum = right sum, both > 0, and exactly 1 free item(s) on the pans |
| Voice instruction | „Trei și încă ceva fac opt. Găsește numărul care lipsește!” (`bal-10.intro`) |
| Hints | 1. „Cubul care lipsește merge în stânga, lângă cubul trei.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Numără de la trei până la opt. Câți pași ai făcut?” — trigger `{"failedRuns":2}`, points at `equation` |
| English: title, instruction, hints | “The missing number” · “Three and something make eight. Find the missing number!” · 1. “The missing block goes on the left pan, next to the three.” 2. “Count from three up to eight. How many steps did you take?”  |
| English: teacher notes | Objective: Finding the unknown term: 3 + ? = 8; the child works it out, then checks on the scale. New concept: The missing number sits next to the other term, not alone on a pan. Builds on: Level 9 (writing with + and =). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `bear-paw/violet` |

### bal-11 — „Prietenii lui zece”

| Field | Value |
|---|---|
| Access | `free` |
| Age band / grades | 7-10 · clasa-pregatitoare, clasa-1 |
| Difficulty | 3 / 5 |
| Educational objective | Descompunerea lui 10 în perechi de numere; copilul caută mai multe soluții, nu doar una. |
| New concept | Aceeași sumă se poate obține în mai multe feluri. |
| Builds on | Nivelul 8 (două cuburi fac un număr), cu numere până la 10. |
| Competencies | `ro.mem.cp.1.4` (direct), `ro.mem.c1.1.4` (direct) |
| Initial state | Left pan: cub 10. Right pan: —. Tray: cub 1 + cub 2 + cub 3 + cub 4 + cub 6 + cub 7 + cub 8 + cub 9. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 2 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `equals`; pips on blocks: no |
| Expected solution(s) | 4 valid end state(s): right +4+6 (=10) · right +3+7 (=10) · right +2+8 (=10) · right +1+9 (=10) — the level asks for 3 different ones |
| Validation | left sum = right sum, both > 0, and exactly 2 free item(s) on the pans, repeated until 3 distinct solutions are found |
| Voice instruction | „Zece se poate face în multe feluri. Găsește trei perechi!” (`bal-11.intro`) |
| Hints | 1. „Alege un cub. Ce cub îi mai trebuie ca să facă zece?” — trigger `{"idleMs":12000}`, points at `tray:first`<br>2. „Uită-te la perechile găsite. Acum caută una nouă!” — trigger `{"movesWithoutSuccess":8}`, points at `found` |
| English: title, instruction, hints | “Friends of ten” · “Ten can be made in many ways. Find three pairs!” · 1. “Pick a block. Which block does it need to make ten?” 2. “Look at the pairs you found. Now look for a new one!”  |
| English: teacher notes | Objective: Splitting 10 into pairs of numbers; the child looks for several solutions, not just one. New concept: The same sum can be made in several ways. Builds on: Level 8 (two blocks make a number), with numbers up to 10. |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `apple/mint` |

### bal-12 — „Pe ambele talere”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 4 / 5 |
| Educational objective | Egalitatea ca relație între două sume: 6 + 3 = 4 + ?. Semnul „=” nu înseamnă „rezultatul este”. |
| New concept | Sume pe ambele părți ale egalului. |
| Builds on | Nivelul 10 (termenul necunoscut). |
| Competencies | `ro.mem.c1.1.6` (direct), `ro.mem.c2.1.6` (proposed) |
| Initial state | Left pan: cub 6 + cub 3. Right pan: cub 4. Tray: cub 3 + cub 4 + cub 5 + cub 6. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 1 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `equals`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +5 (=9) |
| Validation | left sum = right sum, both > 0, and exactly 1 free item(s) on the pans |
| Voice instruction | „Acum sunt cuburi pe ambele talere. Ce număr lipsește?” (`bal-12.intro`) |
| Hints | 1. „Află întâi cât cântărește talerul din stânga.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Șase plus trei fac nouă. Patru și cu cât fac nouă?” — trigger `{"failedRuns":2}`, points at `equation` |
| English: title, instruction, hints | “On both pans” · “Now there are blocks on both pans. Which number is missing?” · 1. “First find out how much the left pan weighs.” 2. “Six plus three make nine. Four and how many make nine?”  |
| English: teacher notes | Objective: Equality as a relation between two sums: 6 + 3 = 4 + ?. The “=” sign does not mean “the result is”. New concept: Sums on both sides of the equals sign. Builds on: Level 10 (the unknown term). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `number-block/mint` |

### bal-13 — „Trei cuburi”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 4 / 5 |
| Educational objective | Adunarea a trei termeni în concentrul 0–20; mai multe soluții posibile. |
| New concept | Sumă cu trei termeni. |
| Builds on | Nivelul 11 (mai multe feluri de a obține o sumă). |
| Competencies | `ro.mem.c1.1.4` (direct) |
| Initial state | Left pan: cub 15. Right pan: —. Tray: cub 3 + cub 4 + cub 5 + cub 6 + cub 7 + cub 8. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 3 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `equals`; pips on blocks: no |
| Expected solution(s) | 3 valid end state(s): right +4+5+6 (=15) · right +3+5+7 (=15) · right +3+4+8 (=15) |
| Validation | left sum = right sum, both > 0, and exactly 3 free item(s) on the pans |
| Voice instruction | „Alege trei cuburi care, împreună, fac cincisprezece.” (`bal-13.intro`) |
| Hints | 1. „Alege două cuburi. Cât mai lipsește până la cincisprezece?” — trigger `{"idleMs":12000}`, points at `tray:first`<br>2. „Încearcă să pornești cu patru și cinci.” — trigger `{"failedRuns":2}`, points at `equation` |
| English: title, instruction, hints | “Three blocks” · “Choose three blocks that make fifteen together.” · 1. “Choose two blocks. How much is missing to make fifteen?” 2. “Try starting with four and five.”  |
| English: teacher notes | Objective: Adding three terms within 0–20; several possible solutions. New concept: A sum with three terms. Builds on: Level 11 (several ways to make a sum). |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `scale/mint` |

### bal-14 — „Sacul misterios”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 2 / 5 |
| Educational objective | Un număr necunoscut poate fi aflat prin echilibrare: câte mere cântărește sacul? Nivel de descoperire, cu balanța liberă. |
| New concept | Necunoscuta (sacul cu „?”) se află prin comparare: mai puțin, mai mult, egal. |
| Builds on | Nivelurile 1–3 (tot atâtea), acum cu o cantitate ascunsă, și nivelul 9 (scrierea de deasupra balanței). |
| Competencies | `ro.mem.c1.1.6` (direct), `ro.mem.c1.1.2` (proposed), `ro.mem.c2.1.6` (proposed) |
| Initial state | Left pan: sac „?” (ascunde 6). Right pan: —. Tray: 9 mere. |
| Weighing | `live`: the scale reacts to every item at once |
| Interactions | Drop targets: right pan; unlocked items can always go back to the tray |
| Display | Equation ribbon: `compare`; pips on blocks: no |
| Expected solution(s) | 1 valid end state(s): right +1+1+1+1+1+1 (=6) |
| Validation | left sum = right sum, both > 0 |
| Voice instruction | „Ce e în sac? Pune mere până când balanța stă dreaptă.” (`bal-14.intro`) |
| Hints | 1. „Pune mere, câte unul, și uită-te la balanță.” — trigger `{"idleMs":12000}`, points at `tray:first` |
| English: title, instruction, hints | “The mystery sack” · “What’s in the sack? Put apples until the scale is level.” · 1. “Put apples, one at a time, and watch the scale.”  · success: “There were six apples in the sack!” |
| English: teacher notes | Objective: An unknown number can be found by balancing: how many apples does the sack weigh? A discovery level, with the scale free. New concept: The unknown (the sack with “?”) is found by comparing: less, more, equal. Builds on: Levels 1–3 (just as many), now with a hidden amount, and level 9 (the writing above the scale). |
| Demo | none |
| Success feedback | „În sac erau șase mere!” (`bal-14.success`) + shared success line; sticker `sack/mint` |

### bal-15 — „Marea cântărire”

| Field | Value |
|---|---|
| Access | `plus` |
| Age band / grades | 7-10 · clasa-1, clasa-2 |
| Difficulty | 5 / 5 |
| Educational objective | Sinteză: sume pe ambele talere, trei termeni și mai multe soluții (14 + 9 = 5 + ? + ?). |
| New concept | — (sinteză, fără concept nou). |
| Builds on | Nivelurile 11, 12 și 13. |
| Competencies | `ro.mem.c1.1.4` (direct), `ro.mem.c1.1.6` (direct), `ro.mem.c2.1.6` (proposed) |
| Initial state | Left pan: cub 14 + cub 9. Right pan: cub 5. Tray: cub 6 + cub 7 + cub 8 + cub 9 + cub 10 + cub 12. |
| Weighing | `on-request`: the scale is held level until the child taps „Cântărește” |
| Interactions | Drop targets: right pan; exactly 2 free item(s) must be on the pans; unlocked items can always go back to the tray |
| Display | Equation ribbon: `compare`; pips on blocks: no |
| Expected solution(s) | 2 valid end state(s): right +8+10 (=23) · right +6+12 (=23) — the level asks for 2 different ones |
| Validation | left sum = right sum, both > 0, and exactly 2 free item(s) on the pans, repeated until 2 distinct solutions are found |
| Voice instruction | „Paisprezece plus nouă. Ce cuburi lipsesc? Găsește două feluri!” (`bal-15.intro`) |
| Hints | 1. „Află întâi cât cântăresc împreună paisprezece și nouă.” — trigger `{"idleMs":12000}`, points at `pan:left`<br>2. „Mai lipsesc optsprezece. Ce două cuburi fac optsprezece?” — trigger `{"failedRuns":2}`, points at `equation` |
| English: title, instruction, hints | “The big weigh-in” · “Fourteen plus nine. Which two blocks fit? Find two ways!” · 1. “First find out how much fourteen and nine weigh together.” 2. “Eighteen is still missing. Which two blocks make eighteen?”  |
| English: teacher notes | Objective: Synthesis: sums on both pans, three terms and several solutions (14 + 9 = 5 + ? + ?). New concept: — (synthesis, no new concept). Builds on: Levels 11, 12 and 13. |
| Demo | none |
| Success feedback | voice `bal.balanced` + shared success line; sticker `bear-paw/mint` |
