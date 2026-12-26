import { describe, expect, it } from 'vitest'
import { DEFPLAYS } from '../data/defplays'
import { OFFENSE, homeDefense, matchup, variantsOf } from '../data/plays'
import type { Matchup } from '../data/plays'
import { OFFPLAY } from '../data/plays'
import { ALL } from './types'
import { whenToTime } from './sim'

const vs = (off: (typeof OFFENSE)[number], def: (typeof DEFPLAYS)[number]) => (variantsOf(off, def).length ? variantsOf(off, def).map(v => matchup(off, def, v.id)) : [matchup(off, def)])

function sound(m: Matchup) {
  const { sim: s, beats } = m
  const where = `${m.off.id} vs ${m.def.id}`
  const end = s.t0 + (s.frames.length - 1) * s.dt
  expect(end, where).toBeLessThan(12)
  const ts = beats.map(b => whenToTime(s, b.at))
  expect(ts.length, where).toBeGreaterThanOrEqual(3)
  ts.forEach((t, i) => { expect(t, `${where}: ${beats[i].title}`).not.toBeNaN(); if (i) expect(t, `${where}: ${beats[i].title}`).toBeGreaterThan(ts[i - 1]) })
  let fastest = 0
  for (let i = 1; i < s.frames.length; i++) for (let k = 0; k < 22; k++) {
    const a = s.frames[i - 1].p, b = s.frames[i].p
    fastest = Math.max(fastest, Math.hypot(b[k * 2] - a[k * 2], b[k * 2 + 1] - a[k * 2 + 1]) / s.dt)
    if (!Number.isFinite(b[k * 2])) throw new Error(`${where}: lost a player`)
  }
  expect(fastest, where).toBeLessThan(18)
  for (const id of ALL) expect(s.jobs[id].length).toBeGreaterThan(10)
}

describe('offense lessons gain what they teach', () => {
  it.each(OFFENSE.map(p => [p.id, p] as const))('%s', (_, p) => {
    for (const m of vs(p, homeDefense(p))) {
      sound(m)
      expect(m.mode).toBe('offense')
      expect(['tackle', 'td', 'oob']).toContain(m.sim.outcome)
      expect(m.sim.yards).toBeGreaterThanOrEqual(Math.min(Math.floor(m.opts.spec.gain), 100 - m.sim.los) - 1)
      expect(m.sim.broken).toBeLessThanOrEqual(1)
      if (m.sim.separation !== null) expect(m.sim.separation).toBeGreaterThan(1.4)
      if (m.opts.spec.run) expect(m.sim.events.handoff).toBeLessThan(1.8)
    }
  })
})

describe('defense lessons end in a stop', () => {
  it.each(DEFPLAYS.map(p => [p.id, p] as const))('%s', (_, p) => {
    const m = matchup(OFFPLAY[p.against], p)
    sound(m)
    expect(m.mode).toBe('defense')
    expect(m.sim.tackler).toBe(p.result.by)
    if (p.result.type === 'stuff') expect(m.sim.yards).toBeLessThanOrEqual(3)
    else expect(m.sim.outcome).toBe(p.result.type)
    if (p.result.type === 'int' || p.result.type === 'incomplete') expect(m.sim.separation).toBeLessThan(1.3)
  })
})

describe('every offense can face every defense', () => {
  it.each(OFFENSE.map(p => [p.id, p] as const))('%s', (_, p) => { for (const d of DEFPLAYS) for (const m of vs(p, d)) sound(m) })
})

if (process.env.REPORT) {
  const { writeFileSync } = await import('node:fs')
  const rows = OFFENSE.map(p => p.id.padEnd(15) + DEFPLAYS.map(d => { const m = vs(p, d)[0], s = m.sim; return ((m.mode === 'open' ? '' : '*') + ({ sack: 'S', int: 'INT', incomplete: 'x', td: 'TD', oob: 'o', tackle: '', slide: '' }[s.outcome]) + (['int', 'incomplete', 'td'].includes(s.outcome) ? '' : s.yards)).padStart(6) }).join(''))
  writeFileSync('/tmp/matrix.txt', ' '.repeat(15) + DEFPLAYS.map(d => d.id.slice(2, 7).padStart(6)).join('') + '\n' + rows.join('\n') + '\n')
}
