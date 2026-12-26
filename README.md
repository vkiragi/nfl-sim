# NFL playbook simulator

An educational app for new and casual fans. Pick any offensive play and any defense, then watch them face off on a
top-down field with step-by-step explanations.

## Run it

```sh
npm install
npm run dev      # local development
npm test         # engine and content checks
npm run build    # type-checks, then writes one self-contained dist/index.html
```

## Deploy

Every push to `main` runs the tests, builds the app and deploys it to <https://vkiragi.github.io/nfl-sim/>
(`.github/workflows/deploy.yml`). In the repository settings, Pages must have its source set to "GitHub Actions".

## How it works

- `src/engine/sim.ts` is a deterministic simulator. It runs a play at 30 frames a second (blocking, routes, man and
  zone coverage, pursuit, ball flight) and records every frame, so pausing and scrubbing are exact.
- `src/data/` holds the content: formations, defensive calls and plays with teaching steps. `plays.ts` pairs an offense with a
  defense and writes the explanation for pairings that have no lesson of their own.
- `src/ui/` is the React app. `field.ts` draws the canvas field; `PlayArt.tsx` draws the play cards.

Each play has a written lesson against one defense, set up to show why it works. Every other pairing is simulated
freely: the quarterback looks for the open receiver, unblocked rushers can get a sack, and covered throws can be broken
up or intercepted. Tests check that lessons end with the result they describe and that all pairings run cleanly.
`REPORT=1 npm test` writes a table of every result to `/tmp/matrix.txt`.

## Add a play

Add an entry to `runs.ts`, `rpos.ts`, `passes.ts` or `defplays.ts` and run `npm test`.

## About the content

These are teaching versions of common football plays, and the simulation is simplified. This project is not connected to
the NFL or its teams.
