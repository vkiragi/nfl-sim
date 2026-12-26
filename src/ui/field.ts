import { alignDefense, offenseSpots, pathOf } from '../engine/sim'
import { ALL, DEF, OFF, isOff } from '../engine/types'
import type { OffSpec, PlayerId, Sim, V } from '../engine/types'

export interface Kit { jersey: string; helmet: string }
export interface Look { off: Kit; def: Kit; endzone: string; word: string }
export interface Scene {
  sim: Sim
  spec: OffSpec
  look: Look
  t: number
  focus: PlayerId[]
  selected: PlayerId | null
  lines: boolean
  labels: boolean
  /** Share of the height kept clear at the bottom, for text laid over the field. */
  lift?: number
}

const HALF = 26.65
const cams = new WeakMap<Sim, Float32Array>()

/** Smoothed ball-following camera, computed once per play so scrubbing is stable. */
function camera(sim: Sim): Float32Array {
  let c = cams.get(sim)
  if (!c) {
    const n = sim.frames.length
    c = new Float32Array(n * 2)
    let x = 0, y = 0
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const b = sim.frames[Math.min(n - 1, i + 8)].ball
      x += (b[0] - x) * 0.07; y += (Math.max(0, b[1]) - y) * 0.09
      if (pass === 0 && i === 0) { x = 0; y = 0 }
      if (pass === 1 && i === 0) { x = 0; y = 0 }
      c[i * 2] = x; c[i * 2 + 1] = y
    }
    cams.set(sim, c)
  }
  return c
}

export function frameAt(sim: Sim, t: number) {
  const f = Math.max(0, Math.min(sim.frames.length - 1, (t - sim.t0) / sim.dt))
  const i = Math.floor(f), k = f - i
  const a = sim.frames[i], b = sim.frames[Math.min(i + 1, sim.frames.length - 1)]
  const at = (n: number): V => ({ x: a.p[n * 2] + (b.p[n * 2] - a.p[n * 2]) * k, y: a.p[n * 2 + 1] + (b.p[n * 2 + 1] - a.p[n * 2 + 1]) * k })
  return { i, k, at, ball: [0, 1, 2].map(n => a.ball[n] + (b.ball[n] - a.ball[n]) * k), holder: a.holder }
}

function view(w: number, h: number, sim: Sim, t: number, lift = 0.31) {
  const phone = w < 560
  const s = w / (phone ? 46.5 : 58)
  const { i, k } = frameAt(sim, t)
  const c = camera(sim), j = Math.min(i + 1, sim.frames.length - 1)
  const cx = (c[i * 2] + (c[j * 2] - c[i * 2]) * k) * (phone ? 0.3 : 0.1)
  const cy = c[i * 2 + 1] + (c[j * 2 + 1] - c[i * 2 + 1]) * k
  const tall = h / s
  // Keep the backfield in view at the snap, then follow the ball upfield.
  const bottom = -Math.min(lift > 0.31 ? 99 : 12, tall * lift) + Math.max(0, cy - tall * 0.12)
  return { s, X: (x: number) => w / 2 + (x - cx) * s, Y: (y: number) => h - (y - bottom) * s, ux: (px: number) => (px - w / 2) / s + cx, uy: (py: number) => (h - py) / s + bottom }
}

export function pick(px: number, py: number, w: number, h: number, sim: Sim, t: number): PlayerId | null {
  const v = view(w, h, sim, t), f = frameAt(sim, t)
  let best: PlayerId | null = null, d = Math.max(1.5, 22 / v.s)
  ALL.forEach((id, n) => { const p = f.at(n), r = Math.hypot(p.x - v.ux(px), p.y - v.uy(py)); if (r < d) { d = r; best = id } })
  return best
}

