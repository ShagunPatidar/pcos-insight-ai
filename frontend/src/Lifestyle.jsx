import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { supabase } from './supabase.js'

export default function Lifestyle() {
  const [params] = useSearchParams()
  const [rows, setRows] = useState([])
  const [message, setMessage] = useState('')

  async function load() {
    const { data, error } = await supabase.from('logs').select('*').order('day', { ascending: false })
    if (error) setMessage(error.message)
    else setRows(data)
  }
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const form = e.target
    const { error } = await supabase.from('logs').insert(Object.fromEntries(new FormData(form)))
    if (error) return setMessage(error.message)
    setMessage('Saved.')
    form.reset()
    load()
  }

  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Medication, diet and exercise</h1>
      <form onSubmit={save} className="mt-5 grid gap-3">
        <label>Type
          <select name="kind" key={params.get('kind')} defaultValue={params.get('kind') ?? 'medication'}>
            <option value="medication">Medication</option>
            <option value="meal">Meal</option>
            <option value="exercise">Exercise</option>
          </select>
        </label>
        <label>Details<input name="detail" required maxLength={100} /></label>
        <label>Date<input name="day" type="date" required /></label>
        <button>Save</button>
      </form>
      <p role="status" className="my-3">{message}</p>
      <ul>{rows.map((r) => <li key={r.id}>{r.day} · {r.kind}: {r.detail}</li>)}</ul>
    </main>
  )
}
