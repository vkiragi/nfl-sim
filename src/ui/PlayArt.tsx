import { memo } from 'react'
import { CALLS } from '../data/defense'
import { OFFPLAY, homeDefense, matchup } from '../data/plays'
import { pathOf } from '../engine/sim'
import type { Play, V } from '../engine/types'
import { BLUE, RED, extend, lineup } from './field'

const Y = (y: number) => 21 - y
const line = (p: V[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${Y(q.y).toFixed(1)}`).join('')

function Arrow({ pts, color, stop, dash }: { pts: V[]; color: string; stop?: boolean; dash?: boolean }) {
  const a = pts[pts.length - 2], b = pts[pts.length - 1]
  const deg = (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI
  return (
    <g stroke={color} fill={color}>
      <path d={line(pts)} fill="none" strokeWidth=".6" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash ? '1.4 1.2' : undefined} />
      <path transform={`translate(${b.x} ${Y(b.y)}) rotate(${deg})`} d={stop ? 'M0 -1.3V1.3' : 'M1.6 0L-.6 -1.2V1.2Z'} strokeWidth={stop ? 0.7 : 0} />
    </g>
  )
}

/** Small diagram of a play, drawn from the same data the simulator uses. */
export const PlayArt = memo(function PlayArt({ play }: { play: Play }) {
  const o = play.cat === 'def' ? matchup(OFFPLAY[play.against], play).opts : matchup(play, homeDefense(play)).opts
  const { off, def, OFF, DEF } = lineup(o.spec, o.callId ?? o.spec.vs)
  const isDef = play.cat === 'def'
  const call = CALLS[o.callId ?? o.spec.vs]
  const key = o.spec.throw?.to ?? (o.spec.qbRun ? 'QB' : o.spec.run?.by)
  return (
    <svg className="art" viewBox="-27 0 54 31" aria-hidden="true">
      <rect x="-27" width="54" height="31" fill="#2f7a3a" />
      {[1, 11, 21, 31].map(y => <rect key={y} x="-27" y={y - 5} width="54" height="5" fill="#38883f" />)}
      {[1, 6, 11, 16, 26].map(y => <path key={y} d={`M-27 ${y}H27`} stroke="#fff" strokeOpacity=".35" strokeWidth=".2" />)}
      <path d="M-27 21H27" stroke="#5b9dff" strokeWidth=".4" />
      {isDef && DEF.map(id => {
        const a = call.assign[id], p = def[id]
        if (a.k === 'zone' || a.k === 'deep') return (
          <g key={id}>
            <path d={line([p, a])} stroke="#fff" strokeOpacity=".55" strokeWidth=".3" />
            <ellipse cx={a.x} cy={Y(Math.min(a.y, 18))} rx={a.k === 'deep' ? 6.5 : 4} ry={2.3} fill={a.k === 'deep' ? '#4aa3ff' : '#ffe14a'} fillOpacity=".5" />
          </g>
        )
        if (a.k === 'rush') return <Arrow key={id} pts={[p, ...(a.via ?? []).map(([x, y]) => ({ x, y })), { x: p.x * 0.35, y: -3.4 }]} color="#ff6a4d" />
        if (a.k === 'man') return <path key={id} d={line([p, off[a.on]])} stroke="#fff" strokeWidth=".35" strokeDasharray=".9 .8" />
        return <circle key={id} cx={p.x} cy={Y(p.y)} r="1.9" fill="none" stroke="#ffe14a" strokeWidth=".4" />
      })}
      {!isDef && OFF.map(id => {
        const pts = pathOf(o.spec, id, off[id])
        if (!pts.length || (id === 'QB' && !o.spec.qbRun)) return null
        const r = o.spec.routes?.[id]
        return <Arrow key={id} pts={[off[id], ...extend(off[id], pts, r?.end !== 'sit', !!r)]} color={id === key ? '#ffe14a' : '#fff'} stop={r?.end === 'sit'} dash={o.spec.run?.fake && o.spec.run.by === id} />
      })}
      {OFF.map(id => <circle key={id} cx={off[id].x} cy={Y(off[id].y)} r="1" fill={RED} stroke="#fff" strokeWidth=".25" />)}
      {DEF.map(id => <circle key={id} cx={def[id].x} cy={Y(def[id].y)} r="1" fill={BLUE} stroke="#fff" strokeOpacity={isDef ? 1 : 0.7} strokeWidth=".2" />)}
    </svg>
  )
})
