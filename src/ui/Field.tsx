import { useEffect, useRef } from 'react'
import { draw, pick } from './field'
import type { Scene } from './field'
import type { PlayerId } from '../engine/types'

export function Field({ scene, onPick, label }: { scene: Scene; onPick?: (id: PlayerId | null) => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const latest = useRef(scene)
  latest.current = scene
  const paint = () => {
    const c = ref.current
    if (!c) return
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2.5, window.devicePixelRatio || 1)
    if (!w || !h) return
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    const g = c.getContext('2d')!
    g.setTransform(d, 0, 0, d, 0, 0)
    draw(g, w, h, latest.current)
  }
  useEffect(paint)
  useEffect(() => {
    const ro = new ResizeObserver(paint)
    ro.observe(ref.current!)
    document.fonts?.ready.then(paint)
    return () => ro.disconnect()
  }, [])
  return (
    <canvas
      ref={ref} role="img" aria-label={label} style={onPick && { cursor: 'pointer' }}
      onClick={onPick && (e => {
        const r = e.currentTarget.getBoundingClientRect()
        onPick(pick(e.clientX - r.left, e.clientY - r.top, r.width, r.height, scene.sim, scene.t))
      })}
    />
  )
}
