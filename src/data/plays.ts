import { simulate, optsFor } from '../engine/sim'
import type { Beat, OffPlay, Play, Sim } from '../engine/types'
import { DEFPLAYS } from './defplays'
import { PASSES } from './passes'
import { RPOS } from './rpos'
import { RUNS } from './runs'

export const OFFENSE: OffPlay[] = [...RUNS, ...RPOS, ...PASSES]
export const PLAYS: Play[] = [...OFFENSE, ...DEFPLAYS]
export const PLAY: Record<string, Play> = Object.fromEntries(PLAYS.map(p => [p.id, p]))

const off = (id: string): OffPlay => {
  const p = PLAY[id]
  if (!p || p.cat === 'def') throw new Error(`Unknown offensive play: ${id}`)
  return p
}
export const simOf = (p: Play, variant?: string): Sim => simulate(p, off, variant)
export const optsOf = (p: Play, variant?: string) => optsFor(p, off, variant)
export const beatsOf = (p: Play, variant?: string): Beat[] =>
  p.cat !== 'def' && p.variants ? (p.variants.find(v => v.id === variant) ?? p.variants[0]).beats : p.beats
