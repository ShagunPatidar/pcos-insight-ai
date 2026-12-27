import { useState } from 'react'

const numbers = [['age', 'Age (18 to 45)', 18, 45], ['weight', 'Weight (kg)', 30, 200], ['height', 'Height (cm)', 120, 210]]
const choices = [
  ['cycle', 'Are your periods irregular?'], ['weight_gain', 'Recent weight gain?'],
  ['hair_growth', 'Excess face or body hair?'], ['skin_darkening', 'Dark skin patches?'],
  ['hair_loss', 'Hair loss?'], ['pimples', 'Pimples or acne?'],
  ['fast_food', 'Eat fast food often?'], ['exercise', 'Exercise regularly?'],
]

export default function Screening() {
  const [result, setResult] = useState('')

  async function submit(e) {
    e.preventDefault()
    const answers = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, Number(v)]))
    delete answers.blood_group
    try {
      const url = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
      const res = await fetch(`${url}/screening`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers),
      })
      if (!res.ok) throw new Error()
      const { score } = await res.json()
      setResult(`Research model score: ${score}%. This is not your chance of having PCOS and not a diagnosis. If you have symptoms, see a gynaecologist, whatever the score.`)
    } catch {
      setResult('Could not get a score. Check your answers and that the model is switched on.')
    }
  }

  return (
    <main className="mx-auto max-w-3xl p-5">
      <h1>PCOS screening (experimental)</h1>
      <form onSubmit={submit} onChange={() => setResult('')}>
        {numbers.map(([key, label, min, max]) => (
          <label key={key}>{label}<input name={key} type="number" step={key === 'age' ? 1 : 0.1} min={min} max={max} required /></label>
        ))}
        <label>Blood group (not used in the score)
          <select name="blood_group">{['Not sure', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((g) => <option key={g}>{g}</option>)}</select>
        </label>
        {choices.map(([key, label]) => (
          <label key={key}>{label}
            <select name={key} required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="1">Yes</option>
              <option value="0">No</option>
            </select>
          </label>
        ))}
        <button>Get research score</button>
      </form>
      <p role="status" className="card mt-4 p-4">{result || 'Answer all questions to see a score.'}</p>
    </main>
  )
}
