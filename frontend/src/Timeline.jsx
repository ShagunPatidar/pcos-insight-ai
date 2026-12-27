import { Link } from 'react-router'
import { useRecords } from './hooks.js'

export default function Timeline() {
  const { periods, symptoms, checkins, logs, error } = useRecords()
  const events = [
    ...periods.map((p) => [p.start_date, '🩸', 'Period started'].concat(p.flow ? `${p.flow} flow` : '')),
    ...periods.filter((p) => p.end_date && p.end_date !== p.start_date).map((p) => [p.end_date, '🏁', 'Period ended', '']),
    ...symptoms.map((s) => [s.logged_on, '💗', s.name, `Severity ${s.severity}/10`]),
    ...checkins.map((c) => [c.day, '🌙', 'Check-in', [c.sleep_hours != null && `${c.sleep_hours} h sleep`, c.fatigue != null && `fatigue ${c.fatigue}`, `${c.water} glasses`].filter(Boolean).join(' · ')]),
    ...logs.map((l) => [l.day, '📝', l.kind, l.detail]),
  ].sort((a, b) => b[0].localeCompare(a[0]))
  const days = [...new Set(events.map((e) => e[0]))].slice(0, 30)
  const gaps = periods.slice(1).map((p, i) => (Date.parse(p.start_date) - Date.parse(periods[i].start_date)) / 86400000)
  const counts = symptoms.reduce((c, s) => ({ ...c, [s.name]: (c[s.name] ?? 0) + 1 }), {})
  const common = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0]

  return (
    <main className="mx-auto max-w-6xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Health Timeline & Reports</h2>
        <Link to="/reports" className="btn">⬇ Doctor’s report (PDF)</Link>
      </div>
      <p role="alert" className="text-red-700">{error}</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="ml-3 border-l-2 border-[#c7d2fe] pl-6">
          {days.length === 0 && <p>Nothing recorded yet.</p>}
          {days.map((d) => (
            <section key={d} className="card relative mb-4 p-4">
              <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4 border-white bg-[#4f46e5]" />
              <h3 className="font-bold">{new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</h3>
              {events.filter((e) => e[0] === d).map(([, icon, title, text], i) => <p key={i} className="mt-1 text-sm">{icon} <b className="capitalize">{title}</b> {text}</p>)}
            </section>
          ))}
        </div>
        <aside className="card h-fit p-5">
          {[['Average cycle', gaps.length ? `${Math.round(gaps.reduce((a, b) => a + b) / gaps.length)} days` : 'Log 2 periods'], ['Most common symptom', common ?? 'None yet'], ['Days with records', new Set(events.map((e) => e[0])).size]].map(([t, v]) => (
            <div key={t} className="border-b border-[#eef0f4] py-3 last:border-0"><p className="text-sm text-[#667085]">{t}</p><p className="text-xl font-bold">{v}</p></div>
          ))}
        </aside>
      </div>
    </main>
  )
}
