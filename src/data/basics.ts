
/** What each position is, keyed by the label shown on the field. */
export const POSITIONS: Record<string, [name: string, text: string]> = {
  QB: ['Quarterback', 'Runs the offense. He takes the snap, then hands off, throws or runs.'],
  RB: ['Running back', 'Takes most handoffs. He also blocks and catches short passes.'],
  FB: ['Fullback', 'A bigger back whose main job is to block for the runner.'],
  WR: ['Wide receiver', 'Runs routes and catches passes. Usually one of the fastest players.'],
  TE: ['Tight end', 'Part blocker, part receiver. He lines up next to the line or out wide.'],
  LT: ['Left tackle', 'Protects the quarterback’s left side, often against the best pass rusher.'],
  LG: ['Left guard', 'Blocks inside, and sometimes pulls to lead runs to the other side.'],
  C: ['Center', 'Snaps the ball to start every play, then blocks the middle.'],
  RG: ['Right guard', 'Blocks inside next to the center.'],
  RT: ['Right tackle', 'Protects the right edge and helps open wide runs.'],
  DE: ['Defensive end', 'Rushes the quarterback from the outside and keeps runs from getting around him.'],
  DT: ['Defensive tackle', 'A big, strong lineman who clogs the middle.'],
  NT: ['Nose tackle', 'Lines up right over the center and takes on two blockers.'],
  LB: ['Linebacker', 'Stands behind the line. He stops runs, covers receivers and sometimes blitzes.'],
  ILB: ['Inside linebacker', 'The linebackers in the middle of a 3-4 defense.'],
  OLB: ['Outside linebacker', 'The edge player in a 3-4 defense. He mostly rushes the quarterback.'],
  NB: ['Nickel back', 'A fifth defensive back who covers the inside receiver.'],
  CB: ['Cornerback', 'Covers the receivers near the sideline.'],
  S: ['Safety', 'The last line of defense. He helps against deep passes and long runs.'],
}

export const TERMS: [string, string][] = [
  ['Line of scrimmage', 'Where the ball starts each play. It is the blue line on our field.'],
  ['First down', 'The offense gets four tries to gain ten yards. The yellow line shows where it needs to get to.'],
  ['Snap', 'The center handing or tossing the ball back to start the play.'],
  ['Shotgun and under center', 'In the shotgun, the quarterback stands five yards back. Under center, he is right behind the center.'],
  ['Box', 'The area near the line of scrimmage. More defenders in the box makes running harder.'],
  ['Play action', 'A pass that starts with a fake handoff.'],
  ['Run-pass option (RPO)', 'One play with a run and a pass built in. The quarterback picks after the snap by watching one defender.'],
  ['Man coverage', 'Each defender follows one receiver.'],
  ['Zone coverage', 'Each defender guards an area and watches the quarterback.'],
  ['Blitz', 'Sending more than four players after the quarterback.'],
  ['Pocket', 'The protected area the linemen form around the quarterback.'],
  ['Pulling', 'A lineman leaving his spot to run and block somewhere else.'],
  ['Zone blocking', 'Linemen all move the same way and block whoever is in their path.'],
  ['Gap blocking', 'Linemen block down at an angle while a teammate pulls to lead the way.'],
  ['Motion', 'An offensive player moving sideways before the snap.'],
  ['Audible', 'The quarterback changing the play at the line after seeing the defense.'],
]