let grain: HTMLCanvasElement | null = null
function turf() {
  if (grain) return grain
  grain = document.createElement('canvas')
  grain.width = grain.height = 256
  const g = grain.getContext('2d')!
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 5200; i++) {
    g.strokeStyle = rnd() > 0.5 ? `rgba(255,255,190,${rnd() * 0.09})` : `rgba(0,25,5,${rnd() * 0.16})`
    const x = rnd() * 256, y = rnd() * 256
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 2, y - 2 - rnd() * 4); g.stroke()
  }
  return grain
}

const FONT = '"Barlow Condensed","Arial Narrow",sans-serif'

export function draw(g: CanvasRenderingContext2D, w: number, h: number, sc: Scene) {
  const { sim, look, t } = sc
  const v = view(w, h, sim, t, sc.lift), { s, X, Y } = v
  const los = sim.los
  const top = v.uy(0), bot = v.uy(h)
  const f = frameAt(sim, t)

  // Turf, mown in five-yard bands
  g.fillStyle = '#2f7a3a'; g.fillRect(0, 0, w, h)
  for (let yd = -10; yd < 110; yd += 5) {
    const y0 = yd - los
    if (y0 > top || y0 + 5 < bot) continue
    if ((yd / 5) % 2 === 0) { g.fillStyle = '#38883f'; g.fillRect(X(-HALF), Y(y0 + 5), HALF * 2 * s, 5 * s + 0.5) }
  }
  // End zones
  for (const [from, up] of [[100, true], [-10, false]] as const) {
    if (from - los > top || from + 10 - los < bot) continue
    g.fillStyle = look.endzone; g.globalAlpha = 0.88
    g.fillRect(X(-HALF), Y(from + 10 - los), HALF * 2 * s, 10 * s); g.globalAlpha = 1
    g.save(); g.translate(X(0), Y(from + 5 - los)); if (!up) g.rotate(Math.PI)
    g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `700 ${6.4 * s}px ${FONT}`; g.fillText(look.word.toUpperCase(), 0, 0.3 * s, 46 * s); g.restore()
  }
  g.save()
  const pat = g.createPattern(turf(), 'repeat')!
  pat.setTransform(new DOMMatrix().translate(X(0), Y(-los)))
  g.fillStyle = pat; g.fillRect(0, 0, w, h); g.restore()
  // Out of bounds
  g.fillStyle = 'rgba(10,40,18,.45)'
  g.fillRect(0, 0, X(-HALF), h); g.fillRect(X(HALF), 0, w, h)

  // Lines
  const white = 'rgba(255,255,255,.86)'
  const lw = Math.max(1, 0.13 * s)
  g.fillStyle = white
  g.fillRect(X(-HALF) - 0.9 * s, Y(110 - los), 0.9 * s, 120 * s); g.fillRect(X(HALF), Y(110 - los), 0.9 * s, 120 * s)
  for (let yd = 0; yd <= 100; yd++) {
    const y = yd - los
    if (y > top + 3 || y < bot - 3) continue
    if (yd % 5 === 0) g.fillRect(X(-HALF), Y(y) - lw / 2, HALF * 2 * s, yd % 100 === 0 ? lw * 1.8 : lw)
    else for (const x of [-HALF + 0.3, -3.4, 2.75, HALF - 0.95]) g.fillRect(X(x), Y(y) - lw / 2, 0.65 * s, lw)
    if (yd % 10 === 0 && yd > 0 && yd < 100) {
      const n = String(yd > 50 ? 100 - yd : yd)
      g.font = `700 ${2.9 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'
      for (const side of [-1, 1]) {
        g.save(); g.translate(X(side * 15.6), Y(y)); g.rotate(side * -Math.PI / 2)
        g.fillText(n[0], -1.05 * s, 0); g.fillText(n[1], 1.05 * s, 0); g.restore()
      }
    }
  }
  // Broadcast-style lines
  const band = (y: number, c: string) => { g.fillStyle = c; g.fillRect(X(-HALF), Y(y) - 0.14 * s, HALF * 2 * s, Math.max(2, 0.28 * s)) }
  band(0, 'rgba(38,110,235,.9)')
  const togo = los >= 90 ? null : sc.sim.yards <= 3 && sc.spec.gain < 2 ? 1 : 10
  if (togo) band(togo, 'rgba(255,214,0,.92)')

  const focus = new Set<PlayerId>(sc.selected ? [sc.selected] : sc.focus)

  // Assignments
  if (sc.lines) {
    const fade = Math.max(0.28, 1 - Math.max(0, t) * 0.55)
    for (const id of OFF) {
      const st = sim.start[id]
      const pts = pathOf(sc.spec, id, st)
      if (!pts.length || (id === 'QB' && !sc.spec.qbRun)) continue
      const route = sc.spec.routes?.[id]
      const on = focus.has(id)
      g.globalAlpha = on ? 1 : fade * 0.8
      path(g, [st, ...extend(st, pts, route?.end !== 'sit', !!route)].map(p => ({ x: X(p.x), y: Y(p.y) })), on ? '#ffe14a' : '#fff', Math.max(1.6, (on ? 0.3 : 0.2) * s), route ? (route.end === 'sit' ? 'stop' : 'arrow') : 'arrow', !!sc.spec.run?.fake && sc.spec.run.by === id)
    }
    g.globalAlpha = 1
  }

  // Focus rings under the players
  ALL.forEach((id, n) => {
    if (!focus.has(id)) return
    const p = f.at(n)
    g.fillStyle = 'rgba(255,225,74,.28)'; g.strokeStyle = '#ffe14a'; g.lineWidth = Math.max(1.5, 0.16 * s)
    g.beginPath(); g.arc(X(p.x), Y(p.y), 1.35 * s, 0, 7); g.fill(); g.stroke()
  })

  // Players
  const back = frameAt(sim, t - 0.12), fwd = frameAt(sim, t + 0.12)
  ALL.forEach((id, n) => {
    const p = f.at(n), a = back.at(n), b = fwd.at(n)
    const dx = b.x - a.x, dy = b.y - a.y, moving = Math.hypot(dx, dy) > 0.25
    const ang = moving ? Math.atan2(dx, dy) : isOff(id) ? 0 : Math.PI
    player(g, X(p.x), Y(p.y), s, ang, isOff(id) ? look.off : look.def, moving ? Math.sin(t * 17 + n) : 0)
  })

  // Ball
  const [bx, by, bz] = f.ball
  const px = X(bx), py = Y(by)
  if (!f.holder) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px + bz * 0.25 * s, py + bz * 0.12 * s, 0.5 * s, 0.3 * s, 0, 0, 7); g.fill() }
  const r = (0.5 + Math.min(bz, 7) * 0.05) * s
  g.save(); g.translate(px, py - bz * 0.22 * s)
  const n1 = frameAt(sim, t + 0.05).ball
  g.rotate(Math.atan2(-(n1[1] - by), n1[0] - bx || 0.001))
  g.fillStyle = '#7a3b17'; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, 0.09 * s)
  g.beginPath(); g.ellipse(0, 0, r * 1.15, r * 0.72, 0, 0, 7); g.fill(); g.stroke()
  g.beginPath(); g.moveTo(-r * 0.45, 0); g.lineTo(r * 0.45, 0); g.stroke(); g.restore()

  // Labels
  if (sc.labels) {
    const size = Math.max(10, Math.min(15, 1.05 * s))
    g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    ALL.forEach((id, n) => {
      // Linemen are packed together once the play starts, so only name the ones that matter.
      if (t > 0.3 && n > 0 && n < 6 && !focus.has(id)) return
      const p = f.at(n), y = Y(p.y) + (isOff(id) ? 1 : -1) * (0.95 * s + size * 0.55)
      g.lineWidth = 3; g.strokeStyle = 'rgba(6,28,12,.85)'; g.strokeText(sim.start[id].label, X(p.x), y)
      g.fillStyle = focus.has(id) ? '#ffe14a' : '#fff'; g.fillText(sim.start[id].label, X(p.x), y)
    })
  }

  // Stadium light falling off toward the edges
  const lg = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.35, w / 2, h * 0.55, Math.max(w, h) * 0.75)
  lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,18,8,.38)')
  g.fillStyle = lg; g.fillRect(0, 0, w, h)
}

function player(g: CanvasRenderingContext2D, x: number, y: number, s: number, ang: number, k: Kit, stride: number) {
  const u = s * 0.98
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 0.22 * u, y + 0.26 * u, 0.86 * u, 0.66 * u, 0, 0, 7); g.fill()
  g.save(); g.translate(x, y); g.rotate(ang)
  // Cleats, swinging with the stride
  g.fillStyle = '#e9e9e9'
  g.fillRect(-0.36 * u, -0.28 * u - stride * 0.42 * u, 0.24 * u, 0.55 * u); g.fillRect(0.12 * u, -0.28 * u + stride * 0.42 * u, 0.24 * u, 0.55 * u)
  // Arms and shoulder pads
  g.fillStyle = k.jersey; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(0.8, 0.07 * u)
  g.beginPath(); g.ellipse(-0.72 * u, -0.22 * u + stride * 0.2 * u, 0.2 * u, 0.36 * u, 0.25, 0, 7); g.ellipse(0.72 * u, -0.22 * u - stride * 0.2 * u, 0.2 * u, 0.36 * u, -0.25, 0, 7); g.fill()
  g.beginPath(); g.ellipse(0, 0, 0.84 * u, 0.44 * u, 0, 0, 7); g.fill(); g.stroke()
  // Helmet with a center stripe and facemask
  g.fillStyle = k.helmet; g.strokeStyle = 'rgba(0,0,0,.45)'
  g.beginPath(); g.arc(0, -0.06 * u, 0.39 * u, 0, 7); g.fill(); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-0.05 * u, -0.42 * u, 0.1 * u, 0.7 * u)
  g.strokeStyle = 'rgba(30,30,30,.8)'; g.lineWidth = Math.max(1, 0.09 * u)
  g.beginPath(); g.arc(0, -0.1 * u, 0.44 * u, -2.3, -0.84); g.stroke()
  g.restore()
}

/** Extends a "keep running" route a little so the arrow shows its direction. */
export function extend(start: V, pts: V[], go: boolean, isRoute: boolean): V[] {
  if (!go || !isRoute) return pts
  const out = pts.map(p => ({ ...p }))
  const last = out[out.length - 1], prev = out[out.length - 2] ?? start
  const n = Math.hypot(last.x - prev.x, last.y - prev.y) || 1
  if (n > 16) { last.x = prev.x + ((last.x - prev.x) / n) * 16; last.y = prev.y + ((last.y - prev.y) / n) * 16 }
  last.x = Math.max(-HALF + 1, Math.min(HALF - 1, last.x))
  return out
}

function path(g: CanvasRenderingContext2D, p: V[], c: string, lw: number, end: 'arrow' | 'stop', dashed: boolean) {
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'
  g.setLineDash(dashed ? [lw * 3, lw * 3] : [])
  g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); g.setLineDash([])
  const a = p[p.length - 2], b = p[p.length - 1], an = Math.atan2(b.y - a.y, b.x - a.x), r = lw * 3.2
  if (end === 'stop') { g.beginPath(); g.moveTo(b.x + Math.cos(an + 1.57) * r, b.y + Math.sin(an + 1.57) * r); g.lineTo(b.x - Math.cos(an + 1.57) * r, b.y - Math.sin(an + 1.57) * r); g.stroke(); return }
  g.beginPath(); g.moveTo(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r)
  g.lineTo(b.x + Math.cos(an + 2.4) * r, b.y + Math.sin(an + 2.4) * r); g.lineTo(b.x + Math.cos(an - 2.4) * r, b.y + Math.sin(an - 2.4) * r); g.fill()
}

/** Start positions only, for play-art thumbnails: much cheaper than simulating. */
export function lineup(spec: OffSpec, callId: string) {
  const off = offenseSpots(spec)
  return { off, def: alignDefense(callId, off), OFF, DEF }
}
