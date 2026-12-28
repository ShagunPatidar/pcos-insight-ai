import { useState } from 'react'
import { Link } from 'react-router'
import { supabase } from './supabase.js'
import { useRecords, day, chip } from './hooks.js'

const workouts = [['🧘', 'Gentle yoga flow', '15 min · low', 'from-violet-200 to-violet-400'], ['🏋️', 'Strength basics', '20 min · moderate', 'from-slate-300 to-slate-500'], ['🚶', 'Easy walk', '25 min · low', 'from-emerald-200 to-emerald-400'], ['💃', 'Dance break', '15 min · moderate', 'from-rose-200 to-rose-400']]

export default function Wellness() {
  const { checkins, logs, error, load } = useRecords()
  const [message, setMessage] = useState('')
  const active = new Set(logs.filter((l) => l.kind === 'exercise' && !/rest/i.test(l.detail ?? '') && l.day >= day(6)).map((l) => l.day)).size
  const water = checkins.find((c) => c.day === day())?.water ?? 0

  async function run(query, done) {
    const { error } = await query
    setMessage(error ? error.message : done)
    if (!error) load()
  }

  return (
    <main className="mx-auto max-w-6xl p-5">
      <h2 className="text-2xl font-bold">Wellness Hub</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className={chip(true)}>Workouts</span>
        <Link to="/nutrition" className={chip(false)}>Recipes</Link>
        <Link to="/goals" className={chip(false)}>Habit goals</Link>
      </div>
      <p role="status" className="my-2 text-sm font-semibold">{error || message}</p>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          {workouts.map(([icon, title, meta, color]) => (
            <section key={title} className="card overflow-hidden">
              <div className={`flex h-32 items-center justify-center bg-gradient-to-br text-6xl ${color}`}>{icon}</div>
              <div className="p-4"><h3 className="font-bold">{title}</h3><p className="text-sm text-[#667085]">{meta}</p>
                <button className="mt-3" onClick={() => run(supabase.from('logs').insert({ kind: 'exercise', detail: title, day: day() }), `${title} logged.`)}>Log workout</button></div>
            </section>
          ))}
        </div>
        <div className="space-y-4">
          <section className="card p-5 text-center">
            <h3 className="font-bold">Weekly movement goal</h3>
            <div className="mx-auto mt-3 flex h-36 w-36 items-center justify-center rounded-full" style={{ background: `conic-gradient(#10b981 ${Math.min(active / 4, 1) * 360}deg, #eef0f4 0)` }}>
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white text-3xl font-bold">{active} / 4</div>
            </div>
            <p className="mt-2 text-sm">active days in the last 7</p>
          </section>
          <section className="card p-5">
            <h3 className="font-bold">Daily hydration</h3>
            <div className="mt-3 flex justify-between">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <button key={n} aria-label={`${n} glasses`} className={`plain text-2xl ${n <= water ? '' : 'opacity-25'}`} onClick={() => run(supabase.from('checkins').upsert({ day: day(), water: n }, { onConflict: 'user_id,day' }), `${n} glasses saved.`)}>🥛</button>)}
            </div>
            <p className="mt-2 text-sm">{water} glasses today. Tap a glass to update.</p>
          </section>
        </div>
      </div>
    </main>
  )
}
