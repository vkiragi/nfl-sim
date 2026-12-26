import { CALLS } from '../data/defense'
import { FORMATIONS } from '../data/formations'
import { ROUTE_INFO } from '../data/routes'
import { ALL, DEF, OFF, isOff } from './types'
import type { Assign, DefId, DefPlay, Frame, OffId, OffSpec, PlayerId, Sim, Spot, V } from './types'

const DT = 1 / 30
const T0 = -1.6
const OL: OffId[] = ['LT', 'LG', 'C', 'RG', 'RT']
const HALF = 26.65

const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

interface Body {
  id: PlayerId; x: number; y: number; vx: number; vy: number
  max: number; wp: number; stun: number; shed: number; engaged: boolean
}
interface Flight { from: V; to: V; t0: number; t1: number; h: number; kind: 'snap' | 'throw' | 'pitch' | 'loose'; who: PlayerId | null }
export interface Opts { spec: OffSpec; result?: DefPlay['result']; free?: DefId[]; wins?: DefPlay['wins']; callId?: string; /** Free matchup: nothing is scripted, so the outcome is whatever the players produce. */ loose?: boolean }

const isDL = (id: PlayerId) => id === 'E1' || id === 'E2' || id === 'T1' || id === 'T2'
const topSpeed = (id: PlayerId) => {
  if (OL.includes(id as OffId)) return 5.6
  if (id === 'T1' || id === 'T2') return 5.6
  if (id === 'E1' || id === 'E2') return 6.5
  if (id === 'W' || id === 'M') return 7.2
  if (id === 'QB') return 6.6
  if (id === 'TE') return 7.2
  if (id === 'RB') return 7.7
  return 8
}

export function alignDefense(callId: string, off: Record<OffId, Spot>): Record<DefId, Spot> {
  const call = CALLS[callId]
  const wide = (['X', 'Z', 'H', 'TE', 'RB'] as OffId[]).map(id => off[id]).filter(s => Math.abs(s.x) > 6).sort((a, b) => a.x - b.x)
  const left = wide[0] ?? off.X
  const right = wide[wide.length - 1] ?? off.Z
  const slot = wide.filter(s => s !== left && s !== right).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0]
  const teTight = Math.abs(off.TE.x) < 6
  const e2x = teTight ? 6.1 : 4.6
  const e1x = off.H.x < -4 && off.H.x > -6 ? -6.1 : -4.6
  const s = {} as Record<DefId, Spot>
  const put = (id: DefId, x: number, y: number, label: string) => { s[id] = { x, y, label } }
  if (call.front === 'odd') {
    put('E1', e1x - 0.4, 0.9, 'OLB'); put('T1', -2.7, 0.8, 'DE'); put('N', 0, 0.7, 'NT'); put('T2', 2.7, 0.8, 'DE'); put('E2', e2x + 0.4, 0.9, 'OLB')
    put('W', -1.8, 4.6, 'ILB'); put('M', 2, 4.6, 'ILB')
  } else {
    const mug = call.front === 'mug'
    put('E1', e1x, 0.9, 'DE'); put('T1', mug ? -2.6 : -0.9, 0.8, 'DT'); put('T2', 2.6, 0.8, 'DT'); put('E2', e2x, 0.9, 'DE')
    put('W', mug ? -0.8 : -2.9, mug ? 1.1 : 4.8, 'LB'); put('M', mug ? 0.8 : 1.6, mug ? 1.1 : 4.8, 'LB')
    if (call.front === 'base' || !slot) put('N', off.H.x < -4 && off.H.x > -6 ? -7 : 5.6, 4.4, call.front === 'base' ? 'LB' : 'NB')
    else put('N', slot.x * 0.94, 5, 'NB')
  }
  put('C1', left.x + 0.6, 6.5, 'CB'); put('C2', right.x - 0.6, 6.5, 'CB')
  const twoHigh = [call.assign.FS, call.assign.SS].every(a => a.k === 'deep')
  put('FS', twoHigh ? -8 : 0, twoHigh ? 12.5 : 14, 'S')
  put('SS', twoHigh ? 8 : teTight ? 7.5 : 9, twoHigh ? 12.5 : 8.5, 'S')
  for (const id of DEF) {
    const a = call.assign[id]
    if (a.k === 'man' && !isDL(id)) {
      const m = off[a.on]
      if (Math.abs(m.x) > 6.5) { s[id].x = m.x * 0.97; s[id].y = id === 'SS' || id === 'FS' ? 7 : 5.5 }
    }
    const o = call.spots?.[id]
    if (o) { s[id].x = o[0]; s[id].y = o[1] }
  }
  // Nobody lines up on top of a teammate.
  for (let i = 0; i < 4; i++) for (const a of DEF) for (const b of DEF) {
    if (a >= b) continue
    const d = dist(s[a], s[b])
    if (d < 1.5) { const m = isDL(b) ? a : b; s[m].y += 1.6 - d; s[m].x += s[m].x >= 0 ? 0.3 : -0.3 }
  }
  return s
}

