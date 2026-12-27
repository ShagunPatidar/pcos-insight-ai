import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const tables = [['periods', 'start_date'], ['symptoms', 'logged_on'], ['checkins', 'day'], ['logs', 'day']]

export default function Reports() {
  const [report, setReport] = useState([])

  useEffect(() => {
    const since = new Date(Date.now() - 90 * 86400000).toLocaleDateString('en-CA')
    Promise.all(tables.map(async ([table, date]) => {
      const { data, error } = await supabase.from(table).select('*').order(date)
      return { table, error, rows: (data ?? []).filter((r) => r[date] >= since) }
    })).then(setReport)
  }, [])

  return (
    <main className="mx-auto max-w-3xl p-5">
      <h1 className="text-3xl font-bold">Doctor report: last 3 months</h1>
      <p className="my-2">Self-recorded entries. Not a diagnosis.</p>
      <button onClick={() => window.print()}>Print or save as PDF</button>
      {report.map(({ table, rows, error }) => (
        <section key={table} className="card mt-4 p-4">
          <h2 className="font-bold capitalize">{table}</h2>
          {error && <p>Could not load: {error.message}</p>}
          {!error && rows.length === 0 && <p>No entries.</p>}
          {rows.map((r, i) => (
            <p key={i} className="text-sm">
              {Object.entries(r).filter(([k, v]) => !['id', 'user_id'].includes(k) && v !== null).map(([k, v]) => `${k.replace('_', ' ')}: ${v}`).join(' · ')}
            </p>
          ))}
        </section>
      ))}
    </main>
  )
}
