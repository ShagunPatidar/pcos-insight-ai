import { useState } from 'react'
import { useRecords, day, chip } from './hooks.js'

export default function Insights() {
  const { periods, symptoms, checkins, error } = useRecords()
  const [range, setRange] = useState(30)
  const [tab, setTab] = useState('Sleep & fatigue')
  const [picked, setPicked] = useState(null)

  const dates = Array.from({ length: range }, (_, i) => day(range - 1 - i))
  const x = (i) => 30 + (i * 540) / (range - 1)
  const rows = dates.map((d) => checkins.find((c) => c.day === d))
  const series = [['sleep_hours', '#2563eb', 24 / 2], ['fatigue', '#f43f5e', 10]]
  const names = [...new Set(symptoms.filter((s) => s.logged_on >= dates[0]).map((s) => s.name))]
  const both = rows.filter((r) => r?.sleep_hours != null && r?.fatigue != null)
  const avg = (list, key) => (list.reduce((n, r) => n + Number(r[key]), 0) / list.length).toFixed(1)
  const short = both.filter((r) => r.sleep_hours < 7)
  const long = both.filter((r) => r.sleep_hours >= 7)

  return (
    <main className="mx-auto max-w-6xl p-5">
      <h2 className="text-2xl font-bold">Insights & Patterns</h2>
      <p role="alert" className="text-red-700">{error}</p>
      <section className="card mt-4 p-5">
        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex gap-2">{['Sleep & fatigue', 'Symptom trends'].map((t) => <button key={t} className={chip(tab === t)} onClick={() => setTab(t)}>{t}</button>)}</div>
          <div className="flex gap-2">{[7, 14, 30].map((n) => <button key={n} className={chip(range === n)} onClick={() => { setRange(n); setPicked(null) }}>{n}D</button>)}</div>
        </div>
        {tab === 'Sleep & fatigue' ? (
          <>
            <svg viewBox="0 0 600 220" className="mt-4 w-full" role="img" aria-label="Sleep and fatigue over time">
              {dates.map((d, i) => periods.some((p) => d >= p.start_date && d <= (p.end_date || p.start_date)) && <rect key={d} x={x(i) - 270 / range} y="10" width={540 / range} height="180" fill="#ffe4e6" />)}
              {[10, 55, 100, 145, 190].map((y) => <line key={y} x1="30" x2="570" y1={y} y2={y} stroke="#eef0f4" />)}
              {series.map(([key, color, max]) => {
                const points = rows.map((r, i) => r?.[key] != null && [x(i), 190 - (Math.min(r[key], max) / max) * 180]).filter(Boolean)
                return <g key={key}><polyline fill="none" stroke={color} strokeWidth="3" points={points.join(' ')} />{points.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="4" fill={color} />)}</g>
              })}
              {dates.map((d, i) => <rect key={d} x={x(i) - 270 / range} y="10" width={540 / range} height="180" fill="transparent" className="cursor-pointer" onClick={() => setPicked(i)} />)}
              {[0, Math.floor((range - 1) / 2), range - 1].map((i) => <text key={i} x={x(i)} y="210" textAnchor="middle" fontSize="11">{dates[i].slice(5)}</text>)}
            </svg>
            <p className="text-center text-sm">🔵 Sleep (0–12 h) · 🔴 Fatigue (0–10) · pink = period</p>
            {picked !== null && <p className="mt-2 text-center font-semibold">{dates[picked]}: {rows[picked]?.sleep_hours ?? '–'} h sleep, fatigue {rows[picked]?.fatigue ?? '–'}/10</p>}
          </>
        ) : (
          <div className="mt-4">
            {names.length === 0 && <p>No symptoms logged in this period.</p>}
            {names.map((n) => {
              const list = symptoms.filter((s) => s.name === n && s.logged_on >= dates[0])
              return <div key={n} className="mt-3 text-sm">{n}: {list.length} entries, average {avg(list, 'severity')}/10<div className="h-2 rounded-full bg-[#eef0f4]"><div className="h-2 rounded-full bg-[#4f46e5]" style={{ width: `${avg(list, 'severity') * 10}%` }} /></div></div>
            })}
          </div>
        )}
      </section>
      <section className="card mt-4 border-[#c7d2fe] p-5">
        <h3 className="font-bold">What your records show</h3>
        <p className="mt-2">{both.length < 14 || short.length < 3 || long.length < 3
          ? `Not enough data yet (${both.length} days with sleep and fatigue). At least 14 are needed, with both short and longer nights.`
          : `Average fatigue was ${avg(short, 'fatigue')}/10 after under 7 hours of sleep, and ${avg(long, 'fatigue')}/10 after 7 hours or more. This does not show cause.`}</p>
      </section>
    </main>
  )
}
