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
(the care game and the sorting game) and two are planned for the next (the shape puzzle, which takes the place of
the jigsaw in row 16, and counting). As everywhere, only the forms are taken. The reference sells a subscription;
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
| Zidul (The Wall) | `games/bricks` | Arcade | 24 walls | 3 difficulties, generated walls | Done | Done | Upright best; sideways small | Yes | Yes | Fixed step, pooled sparks | Unit and browser checks pass; full gate pending | Testing |
| Cârtițele (The Moles) | `games/moles` | Arcade, reflex | 24 rounds | 3 difficulties | Done | Done | Yes (burrows ≥ 64 px) | Yes | Yes | Fixed step; one clip per open burrow | 98 tests; builder's and lead's browser checks pass; full gate pending | Testing |
| Culesul (The Harvest) | `games/catch` | Arcade | 24 harvests | 3 difficulties, waves | Done | Done | Yes | Yes | Yes | Fixed step, pooled sparks | 79 tests; builder's and lead's browser checks pass; full gate pending | Testing |
| Livada (The Orchard) | `games/match` | Puzzle, match three | Being built | Being built | Being built | Not started | — | — | — | — | — | In Development (paused) |
| Turnul (The Tower) | `games/stack` | Arcade, one button | Being built | Being built | Being built | Being built | — | — | — | — | — | In Development (paused) |
| Bulele (Bubbles) | `games/bubbles` | Puzzle, aiming | Being built | Being built | Being built | Not started | — | — | — | — | — | In Development (paused) |
| Baia (Bath Time) | `games/care` | Care, ages 3–6 | 64 levels planned | None (levels only) | Started | Not started | — | — | — | — | — | In Development (paused) |
| Cămara (The Pantry) | `games/tidy` | Sorting, ages 3–6 | 64 levels planned | None (levels only) | Started | Not started | — | — | — | — | — | In Development (paused) |
| Isteții (Bright Sparks) | `games/quiz` | Quiz, ages 7–10 | 96 rounds planned | None (levels only) | — | — | — | — | — | — | — | Planned |
| Paznicii Cerului (Sky Guardians) | `games/guardians` | Shooter, large | 96 stages planned | Planned | — | — | — | — | — | — | — | Planned |
| Turnirul (The Tournament) | `games/arena` | Turn-based RPG, large | 96 matches planned | None (levels only) | — | — | — | — | — | — | — | Planned |
| Poteca Stropilor (Splash Trail) | `games/splash` | Action roguelike, large | 80 stages planned | Planned | — | — | — | — | — | — | — | Planned |
| Eroii Poienii (Heroes of the Meadow) | `games/heroes` | Hero team adventure, large | 96 stages planned | Planned | — | — | — | — | — | — | — | Planned |
| Shape puzzle | — | Puzzle, ages 3–6 | — | None (levels only) | — | — | — | — | — | — | — | Planned |
| Counting | — | Maths, ages 3–6 | — | None (levels only) | — | — | — | — | — | — | — | Planned |

**How the work is paced** (the product owner, 2026-12-22): one or two games at a time, each reviewed, checked in a
browser and committed before the next starts. The first batch had been started all at once; the games marked
„paused” keep what was written and are picked up again in this order: Livada and Turnul, Bulele and Baia, Cămara
and Isteții, then the large games one at a time. A paused game that is already registered opens in the app as it
stands; none of them is listed as done anywhere.

Also planned, not a game: on-screen keys over the picture on phones and tablets (Șarpele, Autostrada, Goana,
Coșurile), where a key never covers something playable and the play area grows; where there is no gain, the keys
stay as they are.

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
- **Known issues**: on a phone held sideways the callout beside the bar is cut at the screen's edge (the kit's bar,
  every new game). A basket left still finishes untimed levels with one star. Par scores of clocked levels are low.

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
- **Known issues**: unit 3 is too hard for a slow player (see D-186), to be eased. On a phone held sideways the
  bar is crowded in the adventure. Burrows 11 and 12 have letters only.

