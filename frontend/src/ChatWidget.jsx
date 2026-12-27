import { useState } from 'react'
import I from './icons.jsx'

const topics = [
  ['💧', 'Acne', ['acne', 'pimple', 'skin'], 'PCOS can raise androgen hormones, which can contribute to acne. A doctor or dermatologist can suggest options.'],
  ['🗓️', 'Periods', ['period', 'cycle', 'irregular'], 'For most adults, cycles shorter than 21 days, longer than 35, or fewer than 8 a year are worth discussing with a doctor.'],
  ['🍎', 'Diet', ['diet', 'food', 'eat'], 'No single diet is proven best. Aim for balanced meals with vegetables, protein and whole grains.'],
  ['🌙', 'Sleep', ['sleep'], 'Keep regular sleep and wake times, and reduce screens and late caffeine.'],
  ['🏃', 'Exercise', ['exercise', 'workout', 'walk'], 'Choose activity you can keep doing. Walking plus strength exercises twice a week is a good start.'],
  ['🩺', 'Doctor', ['doctor', 'pain', 'bleeding', 'faint'], 'See a doctor for very irregular periods, heavy bleeding or strong pain. For fainting or severe pain, get urgent help (112 in India).'],
]

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [chat, setChat] = useState([])
  const say = (question, reply) => setChat((c) => [...c, { text: question }, { bot: true, text: reply }].slice(-8))

  function ask(e) {
    e.preventDefault()
    const question = new FormData(e.target).get('q')
    const found = topics.find(([, , words]) => words.some((w) => question.toLowerCase().includes(w)))
    say(question, found ? found[3] : 'I only have answers about acne, periods, diet, sleep, exercise and seeing a doctor.')
    e.target.reset()
  }

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3 print:hidden">
      {open && (
        <section aria-label="Health assistant" className="w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-3xl border border-[#e4e7ec] bg-white text-[#101828] shadow-2xl">
          <div className="bg-gradient-to-br from-[#6d28d9] to-[#2563eb] p-5 text-white">
            <p className="text-xl font-bold">Hi there 👋</p>
            <p className="text-sm">Ask a quick question. Prepared answers, not live AI.</p>
          </div>
          <div className="max-h-[45vh] overflow-y-auto p-4" role="log">
            <div className="grid grid-cols-3 gap-2">
              {topics.map(([icon, name, , reply]) => (
                <button key={name} type="button" onClick={() => say(name, reply)} className="rounded-2xl bg-[#f4f3ff] py-3 text-xs font-semibold">
                  <span className="mb-1 block text-xl text-[#6d28d9]"><I e={icon} /></span>{name}
                </button>
              ))}
            </div>
            {chat.map((m, i) => (
              <p key={i} className={`mt-2 w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.bot ? 'bg-[#f2f4f7]' : 'ml-auto bg-[#6d28d9] text-white'}`}>{m.text}</p>
            ))}
          </div>
          <form onSubmit={ask} className="flex gap-2 border-t border-[#e4e7ec] p-3">
            <input name="q" required placeholder="Type your question…" aria-label="Your question" className="min-w-0 flex-1 rounded-full border border-[#d0d5dd] px-4 py-2 text-sm" />
            <button aria-label="Send" className="rounded-full bg-[#6d28d9] px-4 text-white">➤</button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close assistant' : 'Open assistant'}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#6d28d9] to-[#2563eb] text-3xl text-white shadow-xl">
        {open ? '✕' : <I e="💬" />}
      </button>
    </div>
  )
}
