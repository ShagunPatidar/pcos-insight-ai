import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { supabase } from './supabase.js'
import { useRecords, day, chip } from './hooks.js'
import { togglePeriodDay } from './periodDays.js'
import Avatar from './Avatar.jsx'
import I from './icons.jsx'

const tabs = [['symptoms', '🩺', 'Symptoms'], ['cycle', '🩸', 'Cycle & Period'], ['sleep', '🌙', 'Sleep & Fatigue'], ['nutrition', '🍎', 'Nutrition & Diet']]
const sliders = [['Cramps', 'Pelvic Pain / Cramps'], ['Fatigue', 'Fatigue & Low Energy'], ['Bloating', 'Bloating']]
const extras = ['Headaches', 'Acne', 'Brain fog', 'Hair thinning', 'Back pain', 'Nausea', 'Hot flashes', 'Sugar cravings', 'Mood swings']
const moods = [['😣', 'Stressed'], ['😔', 'Tired'], ['😌', 'Calm'], ['🙂', 'Good'], ['✨', 'Energetic']]
const word = (n) => (n === 0 ? 'None' : n <= 2 ? 'Mild' : n <= 4 ? 'Low' : n <= 6 ? 'Moderate' : 'Severe')
const face = (n) => (n <= 1 ? '👍' : n <= 4 ? '🙂' : n <= 7 ? '😕' : '😣')

