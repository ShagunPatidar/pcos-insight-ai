const topics = [
  ['What is PCOS (PMOS)?', 'A hormone condition, renamed PMOS in 2026, that can affect periods, skin, hair, metabolism and mood.'],
  ['Periods', 'Periods may be irregular, far apart or missing. A doctor can check the cause.'],
  ['Skin and hair', 'Some people have acne, extra face or body hair, or thinning scalp hair.'],
  ['Metabolic health', 'It is linked with insulin resistance and a higher risk of type 2 diabetes. Ask about screening.'],
  ['Mental wellbeing', 'Anxiety and low mood are more common. Support is worth asking for.'],
]

export default function Learn() {
  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Learn</h1>
      <p className="mt-1">General information, not a diagnosis.</p>
      {topics.map(([title, text]) => (
        <details key={title} className="card mt-3 p-4">
          <summary className="cursor-pointer font-bold">{title}</summary>
          <p className="mt-2">{text}</p>
        </details>
      ))}
    </main>
  )
}
