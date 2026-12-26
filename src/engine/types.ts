/** Yards. x: sideline to sideline, 0 = ball, + = offense's right. y: + = downfield from the line of scrimmage. */
export interface V { x: number; y: number }

export const OFF = ['QB', 'LT', 'LG', 'C', 'RG', 'RT', 'RB', 'TE', 'X', 'Z', 'H'] as const
export const DEF = ['E1', 'T1', 'T2', 'E2', 'W', 'M', 'N', 'C1', 'C2', 'FS', 'SS'] as const
export type OffId = (typeof OFF)[number]
export type DefId = (typeof DEF)[number]
export type PlayerId = OffId | DefId
export const ALL: PlayerId[] = [...OFF, ...DEF]
export const isOff = (id: PlayerId): id is OffId => (OFF as readonly string[]).includes(id)

export interface Spot extends V { label: string }

export interface Formation {
  name: string
  personnel: string
  spots: Record<OffId, Spot>
}

export interface Route {
  /** Key into ROUTE_INFO, used for the job description. */
  k: string
  /** Offsets from the player's start. dx is toward the middle of the field unless abs is set. */
  pts: [number, number][]
  abs?: boolean
  /** go = keep running after the last point, sit = stop and face the QB. */
  end: 'go' | 'sit'
  delay?: number
  speed?: number
}

export type Assign =
  | { k: 'rush'; via?: [number, number][]; delay?: number }
  | { k: 'man'; on: OffId }
  | { k: 'zone'; x: number; y: number; r: number; name: string }
  | { k: 'deep'; x: number; y: number; name: string }
  | { k: 'spy' }

export interface DefCall {
  name: string
  front: 'nickel' | 'odd' | 'base' | 'mug'
  assign: Record<DefId, Assign>
  spots?: Partial<Record<DefId, [number, number]>>
}

/** Moment a step begins: a named event, optionally with an offset in seconds, e.g. "throw-0.3". */
export type When = string
export interface Beat { at: When; title: string; text: string; focus?: PlayerId[] }

export interface OffSpec {
  formation: string
  vs: string
  spots?: Partial<Record<OffId, [number, number]>>
  motion?: { who: OffId; from: [number, number] }
  routes?: Partial<Record<OffId, Route>>
  block: 'zone' | 'gap' | 'pass'
  /** Direction the run blocking flows: 1 right, -1 left. */
  dir?: 1 | -1
  pulls?: Partial<Record<OffId, { via: [number, number][]; to: DefId }>>
  assign?: Partial<Record<OffId, DefId>>
  /** Defenders the offense leaves unblocked on purpose. */
  leave?: DefId[]
  /** Handoff (or fake) target and absolute path. First point is the mesh with the QB. */
  run?: { by: OffId; path: [number, number][]; fake?: boolean; delay?: number; pitch?: boolean }
  /** QB path, absolute. */
  qb?: [number, number][]
  qbRun?: boolean
  throw?: { to: OffId; at: number }
  /** Defenders drawn out of position by the play: chase a player, or step to a point. */
  bait?: Partial<Record<DefId, { on?: OffId; pt?: [number, number]; until: number }>>
  /** The play is drawn up to gain at least this much. Earlier tackle attempts are broken. */
  gain: number
  /** Yard line of the snap, 0-100 from the offense's own goal line. */
  los?: number
}

export interface Variant { id: string; label: string; spec: Partial<OffSpec>; beats: Beat[] }

interface PlayText {
  id: string
  name: string
  /** Sub-family shown on the card, e.g. "Zone run". */
  kind: string
  tag: string
  why: string
  counter: string
  beats: Beat[]
}
export interface OffPlay extends PlayText { cat: 'run' | 'rpo' | 'pass'; spec: OffSpec; variants?: Variant[] }

export interface DefResult { type: 'sack' | 'incomplete' | 'int' | 'stuff'; by: DefId }
export interface DefPlay extends PlayText {
  cat: 'def'
  call: string
  against: string
  over?: Partial<OffSpec>
  result: DefResult
  free?: DefId[]
  /** Seconds after the snap at which a defender beats the block. */
  wins?: Partial<Record<DefId, number>>
}
export type Play = OffPlay | DefPlay
export type Cat = Play['cat']

export interface Frame { p: Float32Array; ball: [number, number, number]; holder: PlayerId | null }
export interface Sim {
  t0: number
  dt: number
  frames: Frame[]
  events: Record<string, number>
  /** Yards gained; 0 for an incompletion. */
  yards: number
  outcome: 'tackle' | 'td' | 'oob' | 'sack' | 'incomplete' | 'int' | 'slide'
  start: Record<PlayerId, Spot>
  jobs: Record<PlayerId, string>
  los: number
  broken: number
  /** Tackles the ball carrier ran through. */
  breaks: { id: DefId; t: number; x: number; y: number }[]
  /** Distance to the nearest defender when the ball is caught. */
  separation: number | null
  tackler: PlayerId | null
  /** Who the quarterback threw to, if anyone. */
  target: OffId | null
}
