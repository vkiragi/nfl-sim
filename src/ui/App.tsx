import { useCallback, useEffect, useState } from 'react'
import { POSITIONS, TERMS } from '../data/basics'
import { DEFPLAY, OFFPLAY, PLAYS, homeDefense, matchup } from '../data/plays'
import type { Cat, DefPlay, OffPlay, Play, PlayerId } from '../engine/types'
import { Field } from './Field'
import { PlayArt } from './PlayArt'
import { Compare, Viewer } from './Viewer'

const CATS: [Cat | 'all', string][] = [['all', 'All'], ['run', 'Runs'], ['rpo', 'Options'], ['pass', 'Passes'], ['def', 'Defense']]
const CAT_NAME: Record<Cat, string> = { run: 'Run plays', rpo: 'Options (RPO)', pass: 'Pass plays', def: 'Defense' }
const CAT_TEXT: Record<Cat, string> = {
  run: 'Hand it off or keep it, and block.',
  rpo: 'Run and pass in one play. The quarterback decides after the snap by reading one defender.',
  pass: 'Quick throws, deep shots, screens and play-action fakes.',
  def: 'Coverages, blitzes and run-stopping fronts.',
}
const linkTo = (off: string, def: string) => `play-${off}-vs-${def}`
const linkFor = (p: Play) => (p.cat === 'def' ? linkTo(p.against, p.id) : linkTo(p.id, homeDefense(p).id))

const read = () => { try { return decodeURIComponent(location.hash.slice(1)) } catch { return '' } }
let stay = false // set when only the matchup changes, so the page keeps its place

export function App() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => { setRoute(read()); if (!stay) scrollTo(0, 0); stay = false }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const change = useCallback((off: string, def: string) => { stay = true; location.replace(`#${linkTo(off, def)}`) }, [])

  const m = /^play-(.+?)(?:-vs-(.+))?$/.exec(route)
  const off = m ? OFFPLAY[m[1]] : undefined
  let page
  if (off) page = <PlayPage off={off} def={DEFPLAY[m![2]] ?? homeDefense(off)} onChange={change} />
  else if (route === 'basics') page = <Basics />
  else page = <Home />
  return (
    <>
      <nav className="bar">
        <a className="brand" href="#home">Playbook</a>
        <a href="#home" aria-current={!off && route !== 'basics' ? 'page' : undefined}>Plays</a>
        <a href="#basics" aria-current={route === 'basics' ? 'page' : undefined}>Basics</a>
      </nav>
      <main>{page}</main>
      <footer>
        <p>These are teaching versions of common football plays. The simulation is simplified, so treat results as a guide to why a play works, not a prediction.</p>
        <p>This is an independent project and is not connected to the NFL or its teams.</p>
      </footer>
    </>
  )
}

const HERO: [string, string][] = [['pa-crossers', 'd-cover3'], ['mesh', 'd-cover1'], ['shallow-cross', 'd-mug'], ['outside-zone', 'd-cover3']]

function Hero() {
  const [n, setN] = useState(0)
  const [t, setT] = useState(-1.2)
  const off = OFFPLAY[HERO[n][0]], def = DEFPLAY[HERO[n][1]]
  const { sim, opts } = matchup(off, def)
  const end = sim.t0 + (sim.frames.length - 1) * sim.dt
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(0.9); return }
    let raf = 0, last = performance.now(), x = -1.2
    const tick = (now: number) => {
      x += Math.min(0.1, (now - last) / 1000) * 0.7; last = now
      if (x > end + 0.9) { setN(k => (k + 1) % HERO.length); return }
      setT(Math.min(x, end)); raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [n, end])
  return (
    <header className="hero">
      <Field label="A football play running on a field, seen from above" scene={{ sim, spec: opts.spec, t, focus: [], selected: null, lines: true, lift: 0.52 }} />
      <div className="wrap">
        <h1>Pick a play. Pick a defense. See who wins.</h1>
        <a className="chip" href={`#${linkTo(off.id, def.id)}`}>Now showing: {off.name} vs {def.name}</a>
      </div>
    </header>
  )
}

function Card({ play }: { play: Play }) {
  return (
    <a className="card" href={`#${linkFor(play)}`}>
      <PlayArt play={play} />
      <div><h3>{play.name}</h3><small>{play.kind}</small><p>{play.tag}</p></div>
    </a>
  )
}

function Home() {
  const [cat, setCat] = useState<Cat | 'all'>('all')
  const [q, setQ] = useState('')
  const found = PLAYS.filter(p => (cat === 'all' || p.cat === cat) && `${p.name} ${p.kind} ${p.tag}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <Hero />
      <div className="wrap page">
        <div className="finder">
          <div className="tabs" role="group" aria-label="Kind of play">{CATS.map(([id, l]) => <button key={id} aria-pressed={cat === id} onClick={() => setCat(id)}>{l}</button>)}</div>
          <input id="search" type="search" placeholder="Search plays" aria-label="Search plays" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        {(['run', 'rpo', 'pass', 'def'] as Cat[]).map(c => {
          const list = found.filter(p => p.cat === c)
          return list.length > 0 && <section key={c}><h2>{CAT_NAME[c]}</h2><p className="lede">{CAT_TEXT[c]}</p><div className="cards">{list.map(p => <Card key={p.id} play={p} />)}</div></section>
        })}
        {!found.length && <p className="empty">No plays match “{q}”. Try a word like “screen”, “blitz” or “zone”.</p>}
      </div>
    </>
  )
}

function PlayPage({ off, def, onChange }: { off: OffPlay; def: DefPlay; onChange: (off: string, def: string) => void }) {
  return (
    <div className="wrap page playpage">
      <h1>{off.name} <span>vs {def.name}</span></h1>
      <Viewer off={off} def={def} onChange={onChange} />
      <Compare off={off} def={def} onChange={(o, d) => { onChange(o, d); scrollTo({ top: 0 }) }} />
      <div className="explain">
        <section><h2>Why {off.name} works</h2><p>{off.why}</p></section>
        <section><h2>What stops it</h2><p>{off.counter}</p></section>
        <section><h2>Why {def.name} works</h2><p>{def.why}</p></section>
        <section><h2>What beats it</h2><p>{def.counter}</p></section>
      </div>
    </div>
  )
}

function Basics() {
  const { sim, opts } = matchup(OFFPLAY['inside-zone'], DEFPLAY['d-cover2'])
  const [sel, setSel] = useState<PlayerId>('QB')
  const [name, text] = POSITIONS[sim.start[sel].label]
  return (
    <div className="wrap page">
      <h1>The basics</h1>
      <p className="lede">Eleven players on each side. Tap one to learn the position.</p>
      <div className="viewer">
        <div className="stage"><div className="field"><Field label="Both teams lined up before the snap" onPick={id => id && setSel(id)} scene={{ sim, spec: opts.spec, t: sim.t0, focus: [], selected: sel, lines: false }} /></div></div>
        <div className="lesson">
          <section className="now" aria-live="polite"><h2>{name}</h2><p>{text}</p></section>
          <div className="who" role="group" aria-label="Positions">
            {(Object.keys(sim.start) as PlayerId[]).filter((id, i, all) => all.findIndex(o => sim.start[o].label === sim.start[id].label) === i).map(id => <button key={id} aria-pressed={sim.start[id].label === sim.start[sel].label} onClick={() => setSel(id)}>{sim.start[id].label}</button>)}
          </div>
          <p className="hint">Red has the ball and is moving up the screen. Blue is defending.</p>
        </div>
      </div>
      <h2>Words you will hear</h2>
      <dl className="terms">{TERMS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    </div>
  )
}
