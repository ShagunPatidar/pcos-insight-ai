import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const today = () => new Date().toLocaleDateString('en-CA')

export default function Goals() {
  const [goals, setGoals] = useState([])
  const [message, setMessage] = useState('')

  async function load() {
    const { data, error } = await supabase.from('goals').select('*').order('id')
    if (error) setMessage(error.message)
    else setGoals(data)
  }
  useEffect(() => { load() }, [])

  async function run(query) {
    const { error } = await query
    setMessage(error ? error.message : '')
    if (!error) load()
  }

  function add(e) {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.target))
    run(supabase.from('goals').insert({ title: v.title, target: Number(v.target) }))
    e.target.reset()
  }

  const toggle = (g) => {
    const done = g.done.includes(today()) ? g.done.filter((d) => d !== today()) : [...g.done, today()]
    run(supabase.from('goals').update({ done }).eq('id', g.id))
  }

  const since = new Date(Date.now() - 6 * 86400000).toLocaleDateString('en-CA')

  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Goals and habits</h1>
      <form onSubmit={add} className="mt-5 grid gap-3">
        <label>Goal<input name="title" required maxLength={80} placeholder="Walk for 20 minutes" /></label>
        <label>Days per week<input name="target" type="number" min="1" max="7" defaultValue="3" required /></label>
        <button>Add goal</button>
      </form>
      <p role="status" className="my-3">{message}</p>
      <ul>
        {goals.map((g) => {
          const count = g.done.filter((d) => d >= since).length
          return (
            <li key={g.id}>
              <b>{g.title}</b>
              <p className="text-sm">{count} of {g.target} days in the last 7</p>
              <div className="my-2 h-2 rounded-full bg-[#dce9fb]">
                <div className="h-2 rounded-full bg-[#28508c]" style={{ width: `${Math.min(count / g.target, 1) * 100}%` }} />
              </div>
              <button onClick={() => toggle(g)}>{g.done.includes(today()) ? 'Undo today' : 'Done today'}</button>
              <button className="underline ml-4" onClick={() => run(supabase.from('goals').delete().eq('id', g.id))}>Delete</button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
