# Poiana

Interactive educational games for children aged 3–10, Romanian first and English second. The implementation follows the blueprint `IMPLEMENTATION-PLAN.md` (docs 01–22).
`DECISIONS.md` records deviations from the implementation plan.

## Run

```bash
npm ci
npm run dev                # web app on http://localhost:5173 (VITE_PLATFORM=off by default)
```

## Gate (doc 13 §0 rule 4)

```bash
npm run lint && npm run typecheck && npm run build && npm test
npm run e2e -w @poiana/web
```

## Content

Every game's levels are hand-written JSON in `content/levels/<gameId>/` and its voice lines are in
`content/voice/games/<gameId>.{ro,en}.json` (D-120). After editing:

```bash
npm run validate:content -w @poiana/web -- --write --only <gameId>   # validate, solve, store the solver's facts
node tools/build-levels.mjs --check   # check every voice line; fail on stale shared lines (part of npm test)
npm run content:build && npm run build:index -w @poiana/web
```

`content/build.mjs` copies content into `apps/web/src/content` (every level with `VITE_PLATFORM=off`,
only free levels with `on`).