export function offenseSpots(spec: OffSpec): Record<OffId, Spot> {
  const base = FORMATIONS[spec.formation].spots
  const out = {} as Record<OffId, Spot>
  for (const id of OFF) {
    const o = spec.spots?.[id]
    out[id] = { ...base[id], ...(o ? { x: o[0], y: o[1] } : {}) }
  }
  return out
}

/** Absolute points of a player's route or run path. */
export function pathOf(spec: OffSpec, id: OffId, start: V): V[] {
  const route = spec.routes?.[id]
  if (route) {
    const s = route.abs ? 1 : start.x > 0 ? -1 : 1
    return route.pts.map(([dx, dy]) => ({ x: start.x + dx * s, y: start.y + dy }))
  }
  if (spec.run?.by === id) return spec.run.path.map(([x, y]) => ({ x, y }))
  if (id === 'QB') return (spec.qb ?? []).map(([x, y]) => ({ x, y }))
  const pull = spec.pulls?.[id]
  return pull ? pull.via.map(([x, y]) => ({ x, y })) : []
}

/** Pairs blockers with defenders, nearest first. */
function blockPlan(spec: OffSpec, callId: string, start: Record<PlayerId, Spot>, free: DefId[]) {
  const call = CALLS[callId]
  const plan: Partial<Record<OffId, DefId>> = {}
  const skip = new Set<DefId>([...(spec.leave ?? []), ...free])
  const taken = new Set<DefId>()
  for (const [b, p] of Object.entries(spec.pulls ?? {})) { plan[b as OffId] = p!.to; taken.add(p!.to) }
  for (const [b, d] of Object.entries(spec.assign ?? {})) { plan[b as OffId] = d!; taken.add(d!) }
  const busy = (id: OffId) => id === 'QB' || !!plan[id] || !!spec.routes?.[id] || spec.run?.by === id
  const pass = spec.block === 'pass'
  const targets = DEF.filter(id => !skip.has(id) && (pass ? call.assign[id].k === 'rush' : true))
  const shift = pass ? 0 : (spec.dir ?? 0) * (spec.block === 'zone' ? 0.9 : -0.5)
  const pairs: [number, OffId, DefId][] = []
  for (const b of OFF) {
    if (busy(b)) continue
    const lineman = OL.includes(b)
    for (const d of targets) {
      const s = start[b], e = start[d]
      const dx = Math.abs(s.x + shift - e.x)
      if (lineman && (dx > (pass ? 7 : 4.6) || e.y > 7)) continue
      pairs.push([dx + Math.abs(s.y - e.y) * (pass ? 0.2 : 0.75) + (b === 'RB' ? 3 : 0), b, d])
    }
  }
  pairs.sort((a, b) => a[0] - b[0])
  for (const [, b, d] of pairs) if (!plan[b] && !taken.has(d)) { plan[b] = d; taken.add(d) }
  // Neighbouring linemen never cross paths to reach each other's man.
  for (let n = 0; n < 4; n++) for (let i = 0; i < 4; i++) {
    const a = OL[i], b = OL[i + 1], da = plan[a], db = plan[b]
    if (da && db && !spec.pulls?.[a] && !spec.pulls?.[b] && !spec.assign?.[a] && !spec.assign?.[b] && start[da].x > start[db].x) { plan[a] = db; plan[b] = da }
  }
  // Spare blockers double-team the closest lineman.
  for (const [, b, d] of pairs) if (!plan[b]) plan[b] = d
  return plan
}

