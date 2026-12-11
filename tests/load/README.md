# Load check

The school morning of doc 14 §8.4, written for [k6](https://k6.io) (a standalone program, not an npm package).
The numbers are **proposals for the product owner**; the pass marks are the service levels of doc 21 §5.8 as
doc 14 §8.4 quotes them.

| File | Row |
|---|---|
| `signin.js` | teachers sign in (peak 20/s) |
| `start.js` | a device starts: bootstrap, me, entitlements (peak 60/s) |
| `pairing.js` | boards pair and poll (peak 24/s) |
| `sync.js` | sync batches of 20 events (peak 80/s) |
| `content.js` | plus levels (peak 40/s) |
| `school-morning.js` | all five together with the thresholds |

1. Seed synthetic accounts on the target (never production):
   `LOAD_PASSWORD=… npm run seed:load -w @poiana/api -- --count 8000 --out ../../tests/load/accounts.json`
2. Run from at least three source addresses:
   `k6 run -e BASE_URL=… -e LOAD_PASSWORD=… -e ACCOUNTS=./accounts.json tests/load/school-morning.js`;
   on the source that carries one school, add `-e SINGLE_SCHOOL=1`.
3. Record the result with the instance sizes and counts used, the database pool's peak use and the job backlog
   before and after, in `docs/test-report.md`.

`SCALE` multiplies every rate and `MINUTE` sets the length of a minute in seconds, for a short local smoke
(`-e SCALE=0.02 -e MINUTE=2`). A local smoke checks the scripts, not the service levels.
