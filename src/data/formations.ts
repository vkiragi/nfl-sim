import type { Formation, OffId, Spot } from '../engine/types'

const line: Pick<Record<OffId, Spot>, 'LT' | 'LG' | 'C' | 'RG' | 'RT'> = {
  LT: { x: -3.4, y: -0.9, label: 'LT' }, LG: { x: -1.7, y: -0.7, label: 'LG' }, C: { x: 0, y: -0.5, label: 'C' },
  RG: { x: 1.7, y: -0.7, label: 'RG' }, RT: { x: 3.4, y: -0.9, label: 'RT' },
}
const f = (name: string, personnel: string, s: Record<'QB' | 'RB' | 'TE' | 'X' | 'Z' | 'H', [number, number, string?]>): Formation => {
  const spots = { ...line } as Record<OffId, Spot>
  for (const k of Object.keys(s) as (keyof typeof s)[]) {
    const [x, y, label] = s[k]
    spots[k] = { x, y, label: label ?? (k === 'X' || k === 'Z' || k === 'H' ? 'WR' : k) }
  }
  return { name, personnel, spots }
}

export const FORMATIONS: Record<string, Formation> = {
  trips: f('Shotgun Trips', '3 receivers, 1 tight end, 1 back', { QB: [0, -5], RB: [-2.2, -5.3], TE: [5.1, -0.9], X: [-21, -0.7], H: [12, -1.7], Z: [20, -1.7] }),
  doubles: f('Shotgun Doubles', '3 receivers, 1 tight end, 1 back', { QB: [0, -5], RB: [-2.2, -5.3], TE: [5.1, -0.9], X: [-21, -0.7], H: [-11.5, -1.7], Z: [20, -1.7] }),
  spread: f('Shotgun Spread', '3 receivers, 1 tight end, 1 back', { QB: [0, -5], RB: [2.2, -5.3], TE: [11, -1.7], X: [-21, -0.7], H: [-11, -1.7], Z: [21, -0.7] }),
  empty: f('Shotgun Empty', '3 receivers, 1 tight end, 1 back', { QB: [0, -5], RB: [-7.5, -1.7], TE: [8.5, -1.7], X: [-21, -0.7], H: [-13.5, -1.7], Z: [19, -0.7] }),
  bunch: f('Shotgun Bunch', '3 receivers, 1 tight end, 1 back', { QB: [0, -5], RB: [-2.2, -5.3], TE: [9.6, -0.7], X: [-20, -0.7], H: [8, -2.1], Z: [11.2, -2.1] }),
  pistol: f('Pistol', '3 receivers, 1 tight end, 1 back', { QB: [0, -4], RB: [0, -7.2], TE: [5.1, -0.9], X: [-20, -0.7], H: [-10.5, -1.7], Z: [19, -1.7] }),
  ace: f('Singleback Ace', '2 receivers, 2 tight ends, 1 back', { QB: [0, -1.5], RB: [0, -7], TE: [5.1, -0.9], X: [-19, -0.7], H: [-5.1, -0.9, 'TE'], Z: [18, -1.7] }),
  close: f('Singleback Close', '3 receivers, 1 tight end, 1 back', { QB: [0, -1.5], RB: [0, -7], TE: [5.1, -0.9], X: [-10, -0.7], H: [7.4, -1.9], Z: [11, -1.7] }),
  iform: f('I-Formation', '2 receivers, 1 tight end, 2 backs', { QB: [0, -1.5], RB: [0, -7.4], TE: [5.1, -0.9], X: [-18, -0.7], H: [0, -4.6, 'FB'], Z: [17, -1.7] }),
  heavy: f('Shotgun Heavy', '2 receivers, 2 tight ends, 1 back', { QB: [0, -5], RB: [-2.2, -5.3], TE: [5.1, -0.9], X: [-19, -0.7], H: [6.9, -1.9, 'TE'], Z: [16, -1.7] }),
}
