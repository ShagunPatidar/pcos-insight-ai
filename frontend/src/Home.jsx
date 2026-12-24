const cycles = [31, 45, 38, 52]

const features = [
  ['Cycles', 'Record period dates, flow and pain.'],
  ['Symptoms', 'Note what you feel and how strong it is.'],
  ['Patterns', 'Compare sleep, stress and symptoms over time.'],
]

export default function Home() {
  return (
    <div className="min-h-screen bg-violet-50 text-violet-950">
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="font-extrabold text-violet-700">PCOS Insight AI</p>
        <h1 className="mt-6 max-w-xl text-4xl font-extrabold sm:text-5xl">
          Your cycle may not follow a calendar. Keep your own record.
        </h1>
        <p className="mt-4 max-w-xl text-lg">
          We are building a place to track PCOS symptoms and spot changes
          over time. It does not diagnose or replace a doctor.
        </p>

        <figure className="mt-10 rounded-2xl bg-white p-6">
          <figcaption className="mb-4 font-semibold">
            Example cycle lengths
          </figcaption>
          {cycles.map((days, i) => (
            <div key={i} className="mb-2 flex items-center gap-3">
              <div
                className="h-4 rounded-full bg-pink-300"
                style={{ width: `${days}%` }}
              />
              <span className="text-sm">{days} days</span>
            </div>
          ))}
        </figure>

        <h2 className="mt-12 text-2xl font-extrabold">What we are building</h2>
        <ul className="mt-4 grid gap-6 sm:grid-cols-3">
          {features.map(([title, text]) => (
            <li key={title} className="border-t-4 border-violet-300 pt-3">
              <h3 className="font-extrabold">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}