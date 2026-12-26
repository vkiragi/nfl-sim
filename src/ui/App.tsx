import { useEffect, useMemo, useState } from 'react'
import { POSITIONS, TERMS } from '../data/basics'
import { PLAY, PLAYS, optsOf, simOf } from '../data/plays'
import { TEAM, TEAMS, playbookOf } from '../data/teams'
import type { Team } from '../data/teams'
import type { Cat, Play, PlayerId } from '../engine/types'
import { Field } from './Field'
import { PlayArt } from './PlayArt'
import { Viewer, lookFor } from './Viewer'

const CATS: [Cat | 'all', string][] = [['all', 'All'], ['run', 'Runs'], ['rpo', 'Options'], ['pass', 'Passes'], ['def', 'Defense']]
const CAT_NAME: Record<Cat, string> = { run: 'Run plays', rpo: 'Options (RPO)', pass: 'Pass plays', def: 'Defense' }
const CAT_TEXT: Record<Cat, string> = {
  run: 'Hand it off or keep it, and block.',
  rpo: 'Run and pass in one play. The quarterback decides after the snap by reading one defender.',
  pass: 'Quick throws, deep shots, screens and play-action fakes.',
  def: 'Coverages, blitzes and run-stopping fronts.',
}
const NEUTRAL = '#C8102E'

