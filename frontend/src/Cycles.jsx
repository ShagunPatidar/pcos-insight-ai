import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

export default function Cycles() {
  const [periods, setPeriods] = useState([])
  const [message, setMessage] = useState('')

  async function load() {
    const { data, error } = await supabase.from('periods').select('*').order('start_date', { ascending: false })
    if (error) setMessage(error.message)
    else setPeriods(data)
  }
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const form = e.target
    const v = Object.fromEntries(new FormData(form))
    const { error } = await supabase.from('periods').insert({ start_date: v.start, end_date: v.end || null, flow: v.flow, pain: Number(v.pain) })
    if (error) return setMessage(error.message)
    setMessage('Saved.')
    form.reset()
    load()
  }

  async function remove(id) {
    const { error } = await supabase.from('periods').delete().eq('id', id)
    if (error) setMessage(error.message)
    else load()
  }

  return (
    <main className="mx-auto p-5">
      <h1>Cycle tracker</h1>
      <form onSubmit={save}>
        <label>Start date<input name="start" type="date" required /></label>
        <label>End date<input name="end" type="date" /></label>
        <label>Flow<select name="flow"><option>light</option><option>medium</option><option>heavy</option></select></label>
        <label>Pain (0 to 10)<input name="pain" type="number" min="0" max="10" required /></label>
        <button>Save period</button>
      </form>
      <p role="status" className="my-3">{message}</p>
      <ul>
        {periods.map((p, i) => {
          const next = periods[i - 1]
          const length = next && Math.round((Date.parse(next.start_date) - Date.parse(p.start_date)) / 86400000)
          return (
            <li key={p.id}>
              {[p.start_date, p.flow && `${p.flow} flow`, p.pain != null && `pain ${p.pain}`, length && `cycle ${length} days`].filter(Boolean).join(', ')}{' '}
              <button className="underline" onClick={() => remove(p.id)}>Delete</button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
