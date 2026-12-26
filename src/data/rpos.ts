import type { OffPlay } from '../engine/types'
import { R } from './routes'

export const RPOS: OffPlay[] = [
  {
    id: 'rpo-glance', name: 'RPO Glance', cat: 'rpo', kind: 'Run-pass option',
    tag: 'One linebacker is always wrong.',
    why: 'The line blocks a run while the outside receiver runs a skinny slant. The quarterback watches one linebacker. If he comes up to stop the run, the throw goes right where he was standing.',
    counter: 'Tight man coverage on the slant, so the linebacker can play the run without worry.',
    spec: { formation: 'trips', vs: 'cover3', block: 'zone', dir: 1, qb: [[0.2, -4.8]], routes: { X: R.glance(), H: R.bubble() }, run: { by: 'RB', path: [[-0.6, -4.5], [1.2, -2], [1.4, 1.2], [1, 5]], fake: false }, gain: 7 },
    beats: [],
    variants: [
      {
        id: 'throw', label: 'Linebacker steps up: throw',
        spec: { run: { by: 'RB', path: [[-0.6, -4.5], [1.2, -2], [2, 0.5]], fake: true }, throw: { to: 'X', at: 1.2 }, bait: { W: { pt: [0.5, 1], until: 1.7 }, M: { pt: [2, 1], until: 1.4 }, N: { pt: [-7, 2.5], until: 1.4 }, C1: { pt: [-20, 12], until: 2 } }, gain: 14 },
        beats: [
          { at: 'presnap', title: 'Find the read', text: 'Before the snap, the quarterback picks one defender to watch. Here it is the left linebacker.', focus: ['W', 'QB'] },
          { at: 'handoff', title: 'Ball in the runner’s stomach', text: 'The quarterback holds the ball out to the back while he watches the linebacker. It is a real choice, not a planned fake.', focus: ['QB', 'RB', 'W'] },
          { at: 'throw-0.15', title: 'He bites, so pull it', text: 'The linebacker charges at the run. The space behind him is now empty.', focus: ['W', 'QB'] },
          { at: 'throw+0.2', title: 'Throw behind him', text: 'The receiver slants into the hole and catches it in stride.', focus: ['X'] },
          { at: 'catch', title: 'Easy yards', text: 'Try the other option above to see what happens when the linebacker stays back.', focus: ['X'] },
        ],
      },
      {
        id: 'give', label: 'Linebacker stays back: run',
        spec: { bait: { W: { pt: [-7, 6], until: 1.3 } } },
        beats: [
          { at: 'presnap', title: 'Same play, same read', text: 'Nothing changes for the offense. The quarterback watches the same linebacker.', focus: ['W', 'QB'] },
          { at: 'handoff', title: 'He drops back', text: 'This time the linebacker backs up toward the slant. The throw is covered, so the quarterback lets the back have it.', focus: ['W', 'X'] },
          { at: 'handoff+0.7', title: 'One less tackler', text: 'With the linebacker covering a pass that never comes, the line has enough blockers for everyone else.', focus: ['RB'] },
        ],
      },
    ],
  },
  {
    id: 'rpo-bubble', name: 'RPO Bubble', cat: 'rpo', kind: 'Run-pass option',
    tag: 'Run inside, or throw it wide if they crowd the middle.',
    why: 'The offense runs up the middle and has a quick screen ready outside. If the nickel defender squeezes in to help on the run, two receivers have only one man to deal with.',
    counter: 'A nickel defender who stays outside and trusts the front to stop the run alone.',
    spec: { formation: 'trips', vs: 'cover2', block: 'zone', dir: -1, spots: { RB: [2.2, -5.3] }, qb: [[-0.1, -4.9]], routes: { H: R.bubble() }, assign: { Z: 'C2' }, run: { by: 'RB', path: [[0.6, -4.5], [-1, -2], [-1.2, 1.2], [-0.8, 5]] }, gain: 6 },
    beats: [],
    variants: [
      {
        id: 'throw', label: 'Nickel crowds the run: throw',
        spec: { run: { by: 'RB', path: [[0.6, -4.5], [-1, -2], [-1.5, 0.4]], fake: true }, throw: { to: 'H', at: 0.95 }, bait: { N: { pt: [2.5, 1], until: 1.5 }, M: { pt: [-1, 1.5], until: 1.4 } }, gain: 9 },
        beats: [
          { at: 'presnap', title: 'Count the numbers outside', text: 'There are two receivers wide right. The question is how many defenders will stay out there with them.', focus: ['H', 'Z', 'N', 'C2'] },
          { at: 'handoff', title: 'Read the nickel', text: 'The quarterback shows the ball to the back and watches the nickel defender.', focus: ['QB', 'N'] },
          { at: 'throw-0.1', title: 'He runs inside', text: 'The nickel goes after the run, so the ball goes outside right away.', focus: ['N', 'H'] },
          { at: 'catch', title: 'Two against one', text: 'The outside receiver blocks the cornerback. The man with the ball has a lane up the sideline.', focus: ['H', 'Z'] },
        ],
      },
      {
        id: 'give', label: 'Nickel stays wide: run',
        spec: { bait: { N: { on: 'H', until: 1.6 } } },
        beats: [
          { at: 'presnap', title: 'Same look', text: 'Two receivers wide right, one back next to the quarterback.', focus: ['H', 'Z', 'RB'] },
          { at: 'handoff', title: 'Nickel follows the bubble', text: 'He runs out with the receiver, so the throw is not there. The quarterback hands it off.', focus: ['N', 'H'] },
          { at: 'handoff+0.7', title: 'Lighter middle', text: 'The bubble took a tackler out of the play without anyone having to block him.', focus: ['RB'] },
        ],
      },
    ],
  },
  {
    id: 'rpo-stick', name: 'RPO Stick', cat: 'rpo', kind: 'Run-pass option',
    tag: 'Draw play and a six-yard throw in one call.',
    why: 'The tight end runs six yards and turns around. The back is ready for a draw. The quarterback simply watches the linebacker in the middle and does the opposite of what he does.',
    counter: 'Man coverage on the tight end with a free linebacker sitting in the middle.',
    spec: { formation: 'trips', vs: 'cover2', block: 'zone', dir: 1, qb: [[0.1, -5.2]], routes: { TE: R.stick(), H: R.out(5), Z: R.go(), X: R.slant() }, run: { by: 'RB', delay: 0.3, path: [[-0.7, -5], [0, -2], [-0.4, 1.5], [-0.8, 5]] }, gain: 7 },
    beats: [],
    variants: [
      {
        id: 'throw', label: 'Linebacker steps up: throw',
        spec: { run: { by: 'RB', delay: 0.3, path: [[-0.7, -5], [0, -2], [0.4, 0]], fake: true }, throw: { to: 'TE', at: 1.35 }, bait: { M: { pt: [0.5, 1.5], until: 2 }, N: { on: 'H', until: 1.9 } }, gain: 8 },
        beats: [
          { at: 'presnap', title: 'Read the middle linebacker', text: 'He has to cover the tight end and stop the run. He cannot do both.', focus: ['M'] },
          { at: 'handoff', title: 'He comes forward', text: 'The linebacker sees the back and steps toward the line.', focus: ['M', 'RB'] },
          { at: 'throw', title: 'Throw the stick', text: 'The tight end turns around at six yards, right in the empty spot.', focus: ['TE'] },
          { at: 'catch', title: 'Ahead of schedule', text: 'A simple throw for a solid gain on first down is what every offense wants.', focus: ['TE'] },
        ],
      },
      {
        id: 'give', label: 'Linebacker drops: run',
        spec: { bait: { M: { pt: [5, 7], until: 1.6 }, W: { pt: [-6, 7], until: 1.3 } } },
        beats: [
          { at: 'presnap', title: 'Same read', text: 'The quarterback is watching the middle linebacker again.', focus: ['M'] },
          { at: 'snap+0.5', title: 'He covers the pass', text: 'The linebacker drops back to take away the tight end.', focus: ['M', 'TE'] },
          { at: 'handoff', title: 'Hand it off', text: 'That leaves the middle open for the run.', focus: ['RB'] },
        ],
      },
    ],
  },
  {
    id: 'zone-read', name: 'Zone Read', cat: 'rpo', kind: 'Read option',
    tag: 'Leave one man unblocked and make him choose.',
    why: 'The offense does not block the defensive end on purpose. The quarterback reads him. If he chases the back, the quarterback keeps it and runs through the space he left.',
    counter: 'A defensive end who takes the quarterback while a linebacker takes the running back.',
    spec: { formation: 'spread', vs: 'cover1', block: 'zone', dir: -1, qb: [[0.2, -4.9]], leave: ['E2'], run: { by: 'RB', path: [[0.6, -4.5], [-0.4, -2.2], [0.5, 1], [0.6, 5]] }, gain: 5 },
    beats: [],
    variants: [
      {
        id: 'keep', label: 'End chases the back: keep',
        spec: { qbRun: true, qb: [[0.3, -4.7], [2.5, -5], [6.5, -2.6], [8.6, 1], [9, 6]], run: { by: 'RB', path: [[0.6, -4.5], [-1.2, -2.2], [-1.8, 0.4]], fake: true }, bait: { E2: { on: 'RB', until: 1.9 }, M: { pt: [-1.5, 2], until: 1.5 }, W: { pt: [-3.5, 2], until: 1.4 } }, gain: 11 },
        beats: [
          { at: 'presnap', title: 'The read man', text: 'The offense will not block the defensive end on the right. That is on purpose.', focus: ['E2'] },
          { at: 'handoff', title: 'Watch the end', text: 'The quarterback holds the ball in the back’s stomach and stares at the end.', focus: ['QB', 'RB', 'E2'] },
          { at: 'keep+0.35', title: 'He chases, so keep it', text: 'The end crashes down after the back. The quarterback pulls the ball out and goes around him.', focus: ['QB', 'E2'] },
          { at: 'keep+1.2', title: 'Open grass', text: 'Nobody blocked the end, but he took himself out of the play.', focus: ['QB'] },
        ],
      },
      {
        id: 'give', label: 'End stays home: give',
        spec: { bait: { E2: { pt: [5, -2.5], until: 1.8 } } },
        beats: [
          { at: 'presnap', title: 'Same setup', text: 'The end on the right is unblocked again.', focus: ['E2'] },
          { at: 'handoff', title: 'He waits for the quarterback', text: 'The end stays outside, so the quarterback hands it off.', focus: ['E2', 'QB'] },
          { at: 'handoff+0.7', title: 'Extra blocker inside', text: 'Since nobody had to block the end, the line has an extra man for everyone else.', focus: ['RB'] },
        ],
      },
    ],
  },
  {
    id: 'rpo-slide', name: 'RPO Flat Slide', cat: 'rpo', kind: 'Run-pass option',
    tag: 'Run left, tight end sneaks right.',
    why: 'As the line blocks left, a tight end slips across behind it into the flat on the right. The edge defender has to pick between the quarterback and the tight end.',
    counter: 'A cornerback sitting in the flat, ready to jump the short throw.',
    spec: { formation: 'heavy', vs: 'cover3', block: 'zone', dir: -1, spots: { H: [-4.8, -2.3], RB: [2.2, -5.3] }, qb: [[0.2, -4.9]], leave: ['E2'], routes: { H: R.abs('boot', [[6, -0.6], [11, 0.6], [18, 1.8]]) , Z: R.go() }, run: { by: 'RB', path: [[0.6, -4.5], [-1.2, -2.2], [-1.6, 1], [-1.4, 5]] }, gain: 6 },
    beats: [],
    variants: [
      {
        id: 'throw', label: 'End attacks: throw',
        spec: { qb: [[0.3, -4.7], [2.8, -5.8], [4, -5.6]], run: { by: 'RB', path: [[0.6, -4.5], [-1.2, -2.2], [-1.8, 0.4]], fake: true }, throw: { to: 'H', at: 1.5 }, bait: { E2: { on: 'RB', until: 1.6 }, SS: { pt: [6, 3], until: 1.6 }, M: { pt: [-1, 2], until: 1.5 }, W: { pt: [-3, 2], until: 1.4 } }, gain: 9 },
        beats: [
          { at: 'presnap', title: 'Tight end on the left', text: 'He looks like he is there to block for a run to his side.', focus: ['H'] },
          { at: 'handoff', title: 'Everyone goes left', text: 'The line and the back go left. The tight end slides right behind them.', focus: ['RB', 'H'] },
          { at: 'throw-0.2', title: 'End crashes', text: 'The unblocked end chases the run, which leaves the flat empty.', focus: ['E2', 'H'] },
          { at: 'catch', title: 'Catch and turn up', text: 'It is a short, easy throw with a lot of room to run afterward.', focus: ['H'] },
        ],
      },
      {
        id: 'give', label: 'End waits: run',
        spec: { bait: { E2: { pt: [6, -2.2], until: 1.8 } } },
        beats: [
          { at: 'presnap', title: 'Same look', text: 'The tight end is set to slide across again.', focus: ['H'] },
          { at: 'handoff', title: 'End takes the flat', text: 'The end widens to cover the tight end, so the back gets the ball.', focus: ['E2', 'H'] },
          { at: 'handoff+0.7', title: 'Run away from him', text: 'The end is on the far side and cannot get back in time.', focus: ['RB'] },
        ],
      },
    ],
  },
]
