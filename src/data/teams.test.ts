import { expect, it } from 'vitest'
import { PLAY, PLAYS } from './plays'
import { TEAMS, playbookOf } from './teams'

it('covers all 32 teams, four per division', () => {
  expect(TEAMS).toHaveLength(32)
  expect(new Set(TEAMS.map(t => t.id)).size).toBe(32)
  for (const c of ['AFC', 'NFC']) for (const d of ['East', 'North', 'South', 'West']) expect(TEAMS.filter(t => t.conf === c && t.div === d)).toHaveLength(4)
})
it.each(TEAMS.map(t => [t.name, t] as const))('%s have a complete playbook', (_, t) => {
  const ids = playbookOf(t)
  expect(new Set(ids).size, 'no duplicates').toBe(ids.length)
  for (const id of ids) expect(PLAY[id], id).toBeDefined()
  const count = (c: string) => ids.filter(id => PLAY[id].cat === c).length
  expect(count('run')).toBeGreaterThanOrEqual(3)
  expect(count('rpo')).toBeGreaterThanOrEqual(2)
  expect(count('pass')).toBeGreaterThanOrEqual(6)
  expect(count('def')).toBeGreaterThanOrEqual(5)
})
it('uses every play somewhere', () => {
  const used = new Set(TEAMS.flatMap(playbookOf))
  expect(PLAYS.filter(p => !used.has(p.id)).map(p => p.id)).toEqual([])
})
