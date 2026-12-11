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
   `content/levels/<gameId>/` (doc 05 §11.1), with their voice lines in both `content/voice/lines.*.json`.
6. Run `npm test`: the registry finds the folder, the validator finds `logic/index.ts` (schema, lint, solver, script
   replay, anchors, `verified` block), the catalog finds the game file.

What an engine may still add **to the kit**, as new files: a mascot in `engine-kit/characters/`, a scene theme, sticker
motifs in `src/ui/stickers/`, a new control type.
