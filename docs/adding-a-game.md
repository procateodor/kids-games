# Adding a game

How a new game joins the app since the games' kit and registry (D-143). The Highway (`apps/web/src/games/highway`, D-144)
is the shortest complete example; Snake (`games/snake`) is the fullest; the Rocket (`games/rocket`, D-145) shows keys that are held
rather than pressed, and fingers on the board; the Hills (`games/hills`, D-146) show a rigid body with springs, stepped
twice inside each step, and a camera that follows it. The Jet Car (`games/jet`, D-153) is the Highway's shape with the
Rocket's held keys, a friend other than Țup at the wheel, and a road drawn upright on touch screens and on its side on a
desktop. The Little Cloud (`games/cloud`, D-154) is the one-button game: a single action from a key, a tap or a click. Pairs (`games/pairs`, D-163) and The Baskets (`games/sort`, D-166) draw their board as DOM, with real buttons, instead of a canvas; Patches (`games/blocks`, D-164) is the drag-and-drop game; The Dash (`games/runner`, D-165, D-167) is the upright road of the Highway with four actions (two lanes' worth of moves, a jump and a slide) and a pick of who runs. The Wall (`games/bricks`, D-184) is the first game on the kit's session and the model for the games after it. The games are drawn flat in Canvas 2D or DOM: a 3D picture was tried and taken out (D-167). Paths below are inside `apps/web`.

## What a game is

A folder `src/games/<name>/` with:

| Part | What it holds | Rules |
| --- | --- | --- |
| `engine/` | Types, the run's configuration, the levels, the simulation step, scoring, a bot | Pure and seeded: no DOM, no clock, no `Math.random`. It imports `kit/types` and `kit/rng` only. A run is the same for the same seed and inputs. |
| `render/` | A Canvas 2D renderer and its palette | Colours come from `readThemePalette` (kit/palette.ts), so the board follows the brand theme and the night theme. Flat shapes; draw joined shapes as one path (D-142). |
| `ui/` | The play component and its bar, panels and on-screen keys | Built from the kit: `GameStage`, `Hud`, `GameIntro`, `PauseMenu`, `Countdown`, `ResultWon`/`ResultLost`/`ResultEndless`, and the hooks of `kit/run.ts`. |
| `strings.ts` | The game's own words in Romanian and English | Spread `SHELL_STRINGS` (kit/strings.ts) and add the game's own. |
| `count.ts`, `index.ts` | The level count as a plain number, and the `GameModule` | `count.ts` exists so the landing can say the count without loading the levels. |

The play component takes `GameProps` (kit/types.ts) and reports a `GameOutcome` once per run through `onFinish`. The
play screen (`screens/Play`) adds the game's id and hands it to the gamification layer, which keeps the record, the
stars, XP, hearts, quests and the league. `foodEaten`, `maxLength`, `powerUpsUsed` and `maxCombo` feed the quests: fill
the ones that have a meaning in the game and leave the rest out.

Both modes are expected: an adventure of units (the last level of each is its boss) and an endless mode with the
three difficulties `calm`, `classic`, `turbo`.

## The short way: the kit's session (D-183)

The first ten games each wrote out the same play component (phases, a run per attempt, the loop, the bar's refresh,
the pause keys, the result, the boosts, the hearts). Since D-183 the kit carries that, and a new game supplies only
its rules, picture, words and sounds. The Wall (`games/bricks`, D-184) is the reference: its play component is under
250 lines.

| Kit file | What it gives |
| --- | --- |
| `kit/session.ts` | `useGameSession(spec)`: the phases, the fixed-step loop, the bar's readings, the board's description, pause keys, leaving the window, the endless boosts, the hearts, the result, held keys (`held('ArrowLeft')`) and a gamepad (`before(s, pad)`, `onPad`). `useRenderer` keeps a canvas renderer to its box and the theme; `useStill` is reduced motion; `onBoard`, `boardPoint` and `capture` are for fingers on the board. |
| `kit/panels.tsx` | `StandardIntro`, `StandardResult` and `StandardHud` (with `StandardHudState`): the start panel, the result and the bar as most games fill them. `useLook` and `LookPicker`: looks that open with the stars won in the game's adventure (never bought, nothing new stored on the device). |
| `kit/canvas.ts` | `Surface` (the canvas, its pixel ratio and the full-screen margin), `Particles`, `ScorePops`, `Shake`, `slab`, `disc`, `starPath`, easing and `noise`. |
| `kit/cast.ts` | `drawFriend`: the seven friends drawn flat on a canvas, with a face that looks, blinks and cheers. |
| `kit/gamepad.ts` | `readPad` and `padPressed`: the first gamepad's stick, cross and keys. |

A session's `spec` holds: `create(seed)`, `stepMs`, `tick`, `outcome`, `readHud`/`sameHud`/`emptyHud`, `describe`,
`draw`, and optionally `before`, `bot`, `boosts`, `onRun`, `onEvents`, `onKeyDown`, `onPad`, `spaceActs` (Space is the
game's own key) and `freshLevels` (an adventure level is dealt anew on every try). Input is written into the state as
plain values before a step (`aimAt`, `hold`, `serve` in the Wall), so the engine stays pure and a test can play it.
Every game takes a finger, a mouse, the keyboard and a gamepad for the same action where the action allows it.
A game with a play component of its own reads the gamepad with `usePad` (kit/gamepad.ts).

## Registering it

1. **`src/games/registry.ts`**: one entry in `GAMES` (id, slug, names, tag line, search keywords, level count, the
   filters' facets, its host, the two colours of its face, the SEO key) with `load: () => import('./<name>').then((m) => m.<name>Module)`.
   The hub, the search, the landing grid and the routes (`/jocuri/<slug>/`, `/joaca/<slug>/nivel/:id`,
   `/joaca/<slug>/fara-sfarsit/:difficulty`) all read this list. The registry must not import an engine, a level list
   or a renderer: only the count.
2. **`src/design/ui.css`**: `@source '../games/<name>';`. Without it the game's Tailwind classes are not generated and
   its screens render half-styled (D-136).
3. **`src/games/faces/<id>.svg`** (D-278): the game's poster (`games/Face.tsx`), its one picture, on its cards and beside its
   name everywhere. 600 × 200, `viewBox="-200 0 600 200"`, and first of all the ground: one flat colour over the whole
   frame. The face fills the middle square (x 0–200, y 0–200), the only part most places show; what runs off the square's
   side is drawn on to the end of the frame (a wide box shows it), and nothing else stands out there. No foot, no name, no
   corner kept free: those are on the page, under it. Flat pieces of paper, no gradients, words, ids or classes, under
   2 kB gzipped; the entry's `face` holds the ground and the darker tone of the poster's edge. `faces.test.tsx` checks
   what can be checked; read it at 340, 170 and 28 px.
4. **`packages/i18n/src/locales/{ro,en}/shell.json`**: the page's description under `seo`, at most 160 characters.
5. **`scripts/write-static-pages.mjs`**: one line in `GAME_PAGES` (the script is plain Node and cannot read the registry).
6. **`scripts/record-clips.mjs`**: one line in `RUNS`, then `node scripts/record-clips.mjs <id>` (its head says how). It
   records four seconds of the game under its bot, about 40 kB, for the first meeting on the game's page; again when the
   game's look changes. Until there is one the page shows the game's face.

## The endless shop (D-174)

A game offers two to four boosts for its endless runs: `BOOSTS` and `applyBoosts` in its engine (applied before the
first step, changing no seeded content), `boosts` passed to its endless `GameIntro`, and the run started through
`startFromIntro` so the bought boosts are spent. Prices live in `platform/gamification/constants.ts`.

## Tests to write

- `engine/*.test.ts`: the rules, and a test that the bot finishes every level with all three stars (so every level can
  be won) within the time a level should take.
- `ui/<Name>Game.test.tsx`: the start panel, the countdown, pause and resume, the board's description, both languages.
- `src/games/registry.test.ts` checks every entry by itself; update only its list of ids.
- End to end (`e2e/`): the game's page in `a11y.spec.ts`, `overflow.spec.ts` and `untranslated.spec.ts`; in
  `games.spec.ts` a run with `?bot=1` (the dev-tools build lets the bot steer) and the filters' counts.

## Checks

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run size -w @poiana/web` (a game's own chunk has a
70 kB gzip budget, the games' shared kit counted in), and the desktop end-to-end specs above. Add a row to `DECISIONS.md` and a line to `CHANGELOG.md`.

## A game made of levels only (D-193)

Not every game wants an endless run. Where one adds nothing (a puzzle whose levels are the game, a game for the
youngest that should not be lost), leave it out and give the path more levels instead:

- `index.ts` sets no `endless` on the module, and the registry entry's facets say `modes: ['levels']` (the registry's
  test holds the two together). The game's page then shows no endless card and no best score, and the play screen
  only ever shows the game with `mode: 'adventure'`.
- The engine has no `configForEndless`, no `ENDLESS`, no `endlessStars`, and no boosts (the shop is the endless
  run's); the session's spec leaves `boosts` out.
- A lot of levels, shown on the path like any others, so a child keeps scrolling: 64 in eight units of eight is
  the usual size. The first units teach one idea a level, by hand; the later ones are built by a function from a
  few numbers per unit. A level's idea and size are fixed; its details come from the run's seed, so playing it
  again is not the same round twice.
- `gentle: true` on the module says that no level can be lost. Mistakes cost stars only, `outcomeOf` always reports a
  win, and the levels open with no hearts left (the hearts are every game's).
- With 192 stars to win, looks open at 0, 24, 72 and 132.
- A game with looks keeps their small pictures in `Swatch.tsx` beside `looks.ts` and has a line in `src/games/prizes.ts`
  (D-212): its page and the child's collection show them without loading the game.

## A game with a camp: its own save (D-194)

A game with heroes, gear or a shop remembers more than stars. It never writes to the browser's storage itself:

- `useGameSave(gameId, read)` (kit/save.ts) gives the save and a setter. `read(raw: unknown)` is the game's own
  check: it turns whatever was kept (nothing, an old shape, a broken one) into the game's shape with defaults. Declare
  it at the top of a file. The setter takes the whole next save or a function of the one before.
- A save is small, plain data (numbers, words, lists, objects; ids, not whole things), at most 48,000 characters of
  JSON. It lives in the record of the child's play, on the device only, and goes when the progress is deleted.
- What a level gives (coins, a new hero) is added to the save when the level ends, from the result the engine
  reports; the engine itself stays pure and takes the team and its gear as part of its config.
- `Camp` on the module is the game's corner of its page (between the progress and the path): the roster, the gear,
  the shop. It can be large: load its heavy parts with `lazy()` so the game's first chunk stays within budget.
- A camp sells for what the game itself gives for playing. Nothing is bought with money, nothing is drawn at random
  for a price, there are no timers that hurry a child back, and the platform's gems are not spent there.

