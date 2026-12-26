import { CALLS } from './defense'
import { DEFPLAYS } from './defplays'
import { PASSES } from './passes'
import { RPOS } from './rpos'
import { RUNS } from './runs'
import { alignDefense, offenseSpots, simulate } from '../engine/sim'
import type { Opts } from '../engine/sim'
import { DEF, OFF } from '../engine/types'
import type { Beat, DefId, DefPlay, OffId, OffPlay, OffSpec, Play, PlayerId, Sim } from '../engine/types'

export const OFFENSE: OffPlay[] = [...RUNS, ...RPOS, ...PASSES]
export const PLAYS: Play[] = [...OFFENSE, ...DEFPLAYS]
export const OFFPLAY: Record<string, OffPlay> = Object.fromEntries(OFFENSE.map(p => [p.id, p]))
export const DEFPLAY: Record<string, DefPlay> = Object.fromEntries(DEFPLAYS.map(p => [p.id, p]))

/** Two-receiver and tight formations meet the 4-3 version of Cover 3. */
const HEAVY = ['ace', 'iform', 'close']
export const callFor = (off: OffPlay, def: DefPlay) => (def.call === 'cover3' && HEAVY.includes(off.spec.formation) ? 'cover3base' : def.call)
/** The defense a play's own lesson is written against. */
export const homeDefense = (off: OffPlay): DefPlay => DEFPLAYS.find(d => callFor(off, d) === off.spec.vs)!

export interface Matchup {
  off: OffPlay
  def: DefPlay
  opts: Opts
  sim: Sim
  beats: Beat[]
  /** offense or defense: a written lesson built to show that side succeeding. open: simulated freely. */
  mode: 'offense' | 'defense' | 'open'
}

const PLAIN: Record<string, string> = { throw: 'Throw it', give: 'Hand it off', keep: 'Keep it' }
export const variantsOf = (off: OffPlay, def: DefPlay): { id: string; label: string }[] =>
  modeOf(off, def) === 'defense' ? [] : (off.variants ?? []).map(v => ({ id: v.id, label: modeOf(off, def) === 'open' ? PLAIN[v.id] : v.label }))

function modeOf(off: OffPlay, def: DefPlay): Matchup['mode'] {
  if (def.against === off.id) return 'defense'
  return callFor(off, def) === off.spec.vs ? 'offense' : 'open'
}

export function matchup(off: OffPlay, def: DefPlay, variantId?: string): Matchup {
  const mode = modeOf(off, def), callId = callFor(off, def)
  const v = off.variants?.find(x => x.id === variantId) ?? off.variants?.[0]
  const key = `${off.id}|${def.id}|${v?.id ?? ''}`
  let opts: Opts
  if (mode === 'defense') opts = { spec: { ...off.spec, ...def.over }, callId, result: def.result, free: def.free, wins: def.wins }
  else {
    const spec: OffSpec = { ...off.spec, ...v?.spec }
    opts = mode === 'offense' ? { spec } : { spec: { ...spec, bait: natural(off, spec, callId) }, callId, loose: true }
  }
  const sim = simulate(key, opts)
  const beats = mode === 'defense' ? def.beats : mode === 'offense' ? (v?.beats ?? off.beats) : describe(off, def, opts, sim)
  return { off, def, opts, sim, beats, mode }
}

/** How defenders react to fakes when nothing is scripted. */
function natural(off: OffPlay, spec: OffSpec, callId: string): OffSpec['bait'] {
  const call = CALLS[callId], out: NonNullable<OffSpec['bait']> = {}
  const zone = (id: DefId) => call.assign[id].k === 'zone'
  // Options: the read defender still makes the choice shown, unless his coverage says otherwise.
  if (off.cat === 'rpo') for (const [id, b] of Object.entries(spec.bait ?? {}) as [DefId, NonNullable<OffSpec['bait']>[DefId]][]) if (zone(id) || spec.leave?.includes(id)) out[id] = b
  // Play action and delayed runs: linebackers in zone react to the first thing they see.
  if (off.cat === 'pass' && spec.run?.fake) for (const id of ['W', 'M'] as DefId[]) if (zone(id)) out[id] = { pt: [id === 'W' ? -1.8 : 1.8, 2], until: 1.15 }
  if (off.id === 'draw' || off.id === 'counter') for (const id of ['W', 'M'] as DefId[]) if (zone(id)) out[id] = spec.bait?.[id]
  return out
}

/** Defenders close to the line, and the offensive players available to block them. */
export function boxCount(opts: Opts) {
  const { spec } = opts, off = offenseSpots(spec), def = alignDefense(opts.callId ?? spec.vs, off)
  const box = DEF.filter(id => Math.abs(def[id].x) < 8 && def[id].y < 9).length
  const blockers = OFF.filter(id => id !== 'QB' && !spec.routes?.[id] && spec.run?.by !== id && Math.abs(off[id].x) < 8).length
  return { box, blockers }
}

