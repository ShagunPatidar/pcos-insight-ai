import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const sources = [
  ['periods', 'start_date', '🩸', (r) => ['Period started', r.flow && `${r.flow} flow`, r.pain != null && `pain ${r.pain}/10`].filter(Boolean).join(', ')],
  ['symptoms', 'logged_on', '💙', (r) => `${r.name}, severity ${r.severity}/10`],
  ['checkins', 'day', '🌙', (r) => [r.sleep_hours != null && `Slept ${r.sleep_hours} h`, r.fatigue != null && `fatigue ${r.fatigue}/10`, r.stress != null && `stress ${r.stress}/10`, `${r.water} glasses of water`].filter(Boolean).join(', ')],
  ['logs', 'day', '🌿', (r) => `${r.kind}: ${r.detail}`],
]

export default function Timeline() {
  const [items, setItems] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    Promise.all(sources.map(async ([table, date, icon, text]) => {
      const { data, error } = await supabase.from(table).select('*').order(date, { ascending: false })
      if (error) setMessage(`${table}: ${error.message}`)
      return (data ?? []).map((r) => ({ day: r[date], icon, text: text(r) }))
    })).then((all) => setItems(all.flat().sort((a, b) => b.day.localeCompare(a.day))))
  }, [])

  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Health timeline</h1>
      <p role="status" className="my-2">{message}</p>
      {!items && <p>Loading…</p>}
      {items?.length === 0 && <p>Nothing recorded yet.</p>}
      <ul>
        {items?.map((item, i) => (
          <li key={i} className="flex gap-3">
            <span className="text-2xl">{item.icon}</span>
            <div><b>{item.day}</b><p>{item.text}</p></div>
          </li>
        ))}
      </ul>
    </main>
  )
}
