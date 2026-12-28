import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { usePrefs } from './prefs.js'

const today = () => new Date().toLocaleDateString('en-CA')
export const changed = () => window.dispatchEvent(new Event('records-changed'))
const openDaily = () => window.dispatchEvent(new Event('open-daily'))
const numbers = [['water', 'Glasses of water', 30, 1], ['sleep_hours', 'Hours of sleep', 24, 0.5], ['fatigue', 'Fatigue (0–10)', 10, 1], ['stress', 'Stress (0–10)', 10, 1]]
const texts = [['exercise', 'Exercise (write "Rest day" if none)', true], ['meal', 'What did you eat?', true], ['medication', 'Medicine taken (optional)'], ['mood', 'Mood (optional)']]

// Today's entries, refreshed after any save and every minute.
function useToday() {
  const [state, setState] = useState(null)
  async function load() {
    const day = today()
    const [c, l] = await Promise.all([
      supabase.from('checkins').select('*').eq('day', day),
      supabase.from('logs').select('*').eq('day', day).order('id'),
    ])
    if (c.error || l.error) return
    const values = {}, ids = {}
    const check = c.data.find((r) => r.day === day)
    numbers.forEach(([k]) => { values[k] = check?.[k] ?? '' })
    if (!check?.water) values.water = ''
    texts.forEach(([k]) => {
      const row = l.data.filter((r) => r.day === day && r.kind === k).at(-1)
      values[k] = row?.detail ?? ''
      ids[k] = row?.id
    })
    const required = [...numbers, ...texts.filter((x) => x[2])]
    const missing = required.filter(([k]) => values[k] === '').map(([k]) => (k === 'meal' ? 'food' : k === 'sleep_hours' ? 'sleep' : k))
    setState({ day, values, ids, missing, total: required.length })
  }
  useEffect(() => {
    load()
    const timer = setInterval(load, 60000)
    window.addEventListener('records-changed', load)
    return () => { clearInterval(timer); window.removeEventListener('records-changed', load) }
  }, [])
  return state
}

export function DailyCard() {
  const state = useToday()
  if (!state) return null
  const done = state.total - state.missing.length
  return (
    <section className="card mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h2 className="font-bold">📋 Today’s log: {done} of {state.total} filled</h2>
        <p className="text-sm">{state.missing.length ? `Still missing: ${state.missing.join(', ')}` : 'All done for today. You can still update it.'}</p>
      </div>
      <button onClick={openDaily}>{done ? 'Update today' : 'Fill today'}</button>
    </section>
  )
}

function DailyForm({ state, onClose }) {
  const [values, setValues] = useState(state.values)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setValues({ ...values, [k]: v })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    const day = today()
    const row = Object.fromEntries(numbers.filter(([k]) => values[k] !== '').map(([k]) => [k, Number(values[k])]))
    let failed = Object.keys(row).length ? (await supabase.from('checkins').upsert({ day, ...row }, { onConflict: 'user_id,day' })).error : null
    for (const [kind] of texts) {
      const detail = String(values[kind]).trim()
      if (failed || !detail || detail === state.values[kind]) continue
      const table = supabase.from('logs')
      // Update today's entry if there is one, so nothing is counted twice.
      failed = (state.ids[kind] && state.day === day ? await table.update({ detail }).eq('id', state.ids[kind]) : await table.insert({ kind, detail, day })).error
    }
    setBusy(false)
    changed()
    if (failed) return setError(failed.message)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Today's log" className="daily max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">Today’s log</h2>
        <form onSubmit={save} className="mt-3 grid grid-cols-2 gap-3 !border-0 !p-0 !shadow-none">
          {numbers.map(([k, label, max, step]) => (
            <label key={k}>{label}<input type="number" min="0" max={max} step={step} value={values[k]} onChange={(e) => set(k, e.target.value)} /></label>
          ))}
          {texts.map(([k, label]) => (
            <label key={k} className="col-span-2">{label}<input maxLength={100} value={values[k]} onChange={(e) => set(k, e.target.value)} /></label>
          ))}
          <p role="alert" className="col-span-2 text-sm text-red-700">{error}</p>
          <button disabled={busy}>Save</button>
          <button type="button" className="underline" onClick={onClose}>Close</button>
        </form>
      </div>
    </div>
  )
}

// Lives in the app shell: shows the night alert on every page and opens the form.
export default function Daily() {
  const state = useToday()
  const { reminder } = usePrefs()
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState('')
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('open-daily', show)
    return () => window.removeEventListener('open-daily', show)
  }, [])
  if (!state) return null
  const late = new Date().getHours() >= 21
  return (
    <>
      {reminder && late && !open && state.missing.length > 0 && hidden !== state.day && (
        <div role="alert" className="fixed left-1/2 top-3 z-40 flex w-[min(34rem,94vw)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 shadow-lg">
          <p className="flex-1 font-semibold">🔔 Before you sleep, fill in: {state.missing.join(', ')}</p>
          <button className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white" onClick={openDaily}>Fill now</button>
          <button aria-label="Dismiss" onClick={() => setHidden(state.day)}>✕</button>
        </div>
      )}
      {open && <DailyForm state={state} onClose={() => setOpen(false)} />}
    </>
  )
}
