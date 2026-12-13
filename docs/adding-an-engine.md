# Adding an engine (doc 05 §11.2)

Adding an engine changes **no existing file** in `apps/web/src/platform`, `src/engine-kit`, `src/screens` or `scripts`.
Verified against the fixture engine `src/engine-kit/__fixtures__/tap-count/`, which has exactly this shape.

1. Create `apps/web/src/engines/<engine-id>/` with `schema.ts`, `logic/`, `view/`, `index.ts`.
2. Write `logic/` first, with unit tests: `init`, `reduce` (event lists), `evaluate`, `solve`, `lint`, `describe`,
   `audio`, `anchorPattern`. `logic/` imports nothing but its own folder, `@/engine-kit/types` and `zod` (ESLint fails
   otherwise), because `scripts/validate-content.ts` runs it in Node. Export the `EngineLogic` from `logic/index.ts`.
3. Write `view/Scene.tsx` and `view/director.ts` using only `engine-kit` for stage, input, anchors and feedback.
   The Scene renders `state` (the presented state), calls `dispatch(action)`, and registers its director with
   `registerDirector`. Each director case returns a promise that resolves when its animation has finished.
4. Export the module from `index.ts`: `export default { ...logic, Scene } satisfies EngineModule<C, S, A, E>;`
5. Add `apps/web/src/content/games/<gameId>.json` (doc 05 §12) and at least three level files in
   `content/levels/<gameId>/<prefix>-NN.json` (doc 05 §11.1). Their voice lines (`<prefix>-NN.intro`,
   `<prefix>-NN.hint-N`, and the engine's own `<prefix>.*` lines) go in the game's fragments
   `content/voice/games/<gameId>.ro.json` and `.en.json` (`{ "lines": { "<id>": "<text>" } }`), never in
   `content/voice/lines.*.json`: `tools/build-levels.mjs --check` checks them like every other line and
   `content/build.mjs` adds them to the app's script.
6. Register the game's stickers: `apps/web/src/ui/stickers/sets/<prefix>.ts` default-exports its five motif names
   (`StickerSet`, `ui/stickers/set.ts`; it imports only types, so the validator can read it), and
   `apps/web/src/ui/stickers/<prefix>/art.ts` exports `ART: { [motif]: Component }` with the drawings, which load in a
   chunk of their own. A motif name belongs to one game only.
7. If the game has a new mascot: `apps/web/src/engine-kit/characters/<id>.character.ts` default-exports a
   `CharacterDef` (`characters/types.ts`) with `id`, `box`, `idle` and `load: () => import('./<Name>')…` (a lazy
   drawing; only the landing's mascots use `Art`). Its pose rules go in its own CSS module, passed as `className`.
   The game file's `mascot` names it.
8. Run `npm run validate:content -- --write` to store the solver's facts in each level's `verified` block, then
   `npm run content:build && npm run build:index`, then `npm test`: the registry finds the folder, the validator finds
   `logic/index.ts` (schema, lint, solver, script replay, anchors, `verified` block), the game's mascot, its sticker
   set and its prefix; the catalog finds the game file.

Nothing in this list edits a shared file. What the integration step still does: regenerate the level index, the
audio manifest and the placeholder effects, add the game to the landing, and add its levels to the shared e2e specs.

What an engine may use **from the kit** for a row of slots and a tray of tiles (the sequence games):
`engine-kit/input/useSlotPicker.ts` (tap-to-place, the active slot, the keys ←/→, Delete/Backspace, Esc),
`SlotRow.tsx`, `Tray.tsx` and `slotPicker.ts` (`rowRects`). What it may still add **to the kit**, as new files: a
scene theme or a new control type.

Scenery: an engine may paint its own scene with `GladeScene` from `src/art/glade/` (D-102), the first child of its
`Scene`, in stage units: it bleeds past the stage on every side, turns to night in the dark theme, hides in the
contrast theme, and covers the host's backdrop (whose ambient loops then stop). Draw the board's own colours from
scene custom properties with a dark-theme override, and the controls' plates and text from semantic tokens
(`--plate-bg`, `--plate-text`, `--border-strong`, `--status-success-*`), never from fixed ink, so they read in all
three themes. Keep every control between the reach line (y 380) and y 868, a phone's home bar.
