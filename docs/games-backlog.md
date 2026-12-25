# Games backlog and tracking

The central record of the mini-games collection: what was researched, how the candidates rank, what is built and how
far each game is. One row per game below, then a section per game that is past „Planned”. Kept up to date as games
move; a game is „Completed” only when everything in „What Completed means” holds.

Statuses: **Discovered** (an idea, researched) → **Planned** (designed, next in line) → **In Development** →
**Implemented** (plays end to end) → **Testing** (automated tests and browser checks under way) → **Optimization**
(performance, bundle, polish) → **Completed**.

## What „Completed” means

- **Learning path**: an adventure of 24 levels in three units of eight (the last of each a boss), each level teaching
  or practising one idea, with a tip where a new idea appears. A test bot finishes every level with all three stars,
  so every level can be won.
- **Infinite mode**: endless play in three difficulties (calm, classic, turbo) with rising difficulty, combos or
  multipliers, collectibles, a personal best, stars at score thresholds, and the endless shop's boosts (D-174).
  **Or levels only** (D-193, asked for by the product owner on 2026-12-22): where an endless run adds nothing, the
  game has none and its path is longer (32 levels or more). The status table says which.
- **Controls**: the same action from a finger, a mouse, the keyboard and a game controller where the action allows it;
  no multi-finger gestures; pointer capture; no scroll while playing; pause, resume, restart and exit.
- **Picture and sound**: original flat art in the app's style, from the theme's colours (five brand themes, light and
  dark); synthesized blips through the app's mute and volume; reduced motion respected.
- **Cross-platform**: fits a small phone upright and sideways, a tablet and a desktop; limits are written down here.
- **Tests**: engine rules, levels (the bot), the play component, the renderer; the game's page in the end-to-end
  accessibility, overflow and untranslated-text specs, and a bot run in `e2e/games.spec.ts`.
- **Budget**: the game's own chunk within 70 kB gzip (`npm run size -w @poiana/web`); fixed-step simulation drawn at
  the display's rate with nothing allocated per frame.

## Research notes

Sources consulted at discovery (December 2026): public catalogues of browser and tablet games for children; design
guidance on touch interfaces for young children; game-design writing on feedback („juice”) and on what makes the
classic arcade forms work. What was taken from it:

- **Touch for small hands.** Targets of about 2 cm for the youngest; one finger only; a tap as an alternative
  wherever a drag is asked for; the finger must not hide what it steers (Zidul keeps a thumb's meadow under the field).
- **More than one way in.** Each action should work from touch, mouse, keyboard and a controller; hover is never
  required.
- **Immediate, dense feedback.** A sound and a small motion for every action; squash and stretch, a few sparks, a
  gentle shake; points that rise where they were won. Under reduced motion the sparks thin out and nothing shakes.
- **Short rounds.** A level is one to three minutes; a loss costs little and the retry is one key away.
- **Kind difficulty.** A slow start, one new idea per level, help when a child is stuck (Zidul aims the ball at the
  last block by itself after a quiet while), no timers where a timer adds only pressure.
- **Nothing manipulative.** No purchases, no loot boxes, no streak pressure, no notifications. Rewards (stars, looks)
  are earned by playing and stay earned.
- **Original work.** Mechanics are common property; names, characters, art and sounds are Poiana's own.

## Ranking

Scores are 1 to 5 (5 best; for complexity, 5 means simplest to build well). The total orders the backlog; ties go to
the game that adds a mechanic the collection does not have yet.

| # | Working title | Mechanic | Engage | Child fit | Simple | Replay | Cross-platform | Visual | Learning | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Zidul | Brick breaker | 5 | 4 | 4 | 5 | 5 | 5 | 3 | 31 |
| 2 | Fruit catcher | Catch what falls, leave what is bad | 4 | 5 | 5 | 4 | 5 | 4 | 3 | 30 |
| 3 | Mole garden | Tap what pops up, spare the friends | 4 | 5 | 5 | 4 | 5 | 4 | 3 | 30 |
| 4 | Connect the dots | Join numbered dots in order | 3 | 5 | 4 | 3 | 5 | 4 | 5 | 29 |
| 5 | Bubble shooter | Aim, match three colours | 5 | 4 | 3 | 5 | 5 | 5 | 2 | 29 |
| 6 | Match three | Swap neighbours to line up three | 5 | 4 | 3 | 5 | 5 | 5 | 2 | 29 |
| 7 | Sliding puzzle | Slide tiles into order | 3 | 4 | 5 | 3 | 5 | 4 | 4 | 28 |
| 8 | Ball and hoop | Aim an arc into a hoop | 4 | 4 | 4 | 4 | 5 | 4 | 3 | 28 |
| 9 | Paddle duel | Pong against a friend who learns | 4 | 4 | 5 | 4 | 4 | 3 | 2 | 26 |
| 10 | Mini golf | Aim, set the power, putt round obstacles | 4 | 4 | 3 | 3 | 5 | 4 | 3 | 26 |
| 11 | Word puzzle | Build the word for a picture | 3 | 4 | 4 | 3 | 5 | 3 | 5 | 27 |
| 12 | Rhythm tap | Tap in time with a tune | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 26 |
| 13 | Sky defender | Shoot drops at falling rocks | 4 | 3 | 4 | 4 | 4 | 4 | 2 | 25 |
| 14 | Air hockey | Push a puck past a friend | 4 | 4 | 3 | 4 | 3 | 3 | 2 | 23 |
| 15 | Bowling | Aim and roll at pins | 3 | 4 | 3 | 3 | 5 | 4 | 3 | 25 |
| 16 | Jigsaw | Drag pieces into a picture | 3 | 5 | 2 | 3 | 4 | 5 | 4 | 26 |
| 17 | Drawing challenge | Trace a shape within its lines | 3 | 4 | 2 | 2 | 4 | 4 | 4 | 23 |
| 18 | Turnul (tower stacker) | A plank slides in, one tap drops it, the overhang is sawn off | 5 | 5 | 4 | 5 | 5 | 4 | 3 | 31 |
| 19 | Baia (friend care) | Sponge, rinse, dry, brush and feed a friend | 4 | 5 | 3 | 4 | 5 | 5 | 3 | 29 |
| 20 | Cămara (sorting) | Put each thing in the container its sign asks for | 4 | 5 | 4 | 4 | 5 | 4 | 5 | 31 |
| 21 | Shape puzzle | Fit the pieces of a picture into their outlines | 3 | 5 | 3 | 3 | 5 | 5 | 4 | 28 |
| 22 | Counting | Count the things, choose the number | 3 | 5 | 4 | 3 | 5 | 3 | 5 | 28 |
| 23 | Isteții (quiz) | Rounds of questions with four answers, a line of explanation after each | 4 | 4 | 4 | 4 | 5 | 3 | 5 | 29 |
| 24 | Eroii Poienii (hero team adventure) | Place a team, the match plays itself, release specials, grow the team | 5 | 3 | 1 | 5 | 4 | 5 | 3 | 26 |
| 25 | Poteca Stropilor (action roguelike) | Move to dodge, stand still to spray, choose a skill after each room | 5 | 3 | 2 | 5 | 4 | 5 | 2 | 26 |
| 26 | Turnirul (tournament RPG) | Turn-based duel on a log: pick a move with its chance shown; stats, gear, leagues | 4 | 4 | 2 | 4 | 5 | 4 | 4 | 27 |
| 27 | Paznicii Cerului (sky shooter) | Waves in formations, gifts that grow the beam, bosses, a hangar | 5 | 4 | 2 | 5 | 4 | 5 | 2 | 27 |

Row 18 was suggested by the product owner on 2026-12-22, with a published stacking game as the reference for the
form (a moving piece, one tap, the overhang trimmed, a tower that can lean too far). It ranks with the first games
and is built with the first batch; only the form is taken, and the name, cast, story and levels are Poiana's own.

Rows 19 to 22 come from a second reference the product owner gave the same day: a bundle of activities for the
youngest (sorting by size and colour into containers, picture puzzles, counting, looking after a pet). The
collection had nothing for a three-year-old that cannot be lost, so two of the four are built with the first batch
(the care game and the sorting game); counting followed as Câte sunt? (D-202) and the shape puzzle as Bucățele
(D-203), which takes the place of the jigsaw in row 16. As everywhere, only the forms are taken. The reference sells a subscription;
nothing here is sold.

Rows 23 to 27 were asked for by the product owner on 2026-12-22. Row 23 is a quiz with levels, score and
progress. Rows 24 to 27 are large games, each pointed at a published game for its form: a hero-collecting idle
RPG, an action roguelike, a gladiator RPG with items and levels, and a formation shooter. The request was for games
as complex as those. What is built is the form of each as an original, complete game for ages 7–10: a campaign of
80 to 96 stages on the game's path, characters or gear to grow, a shop, all art drawn in code, and a save of its own
(D-194). What is deliberately not taken, because the first brief rules it out or because it has no place in a
children's app: purchases and premium currencies, random draws for a price (both references' store pages list loot
boxes), energy timers and rewards for coming back at set times, online play, chat and rankings against others, and
violence (rivals are cheered up, washed or nudged into a pond, never hurt). They are also not the size of products
that studios have run and extended for years; each is sized to be finished and tested.