export default function DailyTracker() {
  const { periods, symptoms, checkins, logs, error, load } = useRecords()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'symptoms'
  const [date, setDate] = useState(day())
  const [levels, setLevels] = useState({})
  const [picked, setPicked] = useState([])
  const [mood, setMood] = useState('')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const reset = () => { setLevels({}); setPicked([]); setMood(''); setNote('') }
  const bleeding = periods.some((p) => date >= p.start_date && date <= (p.end_date || p.start_date))
  const last = periods.filter((p) => p.start_date <= date).at(-1)
  const cycleDay = last && Math.round((Date.parse(date) - Date.parse(last.start_date)) / 86400000) + 1

  async function run(task, done = 'Saved.') {
    if (busy) return
    setBusy(true)
    const { error } = (await task()) ?? {}
    setBusy(false)
    setMessage(error ? error.message : done)
    if (!error) load()
    return !error
  }

  async function saveSymptoms() {
    const rows = [...sliders.filter(([k]) => levels[k] > 0).map(([k]) => ({ name: k, severity: levels[k], logged_on: date })),
      ...picked.map((name) => ({ name, severity: 5, logged_on: date }))]
    const extra = [mood && { kind: 'mood', detail: mood, day: date }, note.trim() && { kind: 'note', detail: note.trim(), day: date }].filter(Boolean)
    if (!rows.length && !extra.length) return setMessage('Choose something to save first.')
    const ok = await run(async () => {
      if (rows.length) {
        // Saving the same symptom again for a day replaces it.
        const removed = await supabase.from('symptoms').delete().eq('logged_on', date).in('name', rows.map((r) => r.name))
        if (removed.error) return removed
        const added = await supabase.from('symptoms').insert(rows)
        if (added.error) return added
      }
      if (extra.length) return supabase.from('logs').insert(extra)
    })
    if (ok) reset()
  }

  async function togglePeriod() {
    await run(async () => {
      for (const change of togglePeriodDay(periods, date)) {
        const table = supabase.from('periods')
        const result = change.type === 'insert' ? await table.insert(change.values)
          : change.type === 'update' ? await table.update(change.values).eq('id', change.id)
          : await table.delete().eq('id', change.id)
        if (result.error) return result
      }
    })
  }

  function saveForm(e) {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.target))
    run(() => tab === 'sleep'
      ? supabase.from('checkins').upsert({ day: date, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '')) }, { onConflict: 'user_id,day' })
      : supabase.from('logs').insert({ kind: 'meal', detail: v.meal, day: date }))
    e.target.reset()
  }

  const check = checkins.find((c) => c.day === date)
  const mine = symptoms.filter((s) => s.logged_on === date)
  const done = logs.filter((l) => l.day === date && l.kind !== 'note')
  const summary = [check?.sleep_hours != null && `${check.sleep_hours} hrs sleep`, check && `${check.water} glasses of water`,
    mine.length > 0 && `Symptoms: ${mine.length} tracked · average ${(mine.reduce((n, s) => n + s.severity, 0) / mine.length).toFixed(1)}/10`,
    ...done.map((l) => `${l.kind}: ${l.detail}`)].filter(Boolean)
  const count = (d) => [symptoms.filter((s) => s.logged_on === d), checkins.filter((c) => c.day === d), logs.filter((l) => l.day === d)].flat().length
  const weeks = [2, 1, 0].map((w) => symptoms.filter((s) => s.logged_on <= day(w * 7) && s.logged_on > day(w * 7 + 7)).length)
  const top = Object.entries(symptoms.filter((s) => s.logged_on > day(21)).reduce((c, s) => ({ ...c, [s.name]: (c[s.name] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0]

  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ec] bg-white px-6 py-4">
        <div>
          <h2 className="text-3xl font-bold">Daily Tracker</h2>
          <p className="text-sm text-[#667085]">Track symptoms, vitals and daily habits{cycleDay ? ` • Cycle day ${cycleDay}` : ''}</p>
        </div>
        <div className="flex items-center gap-4">
          <input type="date" aria-label="Day to log" className="!w-44" value={date} max={day()} onChange={(e) => { setDate(e.target.value || day()); reset(); setMessage('') }} />
          <Link to="/cycles" aria-label="Cycle history" className="text-xl"><I e="🗓️" /></Link>
          <Link to="/account" aria-label="Settings" className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#eef2ff] font-bold text-[#4f46e5]"><Avatar tile={<I e="👤" />} /></Link>
        </div>
      </header>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          {tabs.map(([key, icon, label]) => <button key={key} className={chip(tab === key)} onClick={() => { setParams({ tab: key }); setMessage('') }}><I e={icon} /> {label}</button>)}
          {date !== day() && <button className="underline ml-auto text-sm" onClick={() => setDate(day())}>Back to today</button>}
        </div>
        <p role="alert" className="text-red-700">{error}</p>

        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
          <section className="card p-5">
            {tab === 'symptoms' && (
              <>
                <h3 className="text-lg font-bold">Log Symptoms & Well-being</h3>
                <p className="mt-4 font-semibold">Symptom Severity (0–10)</p>
                {sliders.map(([key, label]) => {
                  const n = levels[key] ?? 0
                  return (
                    <div key={key} className="grid items-center gap-3 border-b border-[#eef0f4] py-3 sm:grid-cols-[180px_100px_1fr]">
                      <span className="text-sm">{label}</span>
                      <span className="text-sm"><b className="text-emerald-600">{n}</b> • {word(n)}</span>
                      <div className="flex items-center gap-2">
                        <input type="range" min="0" max="10" value={n} aria-label={label} className="pain" onChange={(e) => setLevels({ ...levels, [key]: Number(e.target.value) })} />
                        <span className="text-xl">{face(n)}</span>
                      </div>
                    </div>
                  )
                })}
                <p className="mt-4 font-semibold">Physical & Hormonal Symptoms</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {extras.map((x) => <button key={x} aria-pressed={picked.includes(x)} className={chip(picked.includes(x))} onClick={() => setPicked(picked.includes(x) ? picked.filter((p) => p !== x) : [...picked, x])}>{picked.includes(x) ? '✓' : '+'} {x}</button>)}
                </div>
                <p className="mt-4 font-semibold">Mood & Emotional State</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {moods.map(([icon, name]) => <button key={name} aria-pressed={mood === name} className={`${chip(mood === name)} !rounded-lg !py-2`} onClick={() => setMood(mood === name ? '' : name)}>{icon} {name}</button>)}
                </div>
                <p className="mt-4 font-semibold">Notes & Journal</p>
                <textarea rows="3" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="How did you feel today?" aria-label="Notes" className="mt-2 w-full rounded-lg border border-[#d0d5dd] p-3" />
                <div className="mt-3 flex gap-5 border-t border-[#eef0f4] pt-4"><button disabled={busy} onClick={saveSymptoms}>✓ Save Daily Log</button><button className="underline" onClick={reset}>Reset Form</button></div>
              </>
            )}
            {tab === 'cycle' && (
              <>
                <h3 className="text-lg font-bold">Cycle & Period</h3>
                <p className="my-4">{date} is {bleeding ? 'marked as a period day.' : 'not marked as a period day.'}</p>
                <button disabled={busy} onClick={togglePeriod}>{bleeding ? 'Unmark this day' : 'Mark as period day'}</button>
                <Link to="/cycles" className="ml-4 underline">Flow, pain and history</Link>
              </>
            )}
            {(tab === 'sleep' || tab === 'nutrition') && (
              <form key={tab} onSubmit={saveForm} className="grid gap-3 !border-0 !p-0 !shadow-none">
                <h3 className="text-lg font-bold">{tab === 'sleep' ? 'Sleep & Fatigue' : 'Nutrition & Diet'}</h3>
                {tab === 'sleep' ? [['sleep_hours', 'Hours of sleep', 24, 0.5], ['fatigue', 'Fatigue (0–10)', 10, 1], ['stress', 'Stress (0–10)', 10, 1], ['water', 'Glasses of water', 30, 1]].map(([k, label, max, step]) => (
                  <label key={k}>{label}<input name={k} type="number" min="0" max={max} step={step} required={k === 'sleep_hours'} /></label>
                )) : <label>What did you eat?<input name="meal" required maxLength={100} /></label>}
                <button disabled={busy}>Save</button>
              </form>
            )}
            <p role="status" className="mt-3 text-sm font-semibold">{message}</p>
          </section>

          <div className="space-y-4">
            <section className="card p-5">
              <h3 className="text-lg font-bold">{date === day() ? 'Today’s' : date} Log Summary</h3>
              {summary.length === 0 && <p className="mt-3 text-sm">Nothing logged yet.</p>}
              {summary.map((t, i) => <p key={i} className="mt-3 text-sm"><span className="text-emerald-600">✓</span> {t}</p>)}
              <p className="mt-5 border-t border-[#eef0f4] pt-4 font-semibold">Log History Heatmap</p>
              <div className="mt-2 grid grid-cols-7 gap-2 text-center text-xs text-[#667085]">
                {[6, 5, 4, 3, 2, 1, 0].map((ago) => {
                  const d = day(ago)
                  const n = count(d)
                  return <button key={d} title={`${d}: ${n} entries`} className="plain" onClick={() => { setDate(d); reset() }}>{new Date(d).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}<span className={`mt-1 block h-10 rounded-md ${n === 0 ? 'bg-[#eef0f4]' : n < 3 ? 'bg-emerald-300' : 'bg-emerald-500'}`} /></button>
                })}
              </div>
            </section>
            <section className="rounded-xl border border-[#c7d2fe] bg-gradient-to-br from-[#eef2ff] to-[#faf5ff] p-5">
              <h3 className="text-lg font-bold">✨ Your Symptom Pattern</h3>
              <p className="mt-2 text-sm">{top ? `${top[0]} is your most logged symptom in the last 3 weeks (${top[1]} times).` : 'Log symptoms to see which appear most.'}</p>
              <div className="mt-3 flex h-20 items-end gap-4">
                {weeks.map((n, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end text-xs">{n}<div className="w-full rounded-t bg-[#818cf8]" style={{ height: `${(n / Math.max(...weeks, 1)) * 60}%` }} /><span>{['2 wk ago', 'Last wk', 'This wk'][i]}</span></div>)}
              </div>
              <Link to="/insights" className="mt-3 inline-block text-sm font-semibold text-[#1d4ed8]">View symptom trends →</Link>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