const SPOKEN: Record<string, string> = { DE: 'defensive end', DT: 'defensive tackle', NT: 'nose tackle', LB: 'linebacker', ILB: 'linebacker', OLB: 'outside linebacker', NB: 'nickel back', CB: 'cornerback', S: 'safety', WR: 'receiver', TE: 'tight end', RB: 'running back', FB: 'fullback', QB: 'quarterback' }

function describe(off: OffPlay, def: DefPlay, opts: Opts, sim: Sim): Beat[] {
  const { spec } = opts, call = CALLS[opts.callId!]
  const nm = (id: PlayerId) => {
    const { label, x } = sim.start[id]
    if (label === 'WR') return id === 'H' ? 'inside receiver' : `${x < 0 ? 'left' : 'right'} receiver`
    return SPOKEN[label] ?? 'lineman'
  }
  const rushers = DEF.filter(id => call.assign[id].k === 'rush')
  const by = sim.tackler, y = sim.yards
  const isRun = !spec.throw
  const { box, blockers } = boxCount(opts)
  const beats: Beat[] = [
    { at: 'presnap', title: `Defense: ${def.name}`, text: def.why, focus: DEF.filter(id => (isRun ? Math.abs(sim.start[id].x) < 8 && sim.start[id].y < 9 : call.assign[id].k !== 'rush')) },
    { at: 'snap+0.25', title: `Offense: ${off.name}`, text: off.tag, focus: OFF.filter(id => spec.routes?.[id] || spec.run?.by === id || (spec.qbRun && id === 'QB')) },
  ]
  if (isRun) {
    const mark = sim.events.handoff ?? sim.events.keep
    const runner: OffId = spec.qbRun ? 'QB' : spec.run!.by
    if (mark !== undefined && mark > 0.2 && mark < sim.events.end - 0.1) beats.push({ at: `${sim.events.handoff !== undefined ? 'handoff' : 'keep'}+${Math.min(0.15, sim.events.end - mark - 0.05).toFixed(2)}`, title: 'Count the box', text: `There are ${box} defenders near the line and ${blockers} blockers for them.${box > blockers ? ' Somebody will be left unblocked.' : ' The blocking matches up.'}`, focus: [runner] })
  } else if (sim.target) {
    const first = spec.throw!.to
    const covered = sim.target !== first
    beats.push({
      at: 'throw', title: covered ? 'First choice is covered' : 'The throw', focus: covered ? [first, sim.target] : [sim.target],
      text: covered ? `The play is drawn up for the ${nm(first)}, but the coverage took that away. The quarterback looks for the ${nm(sim.target)} instead.` : `The quarterback sticks with his first choice, the ${nm(sim.target)}.`,
    })
  }
  const end = (title: string, text: string): Beat => ({ at: 'end', title, text, focus: by ? [by] : [] })
  const stop = by ? nm(by) : 'defense'
  if (sim.outcome === 'sack') {
    const n = OFF.filter(id => id !== 'QB' && !spec.routes?.[id] && !(spec.run?.by === id)).length
    beats.push(end('The rush wins', `The ${stop} got to the quarterback before anybody came open. ${rushers.length > n ? `The defense sent ${rushers.length} and only ${n} stayed in to block.` : `The defense rushed ${rushers.length}.`}`))
  } else if (sim.outcome === 'incomplete' || sim.outcome === 'int') {
    beats.push({ ...end(sim.outcome === 'int' ? 'Picked off' : 'Good coverage', `The ${stop} was right there when the ball arrived. ${off.counter}`), at: sim.outcome === 'int' ? 'int' : 'breakup' })
  } else {
    const good = isRun ? 5 : 8
    const where = sim.outcome === 'td' ? 'Nobody caught the ball carrier.' : sim.outcome === 'oob' ? 'The ball carrier went out of bounds.' : `The ${stop} made the tackle.`
    beats.push(y >= good
      ? end(sim.outcome === 'td' ? 'Touchdown' : 'The offense wins this one', `${where} ${sim.target && sim.target !== spec.throw!.to ? `Having a second option made the difference against ${def.name}.` : `The play did what it is designed to do, and ${def.name} had no answer.`}`)
      : y >= (isRun ? 3 : 4) ? end('A small win', `${where} It is a useful gain, but nothing big.`)
        : end('The defense wins this one', `${where} ${off.counter}`))
  }
  return beats
}

/** Ranks results for the comparison list, from the offense's point of view. */
export const scoreOf = (s: Sim) => (s.outcome === 'int' ? -25 : s.outcome === 'incomplete' ? 0 : s.yards)
