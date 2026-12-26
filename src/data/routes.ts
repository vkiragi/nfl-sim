import type { Route } from '../engine/types'

const r = (k: string, pts: [number, number][], end: 'go' | 'sit' = 'go', extra: Partial<Route> = {}): Route => ({ k, pts, end, ...extra })

/** Route builders. Offsets are [toward the middle, upfield]. */
export const R = {
  go: () => r('go', [[0, 40]]),
  fade: () => r('go', [[-2, 12], [-2.5, 40]]),
  seam: () => r('seam', [[0, 40]]),
  slant: (d = 3) => r('slant', [[0, d], [9, d + 5.5]]),
  out: (d = 10) => r('out', [[0, d], [-9, d]], 'go'),
  dig: (d = 12) => r('dig', [[0, d], [20, d + 0.4]]),
  post: (d = 13) => r('post', [[0, d], [11, d + 26]]),
  corner: (d = 11) => r('corner', [[0, d], [-13, d + 13]]),
  curl: (d = 10) => r('curl', [[0, d + 1.5], [1.2, d]], 'sit'),
  r5in: () => r('dig', [[0, 5], [20, 5.6]]),
  hitch: (d = 5) => r('hitch', [[0, d + 1], [0.4, d]], 'sit'),
  cross: (d = 6) => r('cross', [[3, d - 2], [30, d + 4]]),
  shallow: () => r('shallow', [[2, 3], [32, 4.5]]),
  over: (d = 14) => r('over', [[1, 8], [24, d + 5]]),
  comeback: (d = 15) => r('comeback', [[0, d + 1], [-3, d - 2]], 'sit'),
  wheel: () => r('wheel', [[-6, 2], [-8.5, 7], [-8.5, 40]]),
  glance: () => r('glance', [[0, 6], [10, 16]]),
  flat: () => r('flat', [[-6, 3], [-14, 4]]),
  bubble: () => r('bubble', [[-1.5, -1.2], [-7, -0.8]], 'go', { speed: 0.8 }),
  stick: () => r('stick', [[0, 6.5], [-0.8, 6]], 'sit'),
  /** Absolute offsets, for backs and tight ends lined up inside. */
  abs: (k: string, pts: [number, number][], end: 'go' | 'sit' = 'go', extra: Partial<Route> = {}) => r(k, pts, end, { abs: true, ...extra }),
}

export const ROUTE_INFO: Record<string, string> = {
  go: 'Go route: sprints straight downfield to pull defenders deep.',
  seam: 'Seam route: runs straight up between two zone defenders.',
  slant: 'Slant: a few steps up, then a sharp cut toward the middle.',
  out: 'Out route: runs upfield, then cuts square to the sideline.',
  dig: 'Dig route: runs upfield, then cuts square across the middle.',
  post: 'Post route: runs deep, then angles in toward the goalpost.',
  corner: 'Corner route: runs deep, then angles out toward the corner of the end zone.',
  curl: 'Curl: runs upfield, then turns back to face the quarterback.',
  hitch: 'Hitch: a quick five yards, then stops and turns around.',
  cross: 'Crossing route: runs across the whole field at medium depth.',
  shallow: 'Shallow cross: runs across the field just past the line.',
  over: 'Deep over: a long crossing route that climbs as it goes.',
  comeback: 'Comeback: runs deep, then breaks back toward the sideline.',
  wheel: 'Wheel route: starts toward the sideline, then turns straight up it.',
  glance: 'Glance: a skinny slant thrown right behind the linebackers.',
  flat: 'Flat route: runs out toward the sideline, just past the line.',
  bubble: 'Bubble: drifts backward and outside for a very quick pass.',
  stick: 'Stick: runs six yards and turns, away from the nearest defender.',
  leak: 'Leak: blocks first, sneaks across, then races up the empty side.',
  angle: 'Angle (Texas) route: starts outside, then cuts back to the middle.',
  screen: 'Screen: waits, slips behind the rush and catches with blockers ahead.',
  checkdown: 'Checkdown: a short, safe option if nobody else is open.',
  jetfake: 'Sprints across in motion to make defenders look the wrong way.',
  sit: 'Finds an open spot in the zone and sits down in it.',
  boot: 'Slides across the line behind the blocking into the open flat.',
}