function run(o: Opts, aim: { t: number; arrive: number; p: V } | null): Sim {
  const { spec, result } = o
  const callId = o.callId ?? spec.vs
  const call = CALLS[callId]
  const offS = offenseSpots(spec)
  const start = { ...offS, ...alignDefense(callId, offS) } as Record<PlayerId, Spot>
  const plan = blockPlan(spec, callId, start, o.free ?? [])
  const blockersOf = {} as Partial<Record<DefId, OffId[]>>
  for (const [b, d] of Object.entries(plan)) (blockersOf[d!] ??= []).push(b as OffId)
  const los = spec.los ?? 35
  const goal = 100 - los

  const body = {} as Record<PlayerId, Body>
  for (const id of ALL) body[id] = { id, x: start[id].x, y: start[id].y, vx: 0, vy: 0, max: topSpeed(id), wp: 0, stun: -9, shed: Infinity, engaged: false }
  const paths = {} as Record<OffId, V[]>
  for (const id of OFF) paths[id] = pathOf(spec, id, start[id])

  const frames: Frame[] = []
  const events: Record<string, number> = { presnap: T0, snap: 0 }
  let holder: PlayerId | null = null
  let ball: [number, number, number] = [0, -0.2, 0.1]
  let flight = null as Flight | null
  let carrier: PlayerId | null = null // set once somebody is running with the ball past the exchange
  let since = 0
  let over: number | null = null
  let outcome: Sim['outcome'] = 'tackle'
  let broken = 0
  const breaks: Sim['breaks'] = []
  let separation: number | null = null
  let tackler: PlayerId | null = null
  let spotY = 0
  const isRunCall = !!spec.run && !spec.run.fake
  const underCenter = start.QB.y > -2

  // Under center, the back waits so that he and the quarterback reach the exchange together.
  let meshDelay = 0
  if (spec.run && !spec.run.pitch && paths.QB.length) {
    const eta = (id: OffId, p: V, sp: number) => dist(start[id], p) / sp + 0.12
    meshDelay = Math.max(0, eta('QB', paths.QB[0], 5.2) - eta(spec.run.by, paths[spec.run.by][0], topSpeed(spec.run.by) * 0.86) + (paths.QB.length === 1 ? 0.12 : -0.05))
  }

  const steer = (b: Body, to: V, speed: number, arrive = false) => {
    const dx = to.x - b.x, dy = to.y - b.y
    const d = Math.hypot(dx, dy)
    let sp = Math.min(speed, b.max * 1.25)
    if (arrive) sp = Math.min(sp, d * 3.2)
    const tx = d > 0.02 ? (dx / d) * sp : 0, ty = d > 0.02 ? (dy / d) * sp : 0
    const ax = tx - b.vx, ay = ty - b.vy
    const a = Math.hypot(ax, ay), lim = 19 * DT
    const k = a > lim ? lim / a : 1
    b.vx += ax * k; b.vy += ay * k
  }
  const follow = (b: Body, pts: V[], speed: number, end: 'go' | 'sit') => {
    while (b.wp < pts.length && dist(b, pts[b.wp]) < 0.55) b.wp++
    if (b.wp < pts.length) { steer(b, pts[b.wp], speed, end === 'sit' && b.wp === pts.length - 1); return }
    if (end === 'sit' || !pts.length) { steer(b, b, 0); return }
    const last = pts[pts.length - 1], prev = pts[pts.length - 2] ?? start[b.id]
    const dx = last.x - prev.x, dy = last.y - prev.y, n = Math.hypot(dx, dy) || 1
    // Keep running, but bend upfield rather than out of bounds.
    const nx = Math.abs(b.x) > HALF - 2.5 && Math.sign(dx) === Math.sign(b.x) ? 0 : dx / n
    steer(b, { x: b.x + nx * 5, y: b.y + (nx === 0 ? 5 : (dy / n) * 5) }, speed)
  }
  const startFlight = (kind: 'snap' | 'throw' | 'pitch' | 'loose', to: V, t: number, dur: number, who: PlayerId | null, h: number) => {
    flight = { from: { x: ball[0], y: ball[1] }, to, t0: t, t1: t + dur, h, kind, who }
    holder = null
  }
  const run2 = (b: Body, t: number) => {
    // Open-field running: head upfield, drift away from unblocked defenders, stay in bounds.
    let sx = 0
    for (const id of DEF) {
      const d = body[id]
      if (d.engaged || d.stun > t) continue
      const dy = d.y - b.y, dx = b.x - d.x, r = Math.hypot(dx, dy)
      if (dy > -0.5 && r < 7) sx += (dx >= 0 ? 1 : -1) * (1 - r / 7) * 0.9
    }
    if (b.x > HALF - 4) sx = Math.min(sx, -0.25)
    if (b.x < -HALF + 4) sx = Math.max(sx, 0.25)
    steer(b, { x: b.x + clamp(sx, -0.75, 0.75) * 5, y: b.y + 5 }, b.max * (b.y > (o.loose ? 12 : spec.gain) ? 0.92 : 1))
  }

  const reactAt = (id: DefId, t: number) => {
    // When does this defender recognise where the ball really is?
    const a = call.assign[id]
    const extra = a.k === 'deep' ? 0.55 : id === 'C1' || id === 'C2' ? 0.6 : a.k === 'man' ? 0.4 : 0.15
    const key = events.catch ?? (carrier ? since : isRunCall || spec.qbRun ? (events.handoff ?? 0.45) : Infinity)
    const bait = spec.bait?.[id]
    return t > key + extra && (!bait || t > bait.until || bait.on === undefined && t > bait.until)
  }

  const maxT = 13
  for (let i = 0; ; i++) {
    const t = T0 + i * DT
    if (t >= 0 && !flight && holder === null && events.live === undefined) {
      events.live = t
      startFlight('snap', { x: body.QB.x, y: body.QB.y }, t, underCenter ? 0.08 : 0.32, 'QB', underCenter ? 0.3 : 0.9)
    }

    if (t < 0) {
      if (spec.motion) {
        const m = spec.motion, b = body[m.who], k = clamp((t - T0 - 0.15) / (-T0 - 0.15), 0, 1)
        const sx = start[m.who].x, sy = start[m.who].y
        b.x = m.from[0] + (sx - m.from[0]) * k; b.y = m.from[1] + (sy - m.from[1]) * k
        if (k > 0.98) { b.vx = (sx - m.from[0]) / 1.45; b.vy = (sy - m.from[1]) / 1.45 }
      }
    } else if (over === null) {
      const thrown = events.throw !== undefined
      const qb = body.QB
      const focus: V = carrier ? body[carrier] : qb

      // --- Offense ---
      for (const id of OFF) {
        const b = body[id]
        if (carrier === id) {
          const pts = paths[id]
          const scripted = id === spec.run?.by || (id === 'QB' && spec.qbRun)
          if (scripted && b.wp < pts.length) follow(b, pts, b.max * 0.95, 'go')
          else if (t > since + 0.12) run2(b, t)
          continue
        }
        if (id === 'QB') {
          if (thrown || (events.handoff !== undefined && !spec.run?.fake && !spec.qbRun && b.wp >= paths.QB.length)) steer(b, b, 0)
          else if (t > 0.05) follow(b, paths.QB, spec.qbRun ? b.max : 5.4, spec.qbRun ? 'go' : 'sit')
          continue
        }
        const catching = flight && flight.kind === 'throw' && flight.who === id
        const route = spec.routes?.[id]
        if (route || spec.run?.by === id) {
          if (catching && flight!.t1 - t < 0.25) { steer(b, flight!.to, b.max, true); continue }
          const delay = route?.delay ?? (spec.run?.by === id ? Math.max(spec.run.delay ?? 0, meshDelay) : 0)
          if (t < delay) { steer(b, b, 0); continue }
          if (carrier && events.catch !== undefined && carrier !== id) { steer(b, { x: b.x, y: b.y + 5 }, 3); continue }
          follow(b, paths[id], b.max * (route?.speed ?? (spec.run?.by === id ? 0.86 : 0.95)), route?.end ?? 'go')
          continue
        }
        const foe = plan[id]
        if (b.wp < paths[id].length) { follow(b, paths[id], b.max, 'go'); continue }
        if (!foe) { steer(b, b, 0); continue }
        const d = body[foe]
        if (d.stun > t || d.shed <= t) { steer(b, { x: d.x, y: d.y }, 2.5); continue }
        const to = focus, n = dist(d, to) || 1
        const at = { x: d.x + ((to.x - d.x) / n) * 0.85, y: d.y + ((to.y - d.y) / n) * 0.85 }
        if (spec.block === 'pass') {
          // Get between the rusher and the quarterback, giving ground slowly.
          steer(b, { x: at.x, y: Math.min(at.y, start[id].y - 0.3) }, 6, true)
        } else steer(b, at, b.max, dist(b, at) < 1)
      }

      // --- Defense ---
      for (const id of DEF) {
        const b = body[id]
        const a: Assign = call.assign[id]
        if (b.stun > t) { b.vx *= 0.8; b.vy *= 0.8; b.engaged = false; continue }
        const win = o.wins?.[id]
        const blockers = (blockersOf[id] ?? []).filter(x => dist(body[x], b) < 1.35)
        const was = b.engaged
        b.engaged = blockers.length > 0 && t < b.shed && !(win !== undefined && t > win)
        if (b.engaged) {
          if (!was && b.shed === Infinity) b.shed = t + (spec.block === 'pass' ? 6 : isDL(id) || (id === 'N' && call.front === 'odd') ? 3.2 : 2.6)
          if (win !== undefined) b.shed = Math.min(b.shed, win)
          const n = dist(b, focus) || 1
          const pass = spec.block === 'pass' && !carrier
          const push = pass ? (n > 2.6 ? 0.75 : 0.05) : 0
          const drive = pass ? { x: 0, y: 0 } : { x: (spec.dir ?? 0) * (spec.block === 'zone' ? 1.1 : -0.35), y: 0.85 }
          const tx = ((focus.x - b.x) / n) * push + drive.x, ty = ((focus.y - b.y) / n) * push + drive.y
          b.vx += (tx - b.vx) * 0.25; b.vy += (ty - b.vy) * 0.25
          continue
        }
        const pursue = (boost = 1) => {
          const c = carrier ?? 'QB'
          const cb = body[c], lead = clamp(dist(b, cb) / b.max, 0, 1.3)
          // Once the play has made its point, the defense closes a little faster so runs end naturally.
          const late = cb.y > (o.loose ? 12 : spec.gain) && !result ? 1.12 : 1
          steer(b, { x: cb.x + cb.vx * lead, y: cb.y + cb.vy * lead }, b.max * boost * late)
        }
        // Scripted finisher closes on the pass.
        if (thrown && !events.catch && flight && flight.kind === 'throw') {
          const left = flight.t1 - t
          if (result && result.by === id && (result.type === 'int' || result.type === 'incomplete')) {
            steer(b, flight.to, clamp(dist(b, flight.to) / Math.max(left, 0.1), 3, b.max * 1.2)); continue
          }
          if (t > events.throw + 0.35 && a.k !== 'man') { steer(b, { x: flight.to.x, y: flight.to.y + 1 }, b.max * 0.8, true); continue }
        }
        if (carrier && reactAt(id, t)) { pursue(); continue }
        const bait = spec.bait?.[id]
        if (bait && t < bait.until) {
          const p = bait.on ? body[bait.on] : { x: bait.pt![0], y: bait.pt![1] }
          steer(b, p, b.max * 0.75, true); continue
        }
        if (!thrown && !carrier && (isRunCall || spec.qbRun) && reactAt(id, t)) {
          const target = spec.run && !spec.qbRun ? body[spec.run.by] : qb
          steer(b, { x: target.x + target.vx * 0.5, y: Math.max(target.y + 1.5, -1) }, b.max * 0.8); continue
        }
        if (a.k === 'rush') {
          if (t < (a.delay ?? 0)) { steer(b, b, 0); continue }
          if (thrown) { steer(b, b, 0); continue }
          const via = a.via ?? []
          while (b.wp < via.length && dist(b, { x: via[b.wp][0], y: via[b.wp][1] }) < 0.7) b.wp++
          if (b.wp < via.length) steer(b, { x: via[b.wp][0], y: via[b.wp][1] }, b.max * 0.85)
          else steer(b, isRunCall && !carrier ? { x: b.x, y: -1.5 } : qb, b.max * (isRunCall ? 0.6 : isDL(id) || id === 'N' && call.front === 'odd' ? 0.78 : 0.92))
        } else if (a.k === 'spy') {
          steer(b, { x: qb.x, y: 4.5 }, 6, true)
        } else if (a.k === 'man') {
          const m = body[a.on]
          const open = spec.throw?.to === a.on && !result
          const lag = open ? (o.loose ? 0.24 : 0.34) : o.loose ? 0.24 : 0.12
          const cushion = clamp(b.y - m.y, 0, open ? 1.2 : 0.9)
          const moving = Math.hypot(m.vx, m.vy) > 1 || t > 0.8
          if (m.y < 0.5 && !spec.routes?.[a.on]) steer(b, { x: m.x * 0.7, y: 4 }, 4, true)
          else if (!moving) steer(b, b, 0)
          else if (b.y - m.y > 3.2) steer(b, { x: m.x - m.vx * lag, y: b.y + (m.vy > 3 ? 3 : -3) }, clamp(m.vy, 2.5, 5.2))
          else steer(b, { x: m.x - m.vx * lag, y: m.y + cushion - m.vy * lag * 0.6 }, b.max * (open || o.loose ? 0.97 : 1.04), true)
        } else {
          let threat: Body | null = null, best = Infinity
          for (const r of ['X', 'Z', 'H', 'TE', 'RB'] as OffId[]) {
            if (!spec.routes?.[r]) continue
            const m = body[r]
            const reach = a.k === 'deep' ? (Math.abs(m.x - a.x) < 9 && m.y > 7 ? 30 - m.y : Infinity) : Math.hypot(m.x - a.x, m.y - a.y)
            if (reach < best) { best = reach; threat = m }
          }
          if (a.k === 'deep') {
            const hasT = threat && best < Infinity
            steer(b, hasT ? { x: a.x + (threat!.x - a.x) * 0.55, y: Math.max(a.y, threat!.y + 2.2) } : { x: a.x, y: a.y }, b.max * 0.88, true)
          } else {
            const k = threat && best < a.r + 2.5 && t > 0.9 ? Math.min(0.75, a.r / Math.max(best, 0.1)) : 0
            steer(b, threat ? { x: a.x + (threat.x - a.x) * k, y: a.y + (threat.y - a.y) * k } : a, b.max * 0.82, true)
          }
        }
      }

      // --- Move, then keep opponents from overlapping ---
      for (const id of ALL) { const b = body[id]; b.x += b.vx * DT; b.y += b.vy * DT }
      for (let p = 0; p < ALL.length; p++) for (let q = p + 1; q < ALL.length; q++) {
        const A = body[ALL[p]], B = body[ALL[q]]
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01
        if (d > 0.8) continue
        // Path runners keep their line so pass timing is exact; whoever is in the way gives ground.
        const fixed = (id: PlayerId) => isOff(id) && (!!spec.routes?.[id] || spec.run?.by === id || id === 'QB')
        const fa = fixed(A.id) ? 0 : 1, fb = fixed(B.id) ? 0 : 1
        if (!fa && !fb) continue
        const m = (0.8 - d) / (fa + fb) * 0.6
        A.x -= (dx / d) * m * fa; A.y -= (dy / d) * m * fa
        B.x += (dx / d) * m * fb; B.y += (dy / d) * m * fb
      }

      // --- Ball ---
      if (flight) {
        const k = clamp((t - flight.t0) / (flight.t1 - flight.t0), 0, 1)
        const tgt = flight.kind === 'pitch' || flight.kind === 'snap' ? body[flight.who!] : flight.to
        ball = [flight.from.x + (tgt.x - flight.from.x) * k, flight.from.y + (tgt.y - flight.from.y) * k, 1 + Math.sin(Math.PI * k) * flight.h - (flight.kind === 'loose' ? k : 0)]
        if (k >= 1) {
          const f: Flight = flight
          flight = null
          if (f.kind === 'snap') { holder = 'QB'; if (spec.qbRun && !spec.run) { carrier = 'QB'; since = t; events.keep = t } }
          else if (f.kind === 'pitch') { holder = f.who; carrier = f.who; since = t }
          else if (f.kind === 'throw') {
            separation = Math.min(...DEF.map(d => Math.hypot(body[d].x - ball[0], body[d].y - ball[1])))
            if (result?.type === 'int') { holder = result.by; events.catch = t; events.int = t; outcome = 'int'; tackler = result.by; over = t + 0.9; carrier = null }
            else if (result?.type === 'incomplete') {
              events.breakup = t; outcome = 'incomplete'; tackler = result.by
              const dx = body[result.by].vx, dy = body[result.by].vy
              startFlight('loose', { x: ball[0] + dx * 0.35, y: ball[1] + dy * 0.35 + 1 }, t, 0.55, null, 0.6)
            } else if (o.loose && separation < 1.5) {
              const near = DEF.reduce((m, d) => (Math.hypot(body[d].x - ball[0], body[d].y - ball[1]) < Math.hypot(body[m].x - ball[0], body[m].y - ball[1]) ? d : m))
              tackler = near
              // A zone defender watching the quarterback can pick it off; a man defender usually just knocks it down.
              if (separation < 0.5 && call.assign[near].k !== 'man') { holder = near; events.catch = t; events.int = t; outcome = 'int'; over = t + 0.9; carrier = null }
              else { events.breakup = t; outcome = 'incomplete'; startFlight('loose', { x: ball[0] + body[near].vx * 0.35, y: ball[1] + body[near].vy * 0.35 + 1 }, t, 0.55, null, 0.6) }
            } else { holder = f.who; carrier = f.who; since = t; events.catch = t }
          } else over = t + 0.4
        }
      }
      if (holder === 'QB' && !carrier) {
        const r = spec.run
        if (r && events.handoff === undefined && t > 0.2) {
          const b = body[r.by]
          if (r.pitch ? t > 0.35 : dist(b, qb) < (underCenter ? 1.6 : 1.3)) {
            events.handoff = t
            if (r.pitch) startFlight('pitch', b, t, 0.35, r.by, 0.5)
            else if (!r.fake) { holder = r.by; carrier = r.by; since = t }
            else if (spec.qbRun) { carrier = 'QB'; since = t + 0.1; events.keep = t }
          }
        }
        if (spec.throw && aim && !result?.type.startsWith('sa') && t >= aim.t && holder === 'QB') {
          events.throw = t
          startFlight('throw', aim.p, t, Math.max(0.2, aim.arrive - t), spec.throw.to, clamp((aim.arrive - t) ** 2 * 1.5, 0.15, 7))
        }
      }
      if (holder) { const h = body[holder]; ball = [h.x + 0.25, h.y + 0.1, 1] }

      // --- Whistle ---
      const c = carrier ?? (holder === 'QB' && !flight ? 'QB' : null)
      if (over === null && c && isOff(c)) {
        const cb = body[c]
        const grace = carrier && events.catch !== undefined ? 0.3 : 0.05
        for (const id of DEF) {
          const d = body[id]
          if (d.engaged || d.stun > t || dist(d, cb) > 0.95 || t < since + grace) continue
          const enough = result || o.loose ? true : cb.y >= spec.gain
          if (!carrier && !result && !o.loose) continue
          if (enough) { outcome = carrier ? 'tackle' : 'sack'; tackler = id; spotY = cb.y; events.end = t; over = t + 0.45; break }
          broken++; d.stun = t + 1; breaks.push({ id, t, x: cb.x, y: cb.y })
        }
        if (over === null && cb.y >= goal) { outcome = 'td'; spotY = goal; events.end = t; over = t + 0.6 }
        if (over === null && Math.abs(cb.x) > HALF) { outcome = 'oob'; spotY = cb.y; events.end = t; over = t + 0.4 }
      }
    } else {
      // Play is dead: everyone eases to a stop.
      for (const id of ALL) { const b = body[id]; b.vx *= 0.86; b.vy *= 0.86; b.x += b.vx * DT; b.y += b.vy * DT }
      if (holder) { const h = body[holder]; ball = [h.x + 0.25, h.y + 0.1, clamp(1 - (over - t < 0.3 ? 0.4 : 0), 0, 1)] }
    }

    const p = new Float32Array(44)
    ALL.forEach((id, n) => { p[n * 2] = body[id].x; p[n * 2 + 1] = body[id].y })
    frames.push({ p, ball: [...ball], holder })
    if ((over !== null && t >= over) || t > maxT) { events.end ??= t; break }
  }

  return {
    t0: T0, dt: DT, frames, events, outcome, start, los, broken, breaks, separation, tackler, target: events.throw !== undefined ? spec.throw!.to : null,
    yards: outcome === 'incomplete' || outcome === 'int' ? 0 : Math.round(spotY),
    jobs: describeJobs(o, callId, plan, start),
  }
}

