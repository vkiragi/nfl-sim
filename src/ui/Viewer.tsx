import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CALLS } from '../data/defense'
import { FORMATIONS } from '../data/formations'
import { POSITIONS } from '../data/basics'
import { beatsOf, optsOf, simOf } from '../data/plays'
import type { Team } from '../data/teams'
import { whenToTime } from '../engine/sim'
import type { Play, PlayerId, Sim } from '../engine/types'
import { Field } from './Field'
import type { Look } from './field'
import { load, save } from './store'

const AWAY = { jersey: '#f3f4f2', helmet: '#59636b' }
export const lookFor = (play: Play, team: Team | null): Look => {
  const kit = { jersey: team?.color ?? '#C8102E', helmet: team?.accent ?? '#1c1c1c' }
  return { off: play.cat === 'def' ? AWAY : kit, def: play.cat === 'def' ? kit : AWAY, endzone: kit.jersey, word: team?.name ?? 'Touchdown' }
}

export function resultText(sim: Sim): string {
  const y = sim.yards, yd = `${Math.abs(y)} yard${Math.abs(y) === 1 ? '' : 's'}`
  switch (sim.outcome) {
    case 'td': return `Touchdown, ${yd}`
    case 'sack': return `Sack, loss of ${yd}`
    case 'incomplete': return 'Pass broken up'
    case 'int': return 'Interception'
    default: return y > 0 ? `Gain of ${yd}` : y < 0 ? `Loss of ${yd}` : 'No gain'
  }
}

