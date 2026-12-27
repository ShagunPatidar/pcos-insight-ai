import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const names = ['Fatigue', 'Acne', 'Hair thinning', 'Face or body hair', 'Weight changes', 'Bloating', 'Mood swings', 'Cravings', 'Poor sleep']

export default function Symptoms() {
  const [rows, setRows] = useState([])
  const [message, setMessage] = useState('')

  async function load() {
    const { data, error } = await supabase.from('symptoms').select('*').order('logged_on', { ascending: false })
    if (error) setMessage(error.message)
    else setRows(data)
  }
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const form = e.target
    const { error } = await supabase.from('symptoms').insert(Object.fromEntries(new FormData(form)))
    if (error) return setMessage(error.message)
    setMessage('Saved.')
    form.reset()
    load()
  }

  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Symptom tracker</h1>
      <form onSubmit={save} className="mt-5 grid gap-3">
        <label>Symptom (pick or type your own)
          <input name="name" list="symptom-names" required maxLength={50} />
        </label>
        <datalist id="symptom-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <label>Date<input name="logged_on" type="date" required /></label>
        <label>Severity (0 to 10)<input name="severity" type="number" min="0" max="10" required /></label>
        <button>Save symptom</button>
      </form>
      <p role="status" className="my-3">{message}</p>
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            {r.logged_on} · {r.name} · {r.severity}/10
            <div className="mt-2 h-2 rounded-full bg-[#dce9fb]">
              <div className="h-2 rounded-full bg-[#28508c]" style={{ width: `${r.severity * 10}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