Already in the app before this backlog (D-133 to D-166), and so not listed: a snake, a lane-change road, a two-thruster
rocket, a hill climb, a jet car, a one-button flyer, memory pairs, a three-lane runner, a block puzzle, a colour sort.
From the first list, „racing”, „flappy”, „snake”, „memory match”, „endless runner”, „block puzzle” and „colour sort”
are those games.

## Status

| Game | Folder | Category | Learning path | Infinite mode | Graphics | Audio | Phone | Tablet | Desktop | Performance | QA | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Zidul (The Wall) | `games/bricks` | Arcade | 24 walls | 3 difficulties, generated walls | Done | Done | Upright best; sideways small | Yes | Yes | Fixed step, pooled sparks | Unit and browser checks pass; full gate passes | Completed |
| Cârtițele (The Moles) | `games/moles` | Arcade, reflex | 24 rounds | 3 difficulties | Done | Done | Yes (burrows ≥ 64 px) | Yes | Yes | Fixed step; one clip per open burrow | 134 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Culesul (The Harvest) | `games/catch` | Arcade | 24 harvests | 3 difficulties, waves | Done | Done | Yes | Yes | Yes | Fixed step, pooled sparks | 79 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Livada (The Orchard) | `games/match` | Puzzle, match three | 24 crates | 3 difficulties, a basket of moves | Done | Done | Yes (cells about 52 px upright; 39–44 px sideways) | Yes | Yes | Steps only while pieces move; cached sprites | 84 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Turnul (The Tower) | `games/stack` | Arcade, one button | 24 towers | 3 difficulties, landings every 10 floors | Done | Done | Yes | Yes | Yes | Fixed step, pooled offcuts | 74 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Bulele (Bubbles) | `games/bubbles` | Puzzle, aiming | 24 ponds | 3 difficulties | Done | Done | Yes upright; bubbles 22 px sideways | Yes | Yes | Path traced once per aim; pooled sparks | 101 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Baia (Bath Time) | `games/care` | Care, ages 3–6 | 64 baths in 8 units | None (levels only, D-193) | Done | Done | Yes (tray keys about 87 px) | Yes | Yes | Draws on change and while rubbing | 68 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Cămara (The Pantry) | `games/tidy` | Sorting, ages 3–6 | 64 rounds in 8 units | None (levels only, D-193) | Done | Done | Yes (places ≥ 64 px) | Yes | Yes | Draws on change and while things move | 123 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Isteții (Bright Sparks) | `games/quiz` | Quiz, ages 7–10 | 96 rounds in 12 units | None (levels only, D-193) | Done | Done | Yes (answers 64 px tall, full width on a phone) | Yes | Yes | No game loop: the page changes only on an answer | 81 tests; every question read by the lead; builder's and lead's browser checks pass; full gate passes | Completed |
| Paznicii Cerului (Sky Guardians) | `games/guardians` | Shooter, large | 96 stages in 12 skies | 3 difficulties, a big cloud every 10th wave | Done | Done | Yes (drag anywhere; the field lies on its side on a phone held sideways) | Yes | Yes | Fixed step; later art and the hangar fetched when needed; first chunk 64.3 kB | 172 tests; builder's and lead's browser checks pass; games' end-to-end run passes; full gate passes | Completed |
| Turnirul (The Tournament) | `games/arena` | Turn-based RPG, large | 96 matches in 12 leagues | None (levels only, D-193) | Done | Done (controller covered by a unit test with a fake pad) | Yes (move keys at least 64 px tall) | Yes | Yes | Draws on change and during a move's short animation; first chunk 62.8 kB | 72 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Poteca Stropilor (Splash Trail) | `games/splash` | Action roguelike, large | 80 trails in 10 places | Done (the long trail, three paces) | Done | Done (controller covered by unit tests with a fake pad) | Yes (one thumb anywhere; cards are buttons) | Yes | Yes | Fixed step; first chunk 63.8 kB | 87 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Eroii Poienii (Heroes of the Meadow) | `games/heroes` | Hero team adventure, large | 96 stages in 12 lands | Done (the Cloud Tower, three paces) | Done | Done (controller covered by a unit test with a fake pad) | Yes (portraits 64 px, grid cells 56 px) | Yes | Yes | Fixed step; first chunk 67.3 kB | 118 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Bucățele (Bits and Pieces) | `games/pieces` | Puzzle (shapes), ages 3–6, gentle | 64 levels in 8 units | None (levels only, D-193) | Done | Done (controller covered by a unit test with a fake pad) | Yes (places to touch at least 64 px; drag or tap-tap) | Yes | Yes | DOM and SVG, no frame loop; chunk 40.6 kB | 63 tests; browser checks at six sizes pass; full gate passes | Completed |
| Câte sunt? (How Many?) | `games/howmany` | Maths (counting), ages 3–6, gentle | 64 levels in 8 units | None (levels only, D-193) | Done | Done (controller covered by a unit test with a fake pad) | Yes (keys at least 64 px; drag or tap-tap) | Yes | Yes | DOM and SVG, no frame loop; chunk 42.2 kB | 196 tests; builder's and lead's browser checks pass; full gate passes | Completed |
| Trosc! (Snap!) | `games/snap` | Hand and eye, ages 3–10 | 64 levels in 8 places | Done (three paces, no clock) | Done | Done, not listened to (controller tried with a fake pad) | Yes (pull anywhere; one key under the thumb) | Yes | Yes | Fixed step; pictures and voices in packs; chunk 67.8 kB | 582 tests; two outside reviews, the lead's browser checks pass; full gate passes | Completed |
| Cuvințel (Pebble Words) | `games/words` | Reading and spelling, ages 5–10 | 64 levels in 8 places | Done (three paces, no clock) | Done | Done, not listened to (controller tried with a fake pad) | Yes (draw, tap or type; stones at least 44 px to a tap) | Yes | Yes | Fixed step; words and pictures in packs; chunk 55 kB | 104 tests; builder's browser checks | Testing |