const ICON = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z', back: 'M17 5v14L8 12zM6 5h2v14H6z', next: 'M7 5v14l9-7zM16 5h2v14h-2z',
  again: 'M12 5a7 7 0 1 1-6.6 4.7l1.9.7A5 5 0 1 0 12 7v3L7.5 6 12 2z',
}
const Icon = ({ d }: { d: keyof typeof ICON }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={ICON[d]} fill="currentColor" /></svg>

export function Viewer({ play, team }: { play: Play; team: Team | null }) {
  const [variant, setVariant] = useState(play.cat !== 'def' ? play.variants?.[0].id : undefined)
  const sim = useMemo(() => simOf(play, variant), [play, variant])
  const spec = useMemo(() => optsOf(play, variant).spec, [play, variant])
  const look = useMemo(() => lookFor(play, team), [play, team])
  const beats = useMemo(() => beatsOf(play, variant).map(b => ({ ...b, t: whenToTime(sim, b.at) })), [play, variant, sim])
  const end = sim.t0 + (sim.frames.length - 1) * sim.dt

  const [t, setT] = useState(sim.t0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<number>(() => load('speed', 0.5))
  const [guided, setGuided] = useState<boolean>(() => load('guided', true))
  const [lines, setLines] = useState<boolean>(() => load('lines', true))
  const [selected, setSelected] = useState<PlayerId | null>(null)
  const clock = useRef(t)

  const go = useCallback((x: number) => { clock.current = x; setT(x) }, [])
  useEffect(() => { go(sim.t0); setPlaying(false); setSelected(null) }, [sim, go])
  useEffect(() => { save('speed', speed); save('guided', guided); save('lines', lines) }, [speed, guided, lines])

  useEffect(() => {
    if (!playing) return
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const from = clock.current
      let to = from + Math.min(0.1, (now - last) / 1000) * speed
      last = now
      const stop = guided ? beats.find(b => b.t > from + 1e-6 && b.t <= to) : undefined
      if (stop) to = stop.t
      if (to >= end) to = end
      go(to)
      if (stop || to >= end) { setPlaying(false); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, guided, beats, end, go])

  let cur = 0
  beats.forEach((b, i) => { if (t >= b.t - 1e-6) cur = i })
  const done = t >= end - 0.02
  const toggle = useCallback(() => { if (clock.current >= end - 0.02) go(sim.t0); setSelected(null); setPlaying(p => !p) }, [end, go, sim])
  const jump = useCallback((i: number) => { if (i >= 0 && i < beats.length) { setPlaying(false); setSelected(null); go(beats[i].t) } }, [beats, go])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('button,input,a')) return
      if (e.key === ' ') { e.preventDefault(); toggle() }
      if (e.key === 'ArrowRight') { e.preventDefault(); jump(cur + 1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); jump(cur - 1) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [toggle, jump, cur])

  const label = selected && sim.start[selected].label
  const call = CALLS[play.cat === 'def' ? play.call : spec.vs]
  const formation = FORMATIONS[spec.formation]
  const main = done ? 'Watch again' : playing ? 'Pause' : t <= sim.t0 ? 'Snap the ball' : 'Continue'

  return (
    <div className="viewer">
      <div className="stage">
        {play.cat !== 'def' && play.variants && (
          <div className="variants" role="group" aria-label="What the defender does">
            {play.variants.map(v => <button key={v.id} aria-pressed={v.id === variant} onClick={() => setVariant(v.id)}>{v.label}</button>)}
          </div>
        )}
        <div className="field">
          <Field
            label={`${play.name} on a football field, seen from above. Each step is explained in the text.`}
            scene={{ sim, spec, look, t, focus: beats[cur].focus ?? [], selected, lines, labels: true }}
            onPick={id => { setPlaying(false); setSelected(id === selected ? null : id) }}
          />
          {t >= sim.events.end - 1e-6 && <p className="result" role="status">{resultText(sim)}</p>}
        </div>
        <div className="scrub">
          <input id="scrub" type="range" aria-label="Position in the play" min={sim.t0} max={end} step="any" value={t} style={{ ['--p' as string]: `${((t - sim.t0) / (end - sim.t0)) * 100}%` }} onChange={e => { setPlaying(false); go(Number(e.target.value)) }} />
          {beats.map((b, i) => <i key={i} style={{ left: `${((b.t - sim.t0) / (end - sim.t0)) * 100}%` }} />)}
        </div>
        <div className="controls">
          <button className="round" aria-label="Previous step" disabled={cur === 0} onClick={() => jump(cur - 1)}><Icon d="back" /></button>
          <button className="go" onClick={toggle}><Icon d={done ? 'again' : playing ? 'pause' : 'play'} />{main}</button>
          <button className="round" aria-label="Next step" disabled={cur === beats.length - 1} onClick={() => jump(cur + 1)}><Icon d="next" /></button>
          <div className="speeds" role="group" aria-label="Speed">
            {[[0.25, '¼×'], [0.5, '½×'], [1, '1×']].map(([v, l]) => <button key={v} aria-pressed={speed === v} onClick={() => setSpeed(v as number)}>{l}</button>)}
          </div>
        </div>
      </div>

      <div className="lesson">
        {selected && label ? (
          <section className="now job">
            <h2>{POSITIONS[label]?.[0] ?? label}</h2>
            <p><strong>On this play:</strong> {sim.jobs[selected]}</p>
            <p>{POSITIONS[label]?.[1]}</p>
            <button className="plain" onClick={() => setSelected(null)}>Back to the steps</button>
          </section>
        ) : (
          <section className="now" aria-live="polite">
            <p className="count">Step {cur + 1} of {beats.length}</p>
            <h2>{beats[cur].title}</h2>
            <p>{beats[cur].text}</p>
            <p className={cur === 0 ? 'hint first' : 'hint'}>Tap any player to see their job.</p>
          </section>
        )}
        <ol className="steps">
          {beats.map((b, i) => <li key={i}><button aria-current={i === cur ? 'step' : undefined} onClick={() => jump(i)}>{b.title}</button></li>)}
        </ol>
        <div className="toggles">
          <label><input id="guided" type="checkbox" checked={guided} onChange={e => setGuided(e.target.checked)} />Pause at each step</label>
          <label><input id="lines" type="checkbox" checked={lines} onChange={e => setLines(e.target.checked)} />Show route lines</label>
        </div>
        <dl className="setup">
          <div><dt>Offense</dt><dd>{formation.name}<span>{formation.personnel}</span></dd></div>
          <div><dt>Defense</dt><dd>{call.name}</dd></div>
        </dl>
      </div>
    </div>
  )
}
