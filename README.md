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

Levels and voice lines are generated from `tools/levels-source.mjs`:

```bash
node tools/build-levels.mjs --write   # regenerate content/levels/**, content/voice/*.json
node tools/build-levels.mjs --check   # validate, solve, and fail on stale files (part of npm test)
```

`content/build.mjs` copies content into `apps/web/src/content` (all 30 levels with `VITE_PLATFORM=off`,
only free levels with `on`).

## Alte jocuri

- [Brăduțul cu surprize – CRED în Educație](games/bradutul-cu-surprize/) – joc de iarnă de sine stătător, un singur fișier HTML offline.
- [Fabrica de jucării a Moșului 2.0 – CRED ÎN EDUCAȚIE](games/fabrica-de-jucarii/) – aventură educativă cu cinci ateliere, un singur fișier HTML offline.
- [Poșta Magică V2.0 – CRED ÎN EDUCAȚIE](games/posta-magica/) – scrisori de livrat pe cinci niveluri, cu manipulare directă și raport pentru cadrul didactic.
- [Salvăm Crăciunul – Misterul Stelei Furate V2.4 – CRED ÎN EDUCAȚIE](games/salvam-craciunul/) – aventură în cinci probe (puzzle, potrivire, harta satului, ordinea corectă, scrisoarea), diferențiată pentru clasa pregătitoare – a IV-a.
