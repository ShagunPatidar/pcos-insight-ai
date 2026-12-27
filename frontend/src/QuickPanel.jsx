import { useState } from 'react'
import { supabase } from './supabase.js'
import { togglePeriodDay } from './periodDays.js'

const numbers = {
  water: ['Glasses of water today', 30, 1],
  sleep_hours: ['Hours you slept', 24, 0.5],
  stress: ['Stress today (0–10)', 10, 1],
  fatigue: ['Fatigue today (0–10)', 10, 1],
}
const logs = { medication: 'Which medicine did you take?', meal: 'What did you eat?', exercise: 'What exercise did you do?' }
const symptoms = ['Acne', 'Bloating', 'Fatigue', 'Headache', 'Mood swings', 'Cravings', 'Hair thinning']
export const today = () => new Date().toLocaleDateString('en-CA')

export default function QuickPanel({ panel, periods, onClose, onSaved }) {
  const [value, setValue] = useState(panel.value ?? 0)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bleeding = periods.some((p) => today() >= p.start_date && today() <= (p.end_date || p.start_date))

  async function run(task) {
    if (busy) return
    setBusy(true)
    const { error } = await task()
    setBusy(false)
    if (error) return setError(error.message)
    onSaved()
  }

  async function togglePeriod() {
    for (const change of togglePeriodDay(periods, today())) {
      const table = supabase.from('periods')
      const result = change.type === 'insert' ? await table.insert(change.values)
        : change.type === 'update' ? await table.update(change.values).eq('id', change.id)
        : await table.delete().eq('id', change.id)
      if (result.error) return result
    }
    return {}
  }

  const chip = (on) => `plain rounded-full border px-3 py-1.5 text-sm ${on ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-[#d0d5dd]'}`
  const [type, key] = panel.type.split(':')

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        {type === 'number' && (
          <>
            <h2 className="text-lg font-bold">{numbers[key][0]}</h2>
            <div className="my-5 flex items-center justify-center gap-5">
              <button autoFocus aria-label="Less" onClick={() => setValue(Math.max(0, value - numbers[key][2]))}>−</button>
              <b className="w-14 text-4xl">{value}</b>
              <button aria-label="More" onClick={() => setValue(Math.min(numbers[key][1], value + numbers[key][2]))}>+</button>
            </div>
            <button disabled={busy} onClick={() => run(() => supabase.from('checkins').upsert({ day: today(), [key]: value }, { onConflict: 'user_id,day' }))}>Save</button>
          </>
        )}
        {type === 'log' && (
          <form className="!border-0 !p-0 !shadow-none" onSubmit={(e) => { e.preventDefault(); run(() => supabase.from('logs').insert({ kind: key, detail: text, day: today() })) }}>
            <h2 className="mb-4 text-lg font-bold">{logs[key]}</h2>
            <input autoFocus required maxLength={100} aria-label={logs[key]} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="mt-4" disabled={busy}>Save</button>
          </form>
        )}
        {type === 'symptom' && (
          <>
            <h2 className="text-lg font-bold">What are you feeling?</h2>
            <div className="my-3 flex flex-wrap justify-center gap-2">
              {symptoms.map((s) => <button key={s} className={chip(text === s)} onClick={() => setText(s)}>{s}</button>)}
            </div>
            <label className="text-sm">How strong: <b>{value}/10</b>
              <input type="range" min="0" max="10" value={value} onChange={(e) => setValue(Number(e.target.value))} />
            </label>
            <button className="mt-4" disabled={!text || busy} onClick={() => run(() => supabase.from('symptoms').insert({ name: text, severity: value, logged_on: today() }))}>Save</button>
          </>
        )}
        {type === 'period' && (
          <>
            <h2 className="text-lg font-bold">Period today</h2>
            <p className="my-4">{bleeding ? 'Today is marked as a period day.' : 'Today is not marked yet.'}</p>
            <button autoFocus disabled={busy} onClick={() => run(togglePeriod)}>{bleeding ? 'Unmark today' : 'Mark today'}</button>
          </>
        )}
        {type === 'info' && (
          <>
            <h2 className="text-lg font-bold">{panel.title}</h2>
            <p className="my-4 whitespace-pre-line">{panel.text}</p>
          </>
        )}
        <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>
        <button className="underline mt-2" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
