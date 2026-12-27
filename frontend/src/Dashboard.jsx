import I from './icons.jsx'
import Avatar from './Avatar.jsx'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from './supabase.js'

const DAY = 86400000
const today = () => new Date().toLocaleDateString('en-CA')
const short = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const actions = [['🩸', 'Log period', '/cycles', 'bg-rose-100'], ['💙', 'Track symptoms', '/symptoms', 'bg-sky-100'], ['💊', 'Log medications', '/lifestyle?kind=medication', 'bg-orange-100'], ['🍎', 'Track diet', '/lifestyle?kind=meal', 'bg-blue-100'], ['🌙', 'Log sleep', '#checkin', 'bg-indigo-100'], ['🏃', 'Log exercise', '/lifestyle?kind=exercise', 'bg-cyan-100']]
const pagesByName = { symptoms: '/symptoms', cycles: '/cycles', reports: '/reports', nutrition: '/nutrition', lifestyle: '/lifestyle', patterns: '/patterns', learn: '/learn', settings: '/account' }
const fields = [['sleep_hours', 'Sleep (hours)', 24, 0.5], ['fatigue', 'Fatigue (0–10)', 10, 1], ['stress', 'Stress (0–10)', 10, 1], ['water', 'Water (glasses)', 30, 1]]

export default function Dashboard() {
  const [data, setData] = useState({ periods: [], checkins: [], symptoms: [] })
  const [name, setName] = useState('')
  const [pattern, setPattern] = useState('Add check-ins to see a pattern.')
  const [message, setMessage] = useState('')
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))

  const [exercise, setExercise] = useState(0)
  const [bell, setBell] = useState(false)
  const go = useNavigate()

  async function load() {
    const since = new Date(Date.now() - 6 * DAY).toLocaleDateString('en-CA')
    supabase.from('logs').select('*').order('day').then(({ data }) =>
      setExercise(new Set((data ?? []).filter((r) => r.kind === 'exercise' && r.day >= since && r.day <= today()).map((r) => r.day)).size))
    const { data: auth } = await supabase.auth.getSession()
    const user = auth.session?.user
    setName(user?.user_metadata?.full_name || user?.email.split('@')[0] || '')
    const [p, c, s] = await Promise.all([
      supabase.from('periods').select('*').order('start_date'),
      supabase.from('checkins').select('*').order('day'),
      supabase.from('symptoms').select('*').order('logged_on'),
    ])
    const error = p.error || c.error || s.error
    if (error) setMessage(error.message)
    setData({ periods: p.data ?? [], checkins: c.data ?? [], symptoms: s.data ?? [] })

    if (!c.data?.length) return
    try {
      const url = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
      const res = await fetch(`${url}/analysis/sleep-fatigue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(c.data.map(({ sleep_hours, fatigue }) => ({ sleep_hours, fatigue }))),
      })
      if (!res.ok) throw new Error()
      setPattern((await res.json()).message)
    } catch {
      setPattern('Start the backend to see your pattern.')
    }
  }

  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.from('checkins').upsert({ day: today(), ...values }, { onConflict: 'user_id,day' })
    setMessage(error ? error.message : 'Today is saved.')
    if (!error) load()
  }

  const { periods, checkins, symptoms } = data
  const starts = periods.map((p) => Date.parse(p.start_date))
  const gaps = starts.slice(1).map((t, i) => (t - starts[i]) / DAY)
  const last = starts.at(-1)
  const next = gaps.length >= 2 ? `${short(last + Math.min(...gaps) * DAY)} – ${short(last + Math.max(...gaps) * DAY)}` : 'Log 3 periods'
  const latest = checkins.at(-1)
  const done = new Set(checkins.map((c) => c.day))
  let streak = 0
  for (let t = Date.now() - (done.has(today()) ? 0 : DAY); done.has(new Date(t).toLocaleDateString('en-CA')); t -= DAY) streak++
  const cards = [
    ['🗓️', 'Cycle day', last !== undefined ? `Day ${Math.floor((Date.parse(today()) - last) / DAY) + 1}` : 'No data'],
    ['🔮', 'Next period estimate', next],
    ['💙', 'Latest symptom', symptoms.at(-1)?.name ?? 'None yet'],
    ['🏆', 'Check-in streak', `${streak} ${streak === 1 ? 'day' : 'days'}`],
  ]

  const rings = [['🏃', 'Active days', `${exercise}/7`, exercise / 7], ['💧', 'Water', latest ? `${latest.water} gl` : '–', (latest?.water ?? 0) / 8], ['🛏️', 'Sleep', latest ? `${latest.sleep_hours} h` : '–', (latest?.sleep_hours ?? 0) / 8], ['🪷', 'Stress', latest ? `${latest.stress}/10` : '–', (latest?.stress ?? 0) / 10]]
  const year = month.getFullYear()
  const m = month.getMonth()
  const blanks = month.getDay()
  const count = new Date(year, m + 1, 0).getDate()
  const bled = (d) => {
    const date = new Date(year, m, d).toLocaleDateString('en-CA')
    return periods.some((p) => date >= p.start_date && date <= (p.end_date || p.start_date))
  }
  const move = (n) => setMonth(new Date(year, m + n, 1))

  const iso = (d) => new Date(year, m, d).toLocaleDateString('en-CA')
  const days = Array.from({ length: count }, (_, i) => i + 1)
  const x = (d) => 20 + ((d - 1) * 560) / (count - 1)
  const dots = days.map((d) => [d, checkins.find((c) => c.day === iso(d))]).filter(([, c]) => c).map(([d, c]) => [x(d), 150 - c.fatigue * 12])
  const inMonth = checkins.filter((c) => c.day.startsWith(iso(1).slice(0, 7))).length
  const insights = [['📈', pattern], ['🩸', gaps.length >= 2 ? `Next period estimate: ${next}.` : 'Log 3 periods to get an estimate.'], ['💧', latest ? `Your last entry: ${latest.water} glasses of water.` : 'Do your first check-in today.']]

  const Head = ({ title, to }) => (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-lg font-bold">{title}</h2>
      {to && <Link to={to} className="whitespace-nowrap text-sm font-semibold">View →</Link>}
    </div>
  )

  return (
    <main className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold capitalize">Hello {name}!</h1>
          <p className="text-lg">Your health, our priority.</p>
        </div>
        <div className="relative flex items-center gap-3">
          <input className="!w-60 !rounded-full" list="search-pages" placeholder="Search pages…" aria-label="Search pages"
            onChange={(e) => { const to = pagesByName[e.target.value.toLowerCase()]; if (to) go(to) }} />
          <datalist id="search-pages">{Object.keys(pagesByName).map((k) => <option key={k} value={k} />)}</datalist>
          <button className="plain text-2xl" aria-label="Reminders" onClick={() => setBell(!bell)}><I e="🔔" />{!done.has(today()) && <sup className="text-red-500">●</sup>}</button>
          <Link to="/account" aria-label="Settings" className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#28508c] font-bold uppercase text-white"><Avatar tile={name[0]} /></Link>
          {bell && <p className="card absolute right-0 top-14 z-10 w-56 p-3 text-sm">{done.has(today()) ? 'No reminders today.' : 'You haven’t checked in today.'}</p>}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['🗓️', 'Cycle Day', cards[0][2], `Next: ${next}`], ['💧', 'This Month', `${inMonth} / ${count}`, 'days checked in'], ['💙', 'Latest Symptom', cards[2][2], 'from your log'], ['🏆', 'Wellness Streak', cards[3][2], streak ? 'Keep going!' : 'Start today']].map(([icon, title, value, note]) => (
          <div key={title} className="card flex items-center gap-4 p-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#dce9fb] text-3xl"><I e={icon} /></span>
            <div><p>{title}</p><p className="text-2xl font-bold">{value}</p><p className="text-sm">{note}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-[1.7fr_1fr_1fr]">
        <div className="card p-4 lg:col-span-2 xl:col-span-1">
          <Head title="Your Cycle Overview" to="/cycles" />
          <p className="text-right text-xs">Line: fatigue ·Period days (shaded)</p>
          <svg viewBox="0 0 600 180" className="w-full" role="img" aria-label="Period days and fatigue this month">
            {days.map((d) => bled(d) && <rect key={d} x={x(d) - 10} y="10" width="20" height="145" fill="#cfe0f7" />)}
            {[30, 70, 110, 150].map((y) => <line key={y} x1="10" x2="590" y1={y} y2={y} stroke="#e1eaf6" />)}
            <polyline fill="none" stroke="#28508c" strokeWidth="3" points={dots.map((p) => p.join(',')).join(' ')} />
            {dots.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="5" fill="#28508c" />)}
            {new Date().getMonth() === m && new Date().getFullYear() === year && <line x1={x(new Date().getDate())} x2={x(new Date().getDate())} y1="10" y2="155" stroke="#28508c" strokeDasharray="5" />}
            {[1, 8, 15, 22, 29].filter((d) => d <= count).map((d) => <text key={d} x={x(d)} y="174" textAnchor="middle" fontSize="13">{short(Date.parse(iso(d)))}</text>)}
          </svg>
        </div>

        <div className="card p-4">
          <Head title="Quick Actions" />
          <div className="grid grid-cols-3 gap-2">
            {actions.map(([icon, text, to, tint]) => (
              <Link key={to} to={to} onClick={() => to === '#checkin' && document.getElementById('checkin').scrollIntoView()} className={`${tint} rounded-xl px-1 py-4 text-center text-xs font-semibold`}><span className="block text-3xl"><I e={icon} /></span>{text}</Link>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">{month.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</h2>
            <div>
              <button className="plain px-3 text-xl" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
              <button className="plain px-3 text-xl" aria-label="Next month" onClick={() => move(1)}>›</button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-sm">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <b key={d}>{d}</b>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
            {days.map((d) => <span key={d} className={`rounded-full py-1 ${bled(d) ? 'bg-[#a9c6ee]' : ''} ${iso(d) === today() ? '!bg-[#28508c] text-white' : ''}`}>{d}</span>)}
          </div>
          <p className="mt-2 text-xs">Light blue = period, dark = today</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <Head title="Health Insights" to="/patterns" />
          {insights.map(([icon, text]) => (
            <div key={icon} className="flex items-center gap-3 border-t border-[#e1eaf6] py-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#dce9fb] text-xl"><I e={icon} /></span><p className="text-sm">{text}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <Head title="Wellness Tracker" to="/lifestyle" />
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {rings.map(([icon, label, value, part]) => (
                <div key={label}>
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ background: `conic-gradient(#28508c ${Math.min(part, 1) * 360}deg, #dce9fb 0)` }}><span className="flex h-13 w-13 items-center justify-center rounded-full bg-white text-2xl"><I e={icon} /></span></div>
                  <p className="mt-1">{label}</p><b>{value}</b>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-[#dce9fb] p-4">
            <div>
              <h2 className="font-bold">PCOS-Friendly Tip</h2>
              <p className="my-2 text-sm">Include high-fibre foods like vegetables, fruits and whole grains.</p>
              <Link to="/nutrition" className="btn">Learn more →</Link>
            </div>
            <img src="/bowl.jpg" alt="" className="h-28 w-28 rounded-full object-cover" />
          </div>
        </div>
      </div>

      <form id="checkin" onSubmit={save} className="mt-4 grid grid-cols-2 items-end gap-3 md:grid-cols-5">
        <h2 className="col-span-full font-bold">Today’s check-in</h2>
        {fields.map(([key, label, max, step]) => (
          <label key={key}>{label}<input name={key} type="number" min="0" max={max} step={step} required /></label>
        ))}
        <button>Save today</button>
        <p role="status" className="col-span-full text-sm">{message}</p>
      </form>
    </main>
  )
}