function describeJobs(o: Opts, callId: string, plan: Partial<Record<OffId, DefId>>, start: Record<PlayerId, Spot>) {
  const { spec } = o
  const jobs = {} as Record<PlayerId, string>
  const names: Record<string, string> = { DE: 'defensive end', DT: 'defensive tackle', NT: 'nose tackle', LB: 'linebacker', ILB: 'inside linebacker', OLB: 'outside linebacker', NB: 'nickel back', CB: 'cornerback', S: 'safety', WR: 'receiver', TE: 'tight end', RB: 'running back', FB: 'fullback', QB: 'quarterback' }
  const nm = (id: PlayerId) => names[start[id].label] ?? start[id].label
  for (const id of OFF) {
    const r = spec.routes?.[id]
    if (id === 'QB') {
      jobs[id] = spec.throw ? `Runs the play and throws to the ${nm(spec.throw.to)}.` : spec.qbRun ? 'Keeps the ball and runs with it.' : spec.run?.pitch ? 'Pitches the ball to the running back.' : `Hands the ball to the ${nm(spec.run?.by ?? 'RB')}.`
    } else if (r) jobs[id] = ROUTE_INFO[r.k] ?? 'Runs a route.'
    else if (spec.run?.by === id) jobs[id] = spec.run.fake ? 'Fakes taking the handoff to freeze the defense.' : 'Takes the ball and follows the blocks.'
    else if (spec.pulls?.[id]) jobs[id] = `Pulls: leaves the usual spot and leads the way to block the ${nm(spec.pulls[id]!.to)}.`
    else if (plan[id]) jobs[id] = spec.block === 'pass' ? `Pass protection: keeps the ${nm(plan[id]!)} away from the quarterback.` : `Blocks the ${nm(plan[id]!)} to open space for the run.`
    else jobs[id] = 'Helps the nearest blocker.'
  }
  const call = CALLS[callId]
  for (const id of DEF) {
    const a = call.assign[id]
    if (a.k === 'rush') jobs[id] = !spec.qbRun && (!spec.run || spec.run.fake) ? 'Rushes the quarterback.' : 'Attacks the line, plugs a gap and looks for the runner.'
    else if (a.k === 'man') jobs[id] = `Man coverage: follows the ${nm(a.on)} everywhere.`
    else if (a.k === 'spy') jobs[id] = 'Spies the quarterback: mirrors every move to stop a scramble.'
    else jobs[id] = `Zone coverage: guards ${a.name}${!spec.run || spec.run.fake ? '' : ', then helps stop the run'}.`
    if (spec.leave?.includes(id)) jobs[id] += ' The offense leaves this player unblocked on purpose.'
  }
  return jobs
}

