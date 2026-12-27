import { useState } from 'react'

export default function Patterns() {
  const [days, setDays] = useState([])
  const [message, setMessage] = useState('')

  function addDay(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    setDays([...days, {
      sleep_hours: Number(form.get('sleep')),
      fatigue: Number(form.get('fatigue')),
    }])
    setMessage('')
    e.target.reset()
  }

  function fillExample() {
    setDays(Array.from({ length: 14 }, (_, i) => ({
      sleep_hours: 4 + (i % 5),
      fatigue: 8 - (i % 5),
    })))
    setMessage('Made-up example data loaded.')
  }

  async function analyse() {
    try {
      const res = await fetch('http://127.0.0.1:8000/analysis/sleep-fatigue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(days),
      })
      if (!res.ok) throw new Error()
      setMessage((await res.json()).message)
    } catch {
      setMessage('Could not analyse. Check that the backend is running.')
    }
  }

  const input = 'rounded-lg border border-violet-300 bg-white p-2'
  const button = 'rounded-lg bg-violet-700 px-4 py-2 text-white'

  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="text-3xl font-extrabold">Sleep and fatigue</h1>
      <form onSubmit={addDay} className="mt-6 flex flex-col gap-3">
        <label htmlFor="sleep">Hours of sleep</label>
        <input id="sleep" name="sleep" type="number" min="0" max="24" step="0.5" required className={input} />
        <label htmlFor="fatigue">Fatigue (0 to 10)</label>
        <input id="fatigue" name="fatigue" type="number" min="0" max="10" required className={input} />
        <button className={button}>Add day</button>
      </form>
      <p className="my-4">Days entered: {days.length}</p>
      <div className="flex gap-3">
        <button onClick={analyse} className={button}>Analyse</button>
        <button onClick={fillExample} className="underline">Use example data</button>
      </div>
      <p role="status" className="mt-4">{message}</p>
    </main>
  )
}