function useRoute() {
  const read = () => { try { return decodeURIComponent(location.hash.slice(1)) } catch { return '' } }
  const [r, set] = useState(read)
  useEffect(() => {
    const on = () => { set(read()); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return r
}

export function App() {
  const route = useRoute()
  const m = /^play-([a-z]+)-(.+)$/.exec(route)
  const play = m && PLAY[m[2]]
  const team = TEAM[route.replace(/^team-/, '')]
  let page
  if (m && play) page = <PlayPage key={route} play={play} team={TEAM[m[1]] ?? null} />
  else if (route.startsWith('team-') && team) page = <TeamPage key={route} team={team} />
  else if (route === 'library') page = <Library />
  else if (route === 'basics') page = <Basics />
  else page = <Home />
  return (
    <>
      <nav className="bar">
        <a className="brand" href="#home">Playbook</a>
        <a href="#home" aria-current={route === '' || route === 'home' || route.startsWith('team-') ? 'page' : undefined}>Teams</a>
        <a href="#library" aria-current={route === 'library' ? 'page' : undefined}>All plays</a>
        <a href="#basics" aria-current={route === 'basics' ? 'page' : undefined}>Basics</a>
      </nav>
      <main>{page}</main>
      <footer>
        <p>Real NFL playbooks are private. These are teaching versions of common football plays, matched to each team’s publicly reported 2026 style. Coaches are as listed in December 2026.</p>
        <p>This is an independent project and is not connected to the NFL or its teams.</p>
      </footer>
    </>
  )
}

const HERO: [string, string][] = [['lar', 'pa-crossers'], ['kc', 'mesh'], ['sf', 'outside-zone'], ['min', 'd-mug']]

function Hero() {
  const [n, setN] = useState(0)
  const [t, setT] = useState(-1.2)
  const [tid, pid] = HERO[n]
  const play = PLAY[pid], team = TEAM[tid]
  const sim = simOf(play)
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
      <Field label="A football play running on a field, seen from above" scene={{ sim, spec: optsOf(play).spec, look: lookFor(play, team), t, focus: [], selected: null, lines: true, labels: false, lift: 0.52 }} />
      <div className="wrap">
        <h1>See how every NFL team plays</h1>
        <p>Pick a team, run a play, and learn what all 22 players are doing.</p>
        <a className="chip" href={`#play-${tid}-${pid}`}>Now showing: {team.name}, {play.name}</a>
      </div>
    </header>
  )
}

function Home() {
  return (
    <>
      <Hero />
      <div className="wrap page">
        <h2>Pick a team</h2>
        {(['AFC', 'NFC'] as const).map(c => (
          <section key={c} className="conf">
            <h3>{c}</h3>
            <div className="divs">
              {(['East', 'North', 'South', 'West'] as const).map(d => (
                <div key={d}>
                  <h4>{d}</h4>
                  <ul>
                    {TEAMS.filter(t => t.conf === c && t.div === d).map(t => (
                      <li key={t.id}><a href={`#team-${t.id}`} style={{ background: t.color, borderColor: t.accent }}><span>{t.city}</span>{t.name}</a></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

function Card({ play, team, note }: { play: Play; team: Team | null; note?: string }) {
  return (
    <a className="card" href={`#play-${team?.id ?? 'any'}-${play.id}`}>
      <PlayArt play={play} color={team?.color ?? NEUTRAL} />
      <div><h3>{play.name}</h3><small>{play.kind}</small><p>{note ?? play.tag}</p></div>
    </a>
  )
}

function Tabs({ cat, set }: { cat: Cat | 'all'; set: (c: Cat | 'all') => void }) {
  return <div className="tabs" role="group" aria-label="Kind of play">{CATS.map(([id, l]) => <button key={id} aria-pressed={cat === id} onClick={() => set(id)}>{l}</button>)}</div>
}

function TeamPage({ team }: { team: Team }) {
  const [cat, setCat] = useState<Cat | 'all'>('all')
  const show = (id: string) => cat === 'all' || PLAY[id].cat === cat
  const main = Object.keys(team.featured).filter(show), more = team.more.filter(show)
  return (
    <>
      <header className="team" style={{ background: team.color, borderColor: team.accent }}>
        <div className="wrap"><h1><span>{team.city}</span>{team.name}</h1></div>
      </header>
      <div className="wrap page">
        <div className="style">
          <section><h2>Offense</h2><p>{team.offense}</p><small>Head coach {team.hc}. Coordinator {team.oc}.</small></section>
          <section><h2>Defense</h2><p>{team.defense}</p><small>{team.dc === team.hc ? `Run by head coach ${team.dc}.` : `Coordinator ${team.dc}.`}</small></section>
        </div>
        <Tabs cat={cat} set={setCat} />
        {cat !== 'all' && <p className="lede">{CAT_TEXT[cat]}</p>}
        {main.length > 0 && <><h2>Signature plays</h2><div className="cards">{main.map(id => <Card key={id} play={PLAY[id]} team={team} note={team.featured[id]} />)}</div></>}
        {more.length > 0 && <><h2>Also in the playbook</h2><div className="cards">{more.map(id => <Card key={id} play={PLAY[id]} team={team} />)}</div></>}
      </div>
    </>
  )
}

function PlayPage({ play, team }: { play: Play; team: Team | null }) {
  const list = team ? playbookOf(team) : PLAYS.map(p => p.id)
  const i = list.indexOf(play.id)
  const near = i < 0 ? [] : [list[(i - 1 + list.length) % list.length], list[(i + 1) % list.length]]
  const key = team?.id ?? 'any'
  const users = useMemo(() => TEAMS.filter(t => t.id !== team?.id && t.featured[play.id]), [play, team])
  return (
    <div className="wrap page playpage">
      <a className="back" href={team ? `#team-${team.id}` : '#library'}>← {team ? `${team.name} playbook` : 'All plays'}</a>
      <h1>{play.name}</h1>
      <p className="lede">{play.tag}</p>
      <Viewer play={play} team={team} />
      <div className="explain">
        <section><h2>Why it works</h2><p>{play.why}</p></section>
        <section><h2>What stops it</h2><p>{play.counter}</p></section>
        {team?.featured[play.id] && <section><h2>Why the {team.name} use it</h2><p>{team.featured[play.id]}</p></section>}
      </div>
      {users.length > 0 && (
        <section className="users"><h2>{team ? 'Also a signature play for' : 'A signature play for'}</h2>
          <ul>{users.map(t => <li key={t.id}><a href={`#play-${t.id}-${play.id}`}><i style={{ background: t.color, borderColor: t.accent }} />{t.name}</a></li>)}</ul></section>
      )}
      {near.length > 0 && (
        <nav className="near" aria-label="More plays">
          <a href={`#play-${key}-${near[0]}`}><small>Previous play</small>{PLAY[near[0]].name}</a>
          <a href={`#play-${key}-${near[1]}`}><small>Next play</small>{PLAY[near[1]].name}</a>
        </nav>
      )}
    </div>
  )
}

function Library() {
  const [cat, setCat] = useState<Cat | 'all'>('all')
  const [q, setQ] = useState('')
  const hit = (p: Play) => (cat === 'all' || p.cat === cat) && `${p.name} ${p.kind} ${p.tag}`.toLowerCase().includes(q.trim().toLowerCase())
  const found = PLAYS.filter(hit)
  return (
    <div className="wrap page">
      <h1>All plays</h1>
      <p className="lede">{PLAYS.length} plays that make up most of what you see on Sundays.</p>
      <div className="finder"><Tabs cat={cat} set={setCat} /><input id="search" type="search" placeholder="Search plays" aria-label="Search plays" value={q} onChange={e => setQ(e.target.value)} /></div>
      {(['run', 'rpo', 'pass', 'def'] as Cat[]).map(c => {
        const list = found.filter(p => p.cat === c)
        return list.length > 0 && <section key={c}><h2>{CAT_NAME[c]}</h2><p className="lede">{CAT_TEXT[c]}</p><div className="cards">{list.map(p => <Card key={p.id} play={p} team={null} />)}</div></section>
      })}
      {!found.length && <p className="empty">No plays match “{q}”. Try a word like “screen”, “blitz” or “zone”.</p>}
    </div>
  )
}

function Basics() {
  const play = PLAY['inside-zone']
  const sim = simOf(play)
  const [sel, setSel] = useState<PlayerId>('QB')
  const [name, text] = POSITIONS[sim.start[sel].label]
  return (
    <div className="wrap page">
      <h1>The basics</h1>
      <p className="lede">Eleven players on each side. Tap one to find out who he is.</p>
      <div className="viewer">
        <div className="stage"><div className="field"><Field label="Both teams lined up before the snap" onPick={id => id && setSel(id)} scene={{ sim, spec: optsOf(play).spec, look: lookFor(play, null), t: sim.t0, focus: [], selected: sel, lines: false, labels: true }} /></div></div>
        <div className="lesson">
          <section className="now" aria-live="polite"><h2>{name}</h2><p>{text}</p></section>
          <div className="who" role="group" aria-label="Positions">
            {(Object.keys(sim.start) as PlayerId[]).filter((id, i, all) => all.findIndex(o => sim.start[o].label === sim.start[id].label) === i).map(id => <button key={id} aria-pressed={sim.start[id].label === sim.start[sel].label} onClick={() => setSel(id)}>{sim.start[id].label}</button>)}
          </div>
          <p className="hint">Red has the ball and is moving up the screen. White is defending.</p>
        </div>
      </div>
      <h2>Words you will hear</h2>
      <dl className="terms">{TERMS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    </div>
  )
}