**The full gate** (2026-12-23, after the sixth round, D-209, on a clean checkout of 1314258): lint and types clean; 3,206 unit tests pass; the first
load is 259.5 kB of 265 and every game's chunk is within 70 kB; the browser suite has 347 passes and no failures.
Of its 784 skipped entries, 616 are tests that run on one of the three screen sizes by design and did run there; the
other 168 are 56 tests of accounts, billing and schools (at three sizes), which need the server and were not run.
During play, all 15 games held 60 frames a second at 1280×800 in Chromium (the four large action and team games
measured again after the polish, on phone sizes too). The places given later to the chapters of
Autostrada, Bolidul and Goana (D-205) were measured at the same size and hold about 60 too. A result panel coming in can drop to about 30. With the
processor slowed four times they fall to 19–54, on a machine that draws without a graphics chip, so how they run on a cheap tablet is not known.

**How steep the levels are** (D-206 to D-208) was looked at with two simulated children, not with real ones. With the bumps now forgiven from
the start, the small one wins 38–96% of Bolidul's levels at the first try, 33–100% of Norișor's and 38–100% of Șarpele's (24 tries each);
the older one 92–100% of all of them. The help after two losses comes on top.

**How long an endless run lasts** (D-208) for the same small child at the calm pace: about a minute in Șarpele, a minute and a half to two in Bolidul
and Norișor, two or more in Livada and two and a half or more in the nine others measured (the runs were stopped at four minutes); in Peticele, which has no clock, it
places about 137 patches (the older one 371) before the plot is full, since calm there comes to an end too (D-211). The large games were measured later (D-210), the middle run in seconds at the calm, classic and
turbo pace: Paznicii 200, 100 and 65; Poteca Stropilor 146, 64 and 51; Eroii 242, 241 and 210.

**Being stuck in the large games** (D-210): a simulated child who never opens the camp used to lose most of Turnirul even after 15 tries a match.
With the gear now lent after losses it needs on average at most about 5 tries a match there, 4 a trail in Poteca Stropilor and 6 a stage in Paznicii;
on five late stages of Paznicii the unluckiest runs still need 10 to 12.

**How loud the games are** (D-207) was measured in the browser over 24 seconds of play each: no game clips (the highest peak is 0.39
of 1), and their loud moments lie within a factor of about 2.3 of each other. Nobody has listened to them. All cues now share one ceiling and lie where a phone's
loudspeaker can play them (D-211).

**What „Completed” does not say**: that a game was tried with children, on a real phone or tablet, with a physical
controller or with a screen reader, or that anyone has listened to its sound. None of that has been done yet, for any
of them. Each game's „Known issues” still stand.

**How the work is paced** (the product owner, 2026-12-22): one or two games at a time, each reviewed, checked in a
browser and committed before the next starts. All the games planned here are built.

Also asked for, not a game: on-screen keys over the picture on phones and tablets. Explored and built where it helps
(D-195; the section near the end).

## Zidul (The Wall) — D-184

- **Category**: arcade, ages 3–10. **Folder**: `apps/web/src/games/bricks`. **Id**: `zidul`.
- **References**: the brick-breaker form; writing on what makes it fun (steering by where the ball lands, the ball
  behind the wall, early power-ups) and what makes it a chore (the last block).
- **Core mechanics**: the ball leaves towards the side of the paddle it lands on; blocks broken in a row are a combo
  to ×5; tough blocks (two hits), stones (never), gifts (wide paddle, three balls, slow ball, net), golden blocks
  (a coin to catch); in unit 3 the wall comes down a row at a time.
- **Learning path**: 24 walls. Unit 1 the paddle, aiming, tough blocks, gifts, combos, coins; unit 2 stones and the
  gifts that help round them; unit 3 sinking walls. The bot three-stars all of them.
- **Infinite mode**: generated, mirrored walls, one after another; the ball starts faster each wall; an extra ball
  every third wall; turbo's walls sink. Boosts: shield (net), slow, double, one more chance.
- **Rewards**: stars per level; four paddles that open at 0, 12, 30 and 54 stars.
- **Controls**: finger or mouse (the paddle goes where the pointer is), arrows or A/D, a controller's stick or cross;
  tap, Space, Enter or the controller's A serves; the ball also serves itself after a second.
