# NFL playbook simulator

An educational app that shows how all 32 NFL teams play. Pick a team, choose a run, run-pass option, pass or
defensive play, and watch it on a top-down field with step-by-step explanations for new and casual fans.

## Run it

```sh
npm install
npm run dev      # local development
npm test         # engine and content checks
npm run build    # type-checks, then writes one self-contained dist/index.html
```

## How it works

- `src/engine/sim.ts` is a deterministic simulator. It runs a play at 30 frames a second (blocking, routes, man and
  zone coverage, pursuit, ball flight) and records every frame, so pausing and scrubbing are exact.
- `src/data/` holds the content: formations, defensive calls, plays with teaching steps, and team playbooks.
- `src/ui/` is the React app. `field.ts` draws the canvas field; `PlayArt.tsx` draws the play cards.

Plays run as designed: each one shows the situation it is meant to beat. Tests check that every play ends with the
result its text describes, that every step falls inside the play, and that every team has a full playbook.

## Add a play

Add an entry to `runs.ts`, `rpos.ts`, `passes.ts` or `defplays.ts`, add its id to at least one team in `teams.ts`,
and run `npm test`.

## About the content

Real playbooks are private. These are common football plays matched to each team's publicly reported 2026 style.
Coaching staffs were checked in December 2026 and will need updating as they change. This project is not connected
to the NFL or its teams.