/** Finds where the receiver will be when the ball gets there, by running the play once without the throw. */
function solve(o: Opts): Sim {
  if (o.loose) return solveLoose(o)
  const th = o.spec.throw
  if (!th || o.result?.type === 'sack') return run(o, null)
  const dry = run({ ...o, result: undefined }, null)
  const qi = ALL.indexOf('QB') * 2, ri = ALL.indexOf(th.to) * 2
  const at = (t: number, i: number): V => { const f = dry.frames[Math.min(dry.frames.length - 1, Math.max(0, Math.round((t - T0) / DT)))]; return { x: f.p[i], y: f.p[i + 1] } }
  const from = at(th.at, qi)
  let arrive = th.at + 0.3
  for (; arrive < th.at + 3.5; arrive += DT) {
    const d = dist(from, at(arrive, ri))
    if (arrive - th.at >= Math.max(0.22, d / (d > 25 ? 19 : 21))) break
  }
  return run(o, { t: th.at, arrive, p: at(arrive, ri) })
}

/** Free matchup: the quarterback starts with his first choice, then looks for somebody open before the rush arrives. */
function solveLoose(o: Opts): Sim {
  const th = o.spec.throw
  if (!th) return run(o, null)
  const dry = run(o, null)
  const frame = (t: number) => dry.frames[Math.min(dry.frames.length - 1, Math.max(0, Math.round((t - T0) / DT)))].p
  const pos = (p: Float32Array, id: PlayerId): V => ({ x: p[ALL.indexOf(id) * 2], y: p[ALL.indexOf(id) * 2 + 1] })
  const pressure = dry.outcome === 'sack' ? dry.events.end : Infinity
  const call = CALLS[o.callId ?? o.spec.vs]
  const look = (to: OffId, at: number) => {
    const from = pos(frame(at), 'QB')
    let arrive = at + 0.22
    for (; arrive < Math.min(at + 3.2, pressure === Infinity ? 99 : pressure - DT); arrive += DT) {
      const d = dist(from, pos(frame(arrive), to))
      if (arrive - at >= Math.max(0.22, d / (d > 25 ? 19 : 21))) break
    }
    const f = frame(arrive), p = pos(f, to)
    const room = Math.min(...DEF.map(id => dist(pos(f, id), p) - (call.assign[id].k === 'man' ? 0 : Math.max(0, arrive - at - 0.35) * 5)))
    return { to, at, arrive, p, room: Math.abs(p.x) > HALF - 0.5 || p.y > 100 - (o.spec.los ?? 35) + 8 ? -1 : room }
  }
  // Routes are only readable once the pass gets there before the pocket breaks down.
  const inTime = (l: { arrive: number }) => l.arrive < pressure - 2 * DT
  const first = look(th.to, th.at)
  let best = first
  const fixed = !!o.spec.run && !o.spec.run.fake || Object.values(o.spec.routes ?? {}).some(r => r!.k === 'screen')
  if (!(first.room >= 2 && first.at < pressure - 0.1) && !fixed) {
    const others = (Object.keys(o.spec.routes ?? {}) as OffId[])
    const looks = [-0.4, 0, 0.35, 0.7, 1].map(d => th.at + d).filter(t => t > 0.9 && t < pressure - 0.15 && (events(dry) === undefined || t > events(dry)! + 0.3))
      .map(t => others.map(id => look(id, t)).filter(l => pressure === Infinity || inTime(l)).sort((a, b) => b.room - a.room)[0]).filter(Boolean)
    const open = looks.find(l => l.room >= 2.2)
    best = open ?? [...looks, first].sort((a, b) => b.room - a.room)[0]
  }
  return run({ ...o, spec: { ...o.spec, throw: { to: best.to, at: best.at } } }, { t: best.at, arrive: best.arrive, p: best.p })
}
const events = (s: Sim) => s.events.handoff

const cache = new Map<string, Sim>()
export function simulate(key: string, o: Opts): Sim {
  const hit = cache.get(key)
  if (hit) return hit
  const sim = solve(o)
  cache.set(key, sim)
  return sim
}

/** Resolves "throw-0.3" style moments to seconds. */
export function whenToTime(sim: Sim, w: string): number {
  const m = /^([a-z]+)([+-][\d.]+)?$/.exec(w)
  if (!m || sim.events[m[1]] === undefined) return NaN
  return clamp(sim.events[m[1]] + Number(m[2] ?? 0), sim.t0, sim.t0 + (sim.frames.length - 1) * sim.dt)
}
