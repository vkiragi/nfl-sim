import { describe, expect, it } from 'vitest'
import { PLAYS, beatsOf, optsOf, simOf } from '../data/plays'
import { ALL } from './types'
import { whenToTime } from './sim'

const cases = PLAYS.flatMap(p => (p.cat !== 'def' && p.variants ? p.variants.map(v => ({ p, v: v.id as string | undefined })) : [{ p, v: undefined as string | undefined }]))

describe.each(cases.map(c => ({ ...c, name: c.p.id + (c.v ? `/${c.v}` : '') })))('$name', ({ p, v, name }) => {
  const s = simOf(p, v)
  const o = optsOf(p, v)
  const end = s.t0 + (s.frames.length - 1) * s.dt
  if (process.env.REPORT) console.log(name.padEnd(22), s.outcome.padEnd(10), String(s.yards).padStart(3), 'yd  end', end.toFixed(1), ' broken', s.broken, ' sep', s.separation?.toFixed(1) ?? '-', ' by', s.tackler, ' ho', s.events.handoff?.toFixed(2) ?? '-')

  it('finishes with the result it teaches', () => {
    expect(end).toBeLessThan(11)
    if (p.cat === 'def') {
      expect(s.tackler).toBe(p.result.by)
      if (p.result.type === 'stuff') { expect(s.yards).toBeLessThanOrEqual(3); expect(s.outcome).toBe('tackle') }
      else expect(s.outcome).toBe(p.result.type)
      if (p.result.type === 'int' || p.result.type === 'incomplete') expect(s.separation).toBeLessThan(1.3)
    } else {
      expect(['tackle', 'td', 'oob']).toContain(s.outcome)
      expect(s.yards).toBeGreaterThanOrEqual(Math.min(Math.floor(o.spec.gain), 100 - s.los) - 1)
      expect(s.broken).toBeLessThanOrEqual(1)
      if (s.separation !== null) expect(s.separation).toBeGreaterThan(1.4)
    }
  })
  it('hands off or throws when it should', () => {
    if (o.spec.run) { expect(s.events.handoff).toBeDefined(); expect(s.events.handoff).toBeLessThan(1.8) }
    if (o.spec.throw && p.cat !== 'def') expect(s.events.catch).toBeDefined()
  })
  it('has every teaching step in order and inside the play', () => {
    const ts = beatsOf(p, v).map(b => whenToTime(s, b.at))
    expect(ts.length).toBeGreaterThanOrEqual(3)
    ts.forEach((t, i) => { expect(t, beatsOf(p, v)[i].title).not.toBeNaN(); if (i) expect(t, beatsOf(p, v)[i].title).toBeGreaterThan(ts[i - 1]) })
  })
  it('keeps movement physically plausible', () => {
    for (let i = 1; i < s.frames.length; i++) for (let k = 0; k < 22; k++) {
      const a = s.frames[i - 1].p, b = s.frames[i].p
      const d = Math.hypot(b[k * 2] - a[k * 2], b[k * 2 + 1] - a[k * 2 + 1])
      expect(d / s.dt, `${ALL[k]} at frame ${i}`).toBeLessThan(18)
      expect(Number.isFinite(b[k * 2])).toBe(true)
    }
  })
  it('gives every player a job', () => { for (const id of ALL) expect(s.jobs[id].length).toBeGreaterThan(10) })
})
