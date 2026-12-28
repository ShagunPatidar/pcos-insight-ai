import I from './icons.jsx'
import Avatar from './Avatar.jsx'
import { predictPeriod, describe, nice } from './predict.js'
import { t, usePrefs } from './prefs.js'
import QuickPanel from './QuickPanel.jsx'
import { togglePeriodDay } from './periodDays.js'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from './supabase.js'

const DAY = 86400000
const today = () => new Date().toLocaleDateString('en-CA')
const short = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const actions = [['🩸', 'Log period', 'period', 'bg-rose-100'], ['💙', 'Track symptoms', 'symptom', 'bg-sky-100'], ['💊', 'Log medications', 'log:medication', 'bg-orange-100'], ['🍎', 'Track diet', 'log:meal', 'bg-blue-100'], ['🌙', 'Log sleep', 'number:sleep_hours', 'bg-indigo-100'], ['🏃', 'Log exercise', 'log:exercise', 'bg-cyan-100']]
const tips = ['Include high-fibre foods like vegetables, fruits and whole grains.', 'A short walk after a meal is an easy habit to start.', 'Try to sleep and wake at similar times each day.', 'Keep a water bottle where you can see it.']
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
  const { lang, reminder } = usePrefs()
  const [panel, setPanel] = useState(null)
  const [tip, setTip] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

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

    const pairs = (c.data ?? []).filter((r) => r.sleep_hours != null && r.fatigue != null)
    if (!pairs.length) return
    try {
      const url = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
      const res = await fetch(`${url}/analysis/sleep-fatigue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pairs.map(({ sleep_hours, fatigue }) => ({ sleep_hours, fatigue }))),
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

  async function tapDay(date) {
    if (date > today()) return setNote('You can’t mark a future date.')
    if (busy) return
    setBusy(true)
    let failed = ''
    for (const change of togglePeriodDay(data.periods, date)) {
      const table = supabase.from('periods')
      const { error } = change.type === 'insert' ? await table.insert(change.values)
        : change.type === 'update' ? await table.update(change.values).eq('id', change.id)
        : await table.delete().eq('id', change.id)
      if (error) { failed = error.message; break }
    }
    await load()
    setNote(failed || 'Calendar updated.')
    setBusy(false)
  }

  const { periods, checkins, symptoms } = data
  const todayWater = checkins.find((c) => c.day === today())?.water ?? 0
  const lastOf = (key) => [...checkins].reverse().find((c) => c[key] != null)?.[key]
  const open = (type) => setPanel({ type, value: type === 'number:water' ? todayWater : type.startsWith('number:') ? Number(lastOf(type.slice(7)) ?? 0) : 3 })
  const showDay = (d) => {
    const c = checkins.find((r) => r.day === iso(d))
    setPanel({ type: 'info', title: short(Date.parse(iso(d))), text: [bled(d) && 'Period day', c?.sleep_hours != null && `Sleep: ${c.sleep_hours} h`, c?.fatigue != null && `Fatigue: ${c.fatigue}/10`, c && `Water: ${c.water} glasses`].filter(Boolean).join('\n') || 'Nothing recorded.' })
  }
  const starts = periods.map((p) => Date.parse(p.start_date))
  const gaps = starts.slice(1).map((t, i) => (t - starts[i]) / DAY)
  const last = starts.at(-1)
  const next = gaps.length >= 2 ? `${short(last + Math.min(...gaps) * DAY)} – ${short(last + Math.max(...gaps) * DAY)}` : 'Log 3 periods'
  const latest = checkins.at(-1)
  const estimate = predictPeriod(periods)
  const predicted = (d) => estimate && !estimate.late && iso(d) >= estimate.from && iso(d) <= estimate.to
  const done = new Set(checkins.map((c) => c.day))
  let streak = 0
  for (let t = Date.now() - (done.has(today()) ? 0 : DAY); done.has(new Date(t).toLocaleDateString('en-CA')); t -= DAY) streak++
  const cards = [
    ['🗓️', 'Cycle day', last !== undefined ? `Day ${Math.floor((Date.parse(today()) - last) / DAY) + 1}` : 'No data'],
    ['🔮', 'Next period estimate', next],
    ['💙', 'Latest symptom', symptoms.at(-1)?.name ?? 'None yet'],
    ['🏆', 'Check-in streak', `${streak} ${streak === 1 ? 'day' : 'days'}`],
  ]

  const sleep = lastOf('sleep_hours')
  const stress = lastOf('stress')
  const rings = [['🏃', 'Active days', `${exercise}/7`, exercise / 7, 'log:exercise'], ['💧', 'Water', `${todayWater} gl`, todayWater / 8, 'number:water'], ['🛏️', 'Sleep', sleep != null ? `${sleep} h` : '–', (sleep ?? 0) / 8, 'number:sleep_hours'], ['🪷', 'Stress', stress != null ? `${stress}/10` : '–', (stress ?? 0) / 10, 'number:stress']]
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
  const dots = days.map((d) => [d, checkins.find((c) => c.day === iso(d))]).filter(([, c]) => c?.fatigue != null).map(([d, c]) => [x(d), 150 - c.fatigue * 12])
  const inMonth = checkins.filter((c) => c.day.startsWith(iso(1).slice(0, 7))).length
  const insights = [['📈', pattern], ['🩸', gaps.length >= 2 ? `Next period estimate: ${next}.` : 'Log 3 periods to get an estimate.'], ['💧', `Water today: ${todayWater} glasses.`]]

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
          <h1 className="text-4xl font-bold capitalize">{t(lang, 'Hello')} {name}!</h1>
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

      {reminder && !done.has(today()) && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">🔔 {t(lang, 'You haven’t checked in today.')} <a className="underline" href="#checkin">✓</a></p>
      )}
      <section className="card mt-4 flex items-center gap-4 p-4">
        <span className="text-3xl">🔮</span>
        <div><h2 className="font-bold">{t(lang, 'Next Period')}</h2><p className="text-sm">{describe(estimate)}</p></div>
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['🗓️', 'Cycle Day', cards[0][2], estimate ? `Next: around ${nice(estimate.date)}` : 'Log 2 periods', 'period'], ['💧', 'This Month', `${inMonth} / ${count}`, 'days checked in', 'number:fatigue'], ['💙', 'Latest Symptom', cards[2][2], 'from your log', 'symptom'], ['🏆', 'Wellness Streak', cards[3][2], streak ? 'Keep going!' : 'Start today', 'number:water']].map(([icon, title, value, note, type]) => (
          <button key={title} type="button" onClick={() => open(type)} className="plain card flex items-center gap-4 p-4 text-left transition hover:-translate-y-1 hover:shadow-lg">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#dce9fb] text-3xl"><I e={icon} /></span>
            <div><p>{t(lang, title)}</p><p className="text-2xl font-bold">{value}</p><p className="text-sm">{note}</p></div>
          </button>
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
            {days.map((d) => <rect key={`hit${d}`} x={x(d) - 9} y="10" width="18" height="145" fill="transparent" className="cursor-pointer" onClick={() => showDay(d)}><title>{short(Date.parse(iso(d)))}</title></rect>)}
            {[1, 8, 15, 22, 29].filter((d) => d <= count).map((d) => <text key={d} x={x(d)} y="174" textAnchor="middle" fontSize="13">{short(Date.parse(iso(d)))}</text>)}
          </svg>
        </div>

        <div className="card p-4">
          <Head title="Quick Actions" />
          <div className="grid grid-cols-3 gap-2">
            {actions.map(([icon, text, type, tint]) => (
              <button key={type} type="button" onClick={() => open(type)} className={`plain ${tint} rounded-xl px-1 py-4 text-center text-xs font-semibold transition hover:scale-105`}><span className="block text-3xl"><I e={icon} /></span>{text}</button>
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
            {days.map((d) => <button key={d} type="button" disabled={busy} aria-pressed={bled(d)} onClick={() => tapDay(iso(d))} className={`plain rounded-full py-1.5 ${bled(d) ? 'bg-rose-500 text-white' : 'hover:bg-rose-100'} ${predicted(d) && !bled(d) ? 'border-2 border-dashed border-rose-400' : ''} ${iso(d) === today() ? 'ring-2 ring-[#1d4ed8]' : ''}`}>{d}</button>)}
          </div>
          <p className="mt-2 text-xs">Tap a date to mark or unmark a period day. Ring = today, dashed = expected.</p>
          <p role="status" className="text-xs font-semibold">{note}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <Head title="Health Insights" to="/patterns" />
          {insights.map(([icon, text]) => (
            <button key={icon} type="button" onClick={() => go(icon === '📈' ? '/patterns' : icon === '🩸' ? '/cycles' : '/timeline')} className="plain flex w-full items-center gap-3 border-t border-[#e1eaf6] py-3 text-left hover:bg-[#f6f8fb]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#dce9fb] text-xl"><I e={icon} /></span><p className="text-sm">{text}</p>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <Head title="Wellness Tracker" to="/lifestyle" />
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {rings.map(([icon, label, value, part, type]) => (
                <button key={label} type="button" onClick={() => open(type)} className="plain rounded-xl py-1 transition hover:scale-105">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ background: `conic-gradient(#28508c ${Math.min(part, 1) * 360}deg, #dce9fb 0)` }}><span className="flex h-13 w-13 items-center justify-center rounded-full bg-white text-2xl"><I e={icon} /></span></div>
                  <p className="mt-1">{label}</p><b>{value}</b>
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-xs">Tap any circle to update.</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-[#dce9fb] p-4">
            <div>
              <h2 className="font-bold">PCOS-Friendly Tip</h2>
              <button type="button" className="plain my-2 block text-left text-sm" onClick={() => setTip((tip + 1) % tips.length)}>{tips[tip]} <b>Next tip ↻</b></button>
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
      {panel && <QuickPanel key={panel.type} panel={panel} periods={periods} onClose={() => setPanel(null)} onSaved={() => { setPanel(null); load() }} />}
    </main>
  )
}