- **Compatibility**: phone upright (the field high, a thumb's meadow under it), tablet, desktop. On a phone held
  sideways the field is small (about 270 px wide): playable, not recommended.
- **Performance**: 60 steps a second, drawn at the display's rate with interpolation; sparks and numbers pooled.
- **QA**: 54 engine and level tests, 5 component tests, 3 renderer tests; played in Chromium at 1280×800, 390×844 and
  844×390 with the autopilot to a result.
- **Known issues**: none open.

## Culesul (The Harvest) — D-185

- **Category**: arcade, ages 3–10. **Folder**: `apps/web/src/games/catch`. **Id**: `culesul`.
- **References**: the catch-what-falls form.
- **Core mechanics**: a basket under falling fruit; a landing shadow for each; golden and rotten fruit; four gifts
  (wide basket, magnet, slow time, umbrella); a multiplier to ×5; wind in units 2 and 3.
- **Learning path**: 24 harvests. Unit 1 the basket (cannot be lost), unit 2 choosing what to catch (rotten fruit,
  goals by kind, the first harvest by the clock), unit 3 the storm (gusts, rows, zigzags, far pairs). The bot
  three-stars all of them with no mistakes; a basket that never moves wins no clocked level.
- **Infinite mode**: waves that fall faster and denser; mistakes end the run (five in calm, three otherwise).
  Boosts: shield, magnet, slow, one more chance.
- **Rewards**: four baskets at 0, 12, 30 and 54 stars.
- **Controls**: finger or mouse (the basket follows), arrows or A/D, a controller's stick. No on-screen keys.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium at 390×844, 844×390, 1280×800.
- **QA**: 79 tests (engine lines 100% covered). Not done: a real phone, a real controller, listening to the sound.
- **Known issues**: none open.

## Cârtițele (The Moles) — D-186

- **Category**: arcade, reflex and restraint, ages 3–10. **Folder**: `apps/web/src/games/moles`. **Id**: `cartitele`.
- **References**: the tap-what-pops-up form, without the hammer.
- **Core mechanics**: moles rise from burrows after a tell; a tap tickles them down; friends must not be tapped;
  pot, quick, golden and sleepy moles; three gifts; carrots as lives; a multiplier to ×5.
- **Learning path**: 24 rounds by the clock: 2×2 and 3×2 burrows, then 3×3 with friends, then 4×3. The bot
  three-stars all of them.
- **Infinite mode**: waves with calm gaps; carrots grow back with the score; too many friends tapped also ends it.
  Boosts: slow, double, one more chance, a fence.
- **Controls**: tap or click a burrow; a key per burrow (letters by place, digits); arrows and Space; a controller.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium at the three sizes.
- **QA**: 98 tests. Real taps, keys and a stubbed controller were driven by the builder's script.
- **Eased for slow players**: the garden slows down once carrots are lost (units 2 and 3); a slow bot (a second to
  react) wins all 24 rounds and lasts five minutes of calm endless, both asserted. The easing was seen in engine
  tests only, not in a browser.
- **Known issues**: on a phone held sideways the bar leaves out the hearts and the friend, to fit.

## Livada (The Orchard) — D-188

- **Category**: puzzle, ages 7–10. **Folder**: `apps/web/src/games/match`. **Id**: `livada`.
- **References**: the match-three form.
- **Core mechanics**: swap two neighbours to line up three; chains to ×5; line, burst and rainbow pieces and their
  combinations; leaves under cells; little crates; a shuffle when no move is left; a hint after a quiet while.
- **Learning path**: 24 crates counted in moves, no clock. Unit 1 on 6×6 without specials, unit 2 special fruit and
  shaped boards, unit 3 leaves, crates and the rainbow. The bot three-stars all with margin; a random-move player
  wins all of unit 1.
- **Infinite mode**: a basket of 30, 20 or 15 moves that matches of four and chains refill; a harder mix every 1,000
  points. Boosts: moves, quick hints, double, one more chance.
- **Controls**: drag a third of a cell or tap two pieces; arrows or WASD with Space; a controller.
- **Compatibility**: phone upright (cells about 52 px), tablet, desktop. On a phone held sideways the cells are
  39–44 px: playable, small for the two 8-row crates.
- **QA**: 84 tests (engine lines 100% covered); real drags, taps and keys driven by the builder's script.
- **Known issues**: none open. (Unit 3 was measured with the simulated children of D-206: the small one wins 67–100% of
  its crates at the first try.)

## Turnul (The Tower) — D-190

- **Category**: arcade, one button, ages 3–10. **Folder**: `apps/web/src/games/stack`. **Id**: `turnul`.
- **References**: the stacker form; a published stacking game the product owner pointed to, for the form only.
- **Core mechanics**: a sliding plank, one action to drop it, the overhang sawn off, perfect drops that regrow the
  plank, star planks, gifts, sturdy logs and a balance rule, wind.
- **Learning path**: 24 towers. Unit 1 the drop and the middle, unit 2 logs and balance, unit 3 wind and height.
  The bot three-stars all. A simulated unsteady player (0.3 s of timing error) wins every level in at least 85% of
  runs.
- **Infinite mode**: speed rises with height; a landing every ten floors; five tries in calm, three otherwise.
  Boosts: slow, one more chance, double, a rope that catches the first miss.
- **Controls**: one action from a tap, a click, Space, Enter, the down arrow or a controller. Playable with a
  single switch.
- **Compatibility**: phone upright and sideways, tablet, desktop.
- **QA**: 74 tests (engine lines 100% covered); taps, clicks and keys driven by the builder's script.
- **Known issues**: on an upright phone the balance meter lies over the lowest visible floors once the tower fills the
  box (beside the tower on a wide screen).

## Bulele (Bubbles) — D-187

- **Category**: puzzle, aiming, ages 3–10. **Folder**: `apps/web/src/games/bubbles`. **Id**: `bulele`.
- **References**: the bubble-shooter form.
- **Core mechanics**: aim and blow; wall bounces; three of a colour pop and what no longer hangs falls; a waiting
  bubble to swap with; rainbow, stone and splash bubbles; fireflies to free; a multiplier to ×5; ceilings that sink.
- **Learning path**: 24 ponds counted in shots. Unit 1 with the whole path shown, unit 2 tricks and specials with
  the line to the first wall, unit 3 six colours, a short line and sinking ceilings. The bot three-stars all; a
  clumsy bot wins all of unit 1 and over three quarters of units 2 and 3 (asserted on a few seeds).
- **Infinite mode**: a row pushes in after shots that pop nothing; a cleared pond pays and hangs a bigger cluster.
  Boosts: the whole path, two more misses, double, one more chance.
- **Controls**: slide and lift, or tap; mouse; arrows or A/D with Space, S to swap; a controller.
- **Compatibility**: phone upright (bubbles about 38 px), tablet, desktop. On a phone held sideways the field is
  narrow and a bubble is about 22 px across.
- **QA**: 101 tests (engine lines about 99% covered); keys and pointer driven through the screen in jsdom. Real
  touch input in a browser was not driven by a script (the autopilot was).
- **Known issues**: on a phone held sideways a bubble is about 22 px wide (the aim is set by dragging anywhere).

## Baia (Bath Time) — D-191

- **Category**: care, ages 3–6. **Folder**: `apps/web/src/games/care`. **Id**: `baia`.
- **References**: the care-for-a-friend form from games for the youngest; the form only.
- **Core mechanics**: four tools in order (sponge, watering can, towel, brush), spots that turn from mud to foam to
  drops to clean, a treat to pick at the end, soap bubbles, dried mud, hidden spots, a puddle party.
- **Learning path**: 64 baths in 8 units; in units 5–8 every bath is a small story of its own, written by hand (D-212). Gentle: no bath can be
  lost. The bot three-stars all 64; a small-hands player finishes all 64.
- **Infinite mode**: none, by design (D-193): one long path instead.
- **Controls**: tap a tool and rub or tap the spots, or drag the tool from the tray; keys 1–4, arrows, Space; a
  controller.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium at the three sizes.
- **QA**: 68 tests (engine lines 100% covered); real touch, mouse and keyboard driven to a result by the builder.
- **Known issues**: on a 320 px wide phone the tray keys are about 68 px.

## Cămara (The Pantry) — D-192

- **Category**: sorting and early logic, ages 3–6. **Folder**: `apps/web/src/games/tidy`. **Id**: `camara`.
- **References**: sorting by colour and size from games for the youngest; the form only.
- **Core mechanics**: things into containers by the rule on a picture label (colour, shape, size, kind, two
  attributes, a count, the odd one out); a table, and a moving shelf from unit 3; golden things; a row multiplier.
- **Learning path**: 64 rounds in 8 units; in units 5–8 every level has an idea of its own, written by hand (D-212). Gentle: no round can be
  lost. The bot three-stars all 64; a small-hands player finishes all 64.
- **Infinite mode**: none, by design (D-193).
- **Controls**: drag, or tap a thing and then a container; arrows, Space and 1–4; a controller.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium at the three sizes.
- **QA**: 123 tests (lines 95.8% covered); real mouse, touch and keyboard driven by the builder's scripts.
- **Known issues**: the longest shelf levels take the bot about a minute and a half. Ordering small to big exists as sorting into
  containers that stand in order, not as lining things up.


## Isteții (Bright Sparks) — D-196

- **Category**: quiz, ages 7–10 (the child reads the questions). **Folder**: `apps/web/src/games/quiz`. **Id**: `istetii`.
- **References**: quiz shows and trivia apps in general; the form only (four answers, two helps). No names, looks,
  sounds or questions taken from any of them.
- **Core mechanics**: seven questions a round (ten in a unit's last), four answers, no clock; a streak multiplier to
  ×5; two helps a round (remove two wrong answers; a friend's opinion, right four times in five and said so); one
  sentence of explanation after each answer; the missed ones again before the result.
- **Learning path**: 96 rounds in 12 units: numbers to 10, animals, shapes and patterns, plants and seasons, adding
  and taking away, the body and the senses, words and letters, weather and water, time and measures, the sky and the
  Earth, multiplying and sharing, the big mix. Won with 5 of 7 (7 of 10); not gentle. The bot three-stars all 96 in
  both languages; a player who errs one time in three finishes every round, won or not.
- **Infinite mode**: none, by design (D-193).
- **Questions**: 26 makers that work the answer out, and 402 hand-written facts per language (same ids in both).
  The lead read every line of both banks and of the word lists on 2026-12-22 and changed four things: a river
  question whose wording echoed a wrong answer, two grammar slips, and opposites that could offer a near miss
  („noapte” against „lumină”, „jos” against „înalt”).
- **Controls**: tap or click; 1–4 or A–D, 5 and 6 for the helps, arrows and Enter; a controller.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium; the builder also drove it at
  320×568, 568×320, 667×375 and 768×1024, in English and in the dark theme.
- **QA**: 81 tests (round, makers, bank shape, levels, pictures, the board); real taps and keys by the builder's
  scripts.
- **Known issues**: at 320×568 upright a question with long answers or a picture still scrolls (a fade is the cue).
  First-letter questions rely on the child naming the drawing as meant. Seasons and day length are told for the
  temperate zone, as taught in Romania. Not tried with a real screen reader or a real controller.

## Paznicii Cerului (Sky Guardians) — D-200

- **Category**: arcade shooter, large, ages 6–10. **Folder**: `apps/web/src/games/guardians`. **Id**: `paznicii`.
- **References**: wave shooters with formations, power gifts and bosses; the form only. The rocket, the clouds, the
  pilots, the names, the sounds and every stage are this product's own.
- **Core mechanics**: the rocket fires by itself; clouds come in waves, settle in formations and swoop along dotted
  paths; five beams with power 1–10; gifts (shield, magnet, snow globe, double points); a sun flash recharged by
  raindrops; a combo to ×5; shooting stars, a raindrop flock, a gap and wind as twists. A bump costs one shield
  bubble and one power level; the game eases from the second bump.
- **Learning path**: 96 stages in 12 skies; sky 1 teaches one thing a stage; each later sky brings two new clouds
  and ends on a big cloud (12 of them, with told moves). The bot three-stars all 96; a careless player always
  finishes; a slow player (one reaction a second) wins every stage with one to three stars.
- **Infinite mode**: calm, classic, turbo; waves from all skies at a rising pace, a big cloud every tenth wave.
- **Progression**: raindrops, earned only in flight, are the one coin. The hangar sells 5 parts × 5 steps at
  60 / 150 / 350 / 700 / 1300, every price shown first; 4 rockets and 4 pilots open at stated stages, 6 paints with
  stars. One save (D-194). No chance, no timers, nothing bought with money.
- **Controls**: mouse (the rocket follows, click for the flash); touch (drag anywhere, tap to send, a see-through
  key for the flash that the field ends above); arrows or WASD and Space; a controller.
- **Compatibility**: phone upright, tablet and desktop seen in Chromium. Sideways on a phone the fixed tall field is
  about 240 px wide and the rocket about 15 px: playable, but upright is the phone layout, and the start panel says
  so in one line when the phone is held sideways.
- **QA**: 172 tests (engine lines 99.8% covered); a simulated campaign checks the economy from stage 1 to 96; real
  mouse, keys and touch driven by the builder's scripts; late big clouds won at three sizes with a seeded save.
- **Known issues**: on the smallest phones held sideways (568×320) the rocket is about 24 px high, and long names of big
  clouds are cut in the bar there. The balance is measured by simulated players only. Not tried on real devices or with
  a real controller; sound not listened to.

## Turnirul (The Tournament) — D-199

- **Category**: turn-based contest with a champion to grow, large, ages 7–10. **Folder**: `apps/web/src/games/arena`.
  **Id**: `turnirul`.
- **References**: arena duel games with stats, gear and leagues; the form only. The sport (foam tubes on a log over a
  pond), the animals, the rivals, the gear and every name are this product's own; nobody is hurt.
- **Core mechanics**: nine spots on a log; one of nine moves a turn (step, back, hop, tap, push, shove, brace, cheer,
  rest), each showing its true chance and its cost in breath; balance in three bands changes how far a nudge moves
  you; a nudge that takes the last breath of a wobbling contestant makes it wave the white flag, and a key that would
  end the match says so; rivals with four manners; twelve champions, each with a signature move drawn in its own way.
- **Learning path**: 96 matches in 12 leagues; league 1 opens one idea a match. Stars: win; balance never under a
  third; within par turns. The bot three-stars all 96 within two tries; a careless player wins every match within
  four tries, and every match of leagues 1–2 with at least one star.
- **Infinite mode**: none, by design (D-193).
- **Progression**: a champion of one's own (12 animals, 6 coats, 4 patterns, 256 nicknames from two lists, nothing
  typed); 6 stats, 3 points a level to level 40; 48 gear items in 6 slots at 30–1,150 coins, the shelf opening by
  league and level; 13 hats at 100–1,000 coins, for looks only. One save (D-194). No chance in the shop, no timers, nothing bought with money.
- **Controls**: tap or click the move keys; digits 1–9, arrows and Enter; a controller (unit-tested with a fake pad,
  not tried with a real one).
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium; the builder also checked
  667×375 and 568×320, dark, contrast and reduced motion.
- **QA**: 72 tests (shown chance against drawn chance, rivals always legal, save read with garbage, a simulated
  road through all 96 matches); real taps and keys by the builder's scripts; a lost match seen.
- **Match length**: every match lasts at most twice its par and twenty turns more, each (40 to 58, D-211), shown from the start
  and announced with three turns and one turn left; then the referee calls it for whoever stands farther forward
  (then more balance, then the child). A win by the call earns one star.
- **Known issues**: on phones the two stand a little outward of their spots (the coloured pads show the true ones); at
  320×568 they are about 95 px tall and the callouts are left out (the line above the keys says the same); at 568×320
  the longest lines are cut short. Not tried on real devices, with a real controller or a screen reader; sound not
  listened to.

## Trosc! (Snap!) — D-215

- **Category**: a game of the hand and the eye, ages 3–10. **Folder**: `apps/web/src/games/snap`. **Id**: `trosc`.
- **References**: store games where a thing is bent until it breaks; the form only. The goods, their break faces, the
  friends, the places and every name are this product's own. What is snapped is shared or used: food, twigs, ice,
  clay; no glass, blades, tools or anything alive.
- **Core mechanics**: pull an end, or push, until the thing gives at its line; every thing answers before it goes
  (creak, fibres, the mark). Ten rules, each with a sign, a word and a sound: plainly, briskly, gently, hold at
  the mark, several lines in turn, push when the light is over the line, to and fro, right through at one go, a
  bundle that goes stick by stick in one long pull, together with a friend who pulls the other end. Lines come with
  dots, with dots to remember, with none (any end), or with a piece a friend asks for by its length. Two tables in
  units 5 and 8 count no slips at all. Later
  the child also chooses which thing to snap first. A slip drops crumbs; a level
  forgives a few; a good that slipped is gentler the next time.
- **Learning path**: 64 levels in 8 places (the meadow, the wood, the garden, winter, the nest, the night, the
  workshop, the feasts), each with its own table, a friend who asks and a picture that fills. One idea a level, then
  mixes, then a feast with a giant. Stars: finishing, so many in a row at the first try, few slips.
- **Infinite mode**: calm, classic, turbo: orders of seven; three spoiled ones end it. No clock. Boosts from the shop.
- **Counters**: food is only what was eaten, a combo is lines in a row at the first try; no length, no powers.
- **Loading**: each place's pictures and voices are packs of their own, fetched behind the start panel; without them
  (no connection) a level is played plainer, with the same rules and signs.
- **Controls**: one finger, two fingers, a mouse; one key (tap or hold); arrows; a controller's stick, cross, triggers
  and A; a key left down stops nothing by itself, the child lets go at the mark (unit-tested and tried in Chromium with a fake pad).
- **Difficulty**: `engine/fair.test.ts` has simulated children (`child.ts`) play every level: an average one wins at least
  55 in 100, a small one with all the help at least 75.
- **Known issues**: difficulty is measured by simulated players, not children. Not tried on real devices, with a real
  controller or a screen reader; sound not listened to.

## Bucățele (Bits and Pieces) — D-203

- **Category**: shape puzzle for ages 3–6, gentle. **Folder**: `apps/web/src/games/pieces`. **Id**: `bucatele`.
- **References**: picture puzzles in bundles for the youngest, and tangrams; the forms only. The 64 pictures are drawn
  for this product, in code.
- **Core mechanics**: drag a piece from the tray onto its outline, or tap it and tap the outline; it snaps from half
  its own size away; a tap on the piece taken, or its round key, turns it a quarter. A wrong place sends it back and
  says what to look for; the outline glows after two wrong tries, a hand shows the way after three.
- **Learning path**: 64 pictures in 8 units: circle, square, triangle; more shapes; by shape alone; big and small;
  turned pieces; nearly the same; shadows; tangrams. Two to eight pieces; the last level of a unit is a larger
  picture. Stars: finishing, few wrong tries, nearly all at the first try.
- **Infinite mode**: none, by design (D-193); no level can be lost, no clock, no lives.
- **Controls**: drag; tap-tap; arrows or Tab, Enter/Space, R or T to turn; a controller (cross, A, B to turn;
  unit-tested with a fake pad).
- **Compatibility**: played to the end with real taps and drags in Chromium at 390×844, 844×390, 667×375, 568×320,
  320×568 and 1280×800; light and dark, Romanian and English.
- **QA**: 63 tests (every picture sound, every level solvable by a bot with three stars, layout of all 64 levels at six
  sizes, a tap in the middle of every outline counts for it, drag, tap-tap, turning, keys, fake pad, glow and hand).
  All 64 finished pictures were looked at on one sheet. Faults found in the browser and mended: upright long pieces
  were drawn squeezed, a finished shadow picture kept its shadow on top, and overlapping places to touch on the
  smallest phones took a tap for the neighbour.
- **Known issues**: on phones held sideways the smallest pieces are drawn 59–62 px, on a 320×568 phone 43 px (the
  place to touch stays 64 px). The lines are read aloud only where the device has a Romanian or
  English voice of its own (D-207); elsewhere a child who cannot read relies on the outlines, the glow and the hand. Not tried with children, on real devices or with a screen reader; sound not listened to.

## Câte sunt? (How Many?) — D-202

- **Category**: maths (counting) for ages 3–6, gentle. **Folder**: `apps/web/src/games/howmany`. **Id**: `catesunt`.
- **References**: counting activities in bundles for the youngest; the forms only. Pictures, friends and levels are
  this product's own. The first maths game for this age in the collection.
- **Core mechanics**: eight kinds of task (tap to count, how many, give me N, more or fewer, one more / one less,
  what comes next, ten-frames, together); every number is a digit with its dots; the first task of each kind is
  shown; a wrong try costs nothing and is answered by counting aloud or pairing with dots; a missed task returns
  two tasks later in an easier arrangement, once.
- **Learning path**: 64 levels in 8 units: 1–3, 1–5, more and fewer, 1–7, the box of ten, together, 10–15, to 20.
  The last level of a unit is a party of what it taught. Stars: finishing, few wrong tries, nearly all at the
  first try. A bot three-stars every level; a careless bot (first wrong, then right) finishes every level.
- **Infinite mode**: none, by design (D-193); no level can be lost, no clock, no lives.
- **Controls**: tap; drag or tap-tap for the basket; arrows, Tab, Enter/Space, digits; a controller (unit-tested
  with a fake pad). One hand or a whiteboard pen is enough.
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium; the builder also checked
  667×375, 568×320, 320×568, dark and English. Smallest key 72 px at 390×844 and 844×390, 67 px at 320×568.
- **QA**: 196 tests (all 64 levels solvable and in range, same seed same level, cards never repeat and hold the
  answer, the easier repeat, both bots, wrong-then-right, keys, drag, fake pad).
- **Known issues**: at 568×320 the things in a comparison of 15–20 are small (24–32 px; they are looked at, not
  tapped). Where sizes vary, a small thing can be very small beside a big one. Numbers 11–20 are counted in boxes of
  ten, never tapped one by one. The lines are read aloud only where the device has a Romanian or
  English voice of its own (D-207); elsewhere a child who cannot read relies on the picture, the dots and a grown-up. Not tried with children, on real devices or with a screen reader; sound not listened to.

## Eroii Poienii (Heroes of the Meadow) — D-197

- **Category**: hero-team adventure, large, ages 7–10. **Folder**: `apps/web/src/games/heroes`. **Id**: `eroii`.
- **References**: idle hero-team RPGs; the form only (place a team, the match plays itself, release specials,
  grow the team). The heroes, the Grumps, the lands, the gear and every name are this product's own. The genre's
  way of obtaining heroes (chance draws, stamina, daily rewards, earnings while away) is deliberately not taken.
- **Core mechanics**: a 3×3 grid for up to five heroes; a fixed-step match that plays by itself; a spark meter per
  hero and a special released by the player (or by the auto switch); four families in a wheel (+25%), team
  bonuses; a clock shown from the start caps every match; stars for winning, nobody having to sit down, and a
  measured par time. Timing counts: a boss's told move (and one ordinary Grump's a stage from land 2) is halved by a
  Guard's shield, cancelled by a Trickster's dazzle, or mended better by a Helper right after it („Bine prins!”);
  a special released into nothing does half; the portrait says „Acum!” one second into a good moment. The auto
  switch never catches on purpose. Each try not won makes that stage 15% gentler, up to
  75%, and the road itself lifts the team: at least three levels for every land cleared, whatever was bought.
- **Learning path**: 96 stages in 12 lands, each land with a new kind of Grump and a boss with a told pattern. The
  sharp bot three-stars the road from an empty save; a careless player who spends in the camp has a star on every
  stage.
- **Infinite mode**: the Cloud Tower (calm, classic, turbo): pep carries from floor to floor, every fifth floor
  rests the team.
- **Progression**: 20 heroes (three at the start, one after each of the first ten bosses, an open choice of three
  every twelve stars; the roster shows what brings each); one shared team level to 60; friendship stars from
  badges that named stages give; gear in five role slots, five tiers; twelve talents. One save (D-194).
- **Controls**: drag or tap-tap to place, tap a glowing portrait; arrows, Enter, 1–5, B, A, S; a controller
  (unit-tested with a fake pad, not tried with a real one).
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium; the builder also checked
  667×375, 568×320, 375×667 and 320×568, dark, and English. Heroes about 49 px tall at 390×844 and 50 px at
  844×390; portraits 64 px.
- **QA**: 118 tests (engine, generated stages, save, a simulated campaign, renderer, a scan of every text for
  money, chance-draw, stamina and daily words, UI with camp and fake pad).
- **Sharp against careless** (simulated, stars of 288): sharp 288; careless on auto 239 with the same team, 228
  with its own (before the timing work both had 288). On the 38 stages that ask for the moments: 111 of 111
  against 66 of 111. A careless player still wins every stage within two retries.
- **Known issues**: on small phones the bench of waiting heroes scrolls once many have joined. The balance is
  measured by simulated players only (also with rivals 10% and 20% stronger). Not tried on real devices, with a real
  controller or a screen reader; sound not listened to.

## Poteca Stropilor (Splash Trail) — D-198

- **Category**: action game of rooms with chosen skills, large, ages 7–10. **Folder**: `apps/web/src/games/splash`.
  **Id**: `stropii`.
- **References**: action roguelikes where the hero acts only while standing; the form only. The Mudlings, the
  heroes, the skills, the gear and every name are this product's own; things are washed, never hurt.
- **Core mechanics**: walk to dodge, stand to spray; told moves (pose, mark, ring/line/lane); one shine per splat;
  a bar that fills from washing and then offers three open skill cards; 4–6 rooms a trail at first; a big Mudling with 2–3
  patterns at the end of each place.
- **Learning path**: 80 trails in 10 places; each of 20 Mudling kinds arrives alone with a one-line tip; the trails
  between have rooms and two or three kinds of their own, some with rows, puddles, mud or a choice of two gifts (D-212); skills
  start at trail 4. The sharp bot finishes all 80 at the first try; a slow, wobbly player finishes 80 of 80. A trail
  lost begins gentler the next time (a soap bubble, more shine and water, slower Mudlings; two steps at most).
- **Infinite mode**: the long trail (calm, classic, turbo): a skill every second room, a big Mudling every tenth.
- **Progression**: 4 heroes opened by progress; 17 gear items in 4 slots (10 are stated rewards of named trails, 3
  in the shop at shown prices); slot tiers and 16 talents paid with gathered drops. One save (D-194). No random
  drops, no second currency, no timers.
- **Controls**: one finger anywhere (a see-through stick under the thumb); held mouse; arrows or WASD; 1–4 or
  Tab+Enter take a card; a controller (unit-tested with a fake pad, not tried with a real one).
- **Compatibility**: phone upright and sideways, tablet, desktop, seen in Chromium; the builder also checked
  667×375, 568×320 and 320×568, dark and reduced motion. A trail started on a wide screen gets its rooms turned a
  quarter (12×10 for 10×12, the gate on the right), and on a phone held sideways long, low rooms (16×8), decided once
  per trail: the whole room shows (at 844×390 tiles of 40 px, a hero of 48 px; at 1280×800 tiles of 63 px).
- **QA**: 87 tests (engine, generated trails, save, renderer, UI and camp, two simulated campaigns); real touch,
  mouse and key input by the builder's scripts; an idle player's kind loss seen.
- **Known issues**: on the smallest phones (568×320, 320×568) the hero is 36–42 px tall. A phone turned in the middle
  of a trail keeps its rooms, which may then scroll. The later trails of the third place are hard at the first try for
  a simulated clumsy player who never opens the camp (eased in D-207: 40% on average at once, 80% after one loss, 96% after two;
  its boss trail 17% at once). Difficulty is measured
  by simulated players, not children. Not tried on real devices, with a real controller or a screen reader; sound not
  listened to.

## On-screen keys over the board — D-195 (an exploration, not a game)

- **Asked**: keys over the game on phone and tablet, see-through, for a bigger play area, never over what is played.
- **Built**: an opt-in in the kit (`controlsAt="over"`, `TouchPad over`, `kit/overKeys.ts`). A game takes the keys
  only where its play fits between them and gains by it; elsewhere nothing changes.
- **Adopted**: the Highway (three-lane roads on upright phones: board +14%; all roads on upright tablets: lanes +8%)
  and the Dash (upright tablets: lanes +11.5%).
- **Not adopted**: Snake (the keys came within a thumb of cells in play and lay over the hedge) and the Baskets (no
  gain). Nothing gains on a screen held sideways.
- **Found on the way**: Snake counted twice the room its keys take; with the real measure its field stands upright
  on an 820×1180 tablet (cells +18%) and in endless on a 360×640 phone (+22%). No measured size got smaller.
- **QA**: 619 tests in the kit and the four games' folders; key rectangles measured against the playable rectangle
  at six sizes, light and dark. **Not done**: real devices, a notch's safe-area insets, a retry at 360×640 in the
  browser. Resting keys are paler and so a little harder to find; on phones the Highway's look differs between
  three-lane roads (keys over) and wider ones (keys beside).
- **Status**: Testing.
## Cuvințel (Pebble Words) — D-222

- **Category**: reading and spelling, ages 5–10 (the first place for who has just met the letters). **Folder**:
  `apps/web/src/games/words`. **Id**: `cuvintel`. It is row 11 of the ranking, built much larger.
- **References**: letter games as a form (letters make words; a line joins them). No name, board, letter value, tile or
  word list of another game was taken.
- **Core mechanics**: letters lie on stones in a clearing; a line drawn through them, taps or keys make a word, whose
  letters fly to their places in a crossing with pictures for clues. Another good word goes into the jar. In the crate
  stones fall and lie as they come to rest: letters that touch make a word, it hops out and others tumble in.
- **Learning path**: 64 levels in 8 places, one idea a place, then mixes: first words with pictures; words that meet; a
  letter that is missing; any words you like, with a golden letter; syllables; families; a friend's sentence that lacks
  a word; mirrors and ladders. A level in the crate in every place, with an aim (letters let out, stones lowered so
  that a friend climbs out, golden letters, long words, animals). From the third place a level is two to five short boards.
- **Stars**: finishing; words for the jar, or the light bulb pressed little or not at all; few tries that found nothing.
- **Pictures**: a touched picture tells what it is (in the first place its first letter too) and costs nothing; the bulb
  then helps with that word. A found word shows its picture, whatever its form, where there is a drawing of it (D-227).
- **Losing**: leaves fall for tries that found nothing, from the fourth place on a level can be lost; no leaf falls
  while a friend helps, nor after two misses in a row. A friend points by itself after a quiet while (9 s in the first
  place, 26 s in the last), a letter at a time; on the last leaf it comes soon.
- **Infinite mode**: calm, classic, turbo: a sack of letters, ending when it is empty; longer words bring letters back.
  No boosts: help and shaking are free, and more letters would only make it longer.
- **Words**: `words/ro.ts` and `words/en.ts`, by hand (see D-222); common ones are used in the levels, the others are only
  known when a child finds them. `words.test.ts` and `forms.test.ts` hold them to their letters, to the block list and
  to what the endings may do; `rounds/*.test.ts` play every board of both languages.
- **Making levels**: a plan of words goes through `dev/lay.mts`, which lays the crossing; `engine/rounds.ts` says how a
  round is written.
- **Voice**: the found word and the friend's lines are said by the device's own voice, with the sound on.
- **Known issues**: the word lists were not read by a second native reader; difficulty is measured by simulated
  players, not children. Not tried on real devices, with a real controller or a screen reader; sound not listened to.

