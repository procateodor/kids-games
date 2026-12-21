# Adding a game

How a new game joins the app since the games' kit and registry (D-143). The Highway (`apps/web/src/games/highway`, D-144)
is the shortest complete example; Snake (`games/snake`) is the fullest; the Rocket (`games/rocket`, D-145) shows keys that are held
rather than pressed, and fingers on the board; the Hills (`games/hills`, D-146) show a rigid body with springs, stepped
twice inside each step, and a camera that follows it. The Jet Car (`games/jet`, D-153) is the Highway's shape with the
Rocket's held keys, a friend other than Țup at the wheel, and a road drawn upright on touch screens and on its side on a
desktop. The Little Cloud (`games/cloud`, D-154) is the one-button game: a single action from a key, a tap or a click. Pairs (`games/pairs`, D-163) and The Baskets (`games/sort`, D-166) draw their board as DOM, with real buttons, instead of a canvas; Patches (`games/blocks`, D-164) is the drag-and-drop game; The Dash (`games/runner`, D-165, D-167) is the upright road of the Highway with four actions (two lanes' worth of moves, a jump and a slide) and a pick of who runs. The games are drawn flat in Canvas 2D or DOM: a 3D picture was tried and taken out (D-167). Paths below are inside `apps/web`.

## What a game is

A folder `src/games/<name>/` with:

| Part | What it holds | Rules |
| --- | --- | --- |
| `engine/` | Types, the run's configuration, the levels, the simulation step, scoring, a bot | Pure and seeded: no DOM, no clock, no `Math.random`. It imports `kit/types` and `kit/rng` only. A run is the same for the same seed and inputs. |
| `render/` | A Canvas 2D renderer and its palette | Colours come from `readThemePalette` (kit/palette.ts), so the board follows the brand theme and the night theme. Flat shapes; draw joined shapes as one path (D-142). |
| `ui/` | The play component and its bar, panels and on-screen keys | Built from the kit: `GameStage`, `Hud`, `GameIntro`, `PauseMenu`, `Countdown`, `ResultWon`/`ResultLost`/`ResultEndless`, and the hooks of `kit/run.ts`. |
| `strings.ts` | The game's own words in Romanian and English | Spread `SHELL_STRINGS` (kit/strings.ts) and add the game's own. |
| `Icon.tsx`, `count.ts`, `index.ts` | The 64 × 64 icon on the white tile (D-140), the level count as a plain number, and the `GameModule` | `count.ts` exists so the landing can say the count without loading the levels. |

The play component takes `GameProps` (kit/types.ts) and reports a `GameOutcome` once per run through `onFinish`. The
play screen (`screens/Play`) adds the game's id and hands it to the gamification layer, which keeps the record, the
stars, XP, hearts, quests and the league. `foodEaten`, `maxLength`, `powerUpsUsed` and `maxCombo` feed the quests: fill
the ones that have a meaning in the game and leave the rest out.

Both modes are expected: an adventure of units (the last level of each is its boss) and an endless mode with the
three difficulties `calm`, `classic`, `turbo`.

## Registering it

1. **`src/games/registry.ts`**: one entry in `GAMES` (id, slug, names, tag line, search keywords, icon, level count, the
   filters' facets, the landing card's scene and host, the SEO key) with `load: () => import('./<name>').then((m) => m.<name>Module)`.
   The hub, the search, the landing grid and the routes (`/jocuri/<slug>/`, `/joaca/<slug>/nivel/:id`,
   `/joaca/<slug>/fara-sfarsit/:difficulty`) all read this list. The registry must not import an engine, a level list
   or a renderer: only the icon and the count.
2. **`src/design/ui.css`**: `@source '../games/<name>';`. Without it the game's Tailwind classes are not generated and
   its screens render half-styled (D-136).
3. **`src/screens/Landing/art.tsx`**: the card's scene in `SCENES`, under the key the entry names.
4. **`packages/i18n/src/locales/{ro,en}/shell.json`**: the page's description under `seo`, at most 160 characters.
5. **`scripts/write-static-pages.mjs`**: one line in `GAME_PAGES` (the script is plain Node and cannot read the registry).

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
70 kB gzip budget), and the desktop end-to-end specs above. Add a row to `DECISIONS.md` and a line to `CHANGELOG.md`.
