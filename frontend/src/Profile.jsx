import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const yn = ['Yes', 'No', 'Not sure']
const groups = [
  ['Basics', [['age', 'Age (years)'], ['height', 'Height (cm)'], ['weight', 'Weight (kg)'], ['waist', 'Waist (cm)'], ['hip', 'Hip (cm)'], ['first_period', 'Age at first period'], ['family', 'PCOS in close family', yn], ['diabetes_family', 'Diabetes in close family', yn]]],
  ['Periods', [['cycle_length', 'Usual cycle length (days)'], ['periods_year', 'Periods in the last year'], ['pregnancy', 'Trying for pregnancy', yn]]],
  ['Signs', [['acne', 'Persistent acne', yn], ['hair_growth', 'Excess face or body hair', yn], ['hair_loss', 'Scalp hair thinning', yn], ['dark_patches', 'Dark skin patches', yn], ['skin_tags', 'Skin tags', yn], ['weight_gain', 'Recent weight gain', yn]]],
  ['Blood tests (leave blank if your units differ)', [['testosterone', 'Total testosterone (ng/dL)'], ['amh', 'AMH (ng/mL)'], ['lh', 'LH (mIU/mL)'], ['fsh', 'FSH (mIU/mL)'], ['tsh', 'TSH (mIU/L)'], ['prolactin', 'Prolactin (ng/mL)'], ['glucose', 'Fasting glucose (mg/dL)'], ['insulin', 'Fasting insulin (µIU/mL)'], ['hba1c', 'HbA1c (%)'], ['cholesterol', 'Total cholesterol (mg/dL)'], ['vitamin_d', 'Vitamin D (ng/mL)']]],
  ['Ultrasound', [['follicles_left', 'Follicle count, left ovary'], ['follicles_right', 'Follicle count, right ovary'], ['volume_left', 'Left ovary volume (mL)'], ['volume_right', 'Right ovary volume (mL)'], ['pcom', 'Report mentions polycystic ovaries', yn]]],
]

export default function Profile() {
  const [answers, setAnswers] = useState(null)
  const [message, setMessage] = useState('')
  const [step, setStep] = useState(0)

  useEffect(() => {
    supabase.from('health_profile').select('answers').maybeSingle().then(({ data, error }) => {
      if (error) setMessage(error.message)
      else setAnswers(data?.answers ?? {})
    })
  }, [])

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.from('health_profile').upsert({ answers }, { onConflict: 'user_id' })
    setMessage(error ? error.message : 'Saved.')
  }

  if (!answers) return <main className="p-5">{message || 'Loading…'}</main>

  const set = (key, value) => { setAnswers({ ...answers, [key]: value }); setMessage('') }
  const bmi = answers.weight && answers.height ? (answers.weight / (answers.height / 100) ** 2).toFixed(1) : null

  const icons = ['👤', '🗓️', '🔍', '🧪', '🩻']
  const names = ['Basics', 'Periods', 'Signs', 'Blood tests', 'Ultrasound']
  const total = groups.reduce((n, [, f]) => n + f.length, 0)
  const filled = groups.flatMap(([, f]) => f).filter(([key]) => answers[key]).length
  const [title, fields] = groups[step]

  return (
    <main className="mx-auto max-w-4xl p-5">
      <div className="rounded-3xl bg-gradient-to-r from-[#1c3a66] to-[#4f7fc4] p-6 text-white">
        <h1 className="text-3xl font-bold">Health profile</h1>
        <p>Fill in what you know. Every field is optional.</p>
        <div className="mt-4 h-2 rounded-full bg-white/30">
          <div className="h-2 rounded-full bg-white" style={{ width: `${(filled / total) * 100}%` }} />
        </div>
        <p className="mt-2 text-sm">{filled} of {total} filled{bmi && ` · BMI ${bmi}`}</p>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {names.map((name, i) => (
          <button key={name} type="button" onClick={() => setStep(i)}
            className={`plain rounded-2xl border p-2 text-xs font-semibold sm:text-sm ${i === step ? 'border-[#28508c] bg-[#28508c] text-white' : 'border-[#e1eaf6] bg-white'}`}>
            <span className="block text-2xl">{icons[i]}</span>{name}
          </button>
        ))}
      </div>

      <form onSubmit={save} className="mt-4">
        <h2 className="mb-4 text-xl font-bold">{title}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {fields.map(([key, label, options]) => options ? (
            <div key={key}>
              <p className="mb-1.5 text-sm font-semibold">{label}</p>
              <div className="flex gap-2">
                {options.map((o) => (
                  <button key={o} type="button" aria-pressed={answers[key] === o}
                    onClick={() => set(key, answers[key] === o ? '' : o)}
                    className={`plain flex-1 rounded-full border px-2 py-2 text-sm ${answers[key] === o ? 'border-[#28508c] bg-[#28508c] text-white' : 'border-[#c9d8ee]'}`}>{o}</button>
                ))}
              </div>
            </div>
          ) : (
            <label key={key}>{label}
              <input type="number" min="0" step="any" value={answers[key] ?? ''} onChange={(e) => set(key, e.target.value)} />
            </label>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <button type="button" className="underline" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
          <button>Save profile</button>
          <button type="button" className="underline" disabled={step === groups.length - 1} onClick={() => setStep(step + 1)}>Next →</button>
        </div>
        <p role="status" className="mt-3 text-center">{message}</p>
      </form>
    </main>
  )
}
