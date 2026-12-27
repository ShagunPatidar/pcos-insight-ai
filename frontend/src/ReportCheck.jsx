import { useState } from 'react'

const groups = [
  ['Irregular periods or ovulation', ['My cycles are often shorter than 21 or longer than 35 days', 'I have fewer than 8 periods a year']],
  ['Signs of high androgens', ['A doctor noted excess face or body hair, acne or hair loss', 'My blood report shows high testosterone or androgens']],
  ['Ovary findings', ['My ultrasound report mentions polycystic ovaries', 'My lab report marks AMH as high']],
]

export default function ReportCheck() {
  const [adult, setAdult] = useState(false)
  const [ticked, setTicked] = useState([])
  const toggle = (item) => setTicked(ticked.includes(item) ? ticked.filter((t) => t !== item) : [...ticked, item])
  const found = groups.filter(([, items]) => items.some((i) => ticked.includes(i))).map(([name]) => name)

  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Report check</h1>
      <p className="my-2">Tick what applies. Nothing here is saved or sent. This is not a diagnosis.</p>
      <label className="card flex gap-3 p-4">
        <input type="checkbox" style={{ width: 'auto' }} checked={adult} onChange={() => setAdult(!adult)} />
        I am 18 or older and my first period was at least 8 years ago
      </label>

      {adult && groups.map(([name, items]) => (
        <section key={name} className="card mt-3 p-4">
          <h2 className="font-bold">{name}</h2>
          {items.map((item) => (
            <label key={item} className="mt-2 flex gap-3">
              <input type="checkbox" style={{ width: 'auto' }} checked={ticked.includes(item)} onChange={() => toggle(item)} />
              {item}
            </label>
          ))}
        </section>
      ))}

      <div role="status" className="card mt-4 p-4">
        {!adult ? <p>This check is only for adults who meet the condition above. Otherwise, please see a doctor.</p> : (
          <>
            <p><b>Features to discuss:</b> {found.join(', ') || 'none ticked'}</p>
            <p className="mt-2">Doctors generally look for at least two of these three, after ruling out other causes such as thyroid or prolactin problems. Ticking fewer does not rule PCOS out. Please take your reports to a gynaecologist or endocrinologist.</p>
          </>
        )}
      </div>
    </main>
  )
}
