const plans = [
  ['🚶 Walking', 'Start with 10–15 minutes at a pace where you can still talk. Build up gradually.'],
  ['💪 Home strength', 'Chair squats, wall push-ups and glute bridges: 1–2 rounds of 8–10 each.'],
  ['🧘 Gentle mobility', 'Neck and shoulder rolls, cat–cow and slow breathing for 10 minutes.'],
  ['💃 Dance', 'Put on music you enjoy for 15–20 minutes.'],
]

export default function Workouts() {
  return (
    <main className="mx-auto max-w-2xl p-5">
      <h1 className="text-3xl font-bold">Home workouts</h1>
      <p className="my-2">General ideas. Stop if you feel pain, dizziness or chest discomfort, and ask a doctor first if you have a health condition.</p>
      {plans.map(([title, text]) => (
        <section key={title} className="card mt-3 p-4"><h2 className="font-bold">{title}</h2><p>{text}</p></section>
      ))}
    </main>
  )
}
