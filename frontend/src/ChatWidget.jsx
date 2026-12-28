import { useEffect, useRef, useState } from 'react'
import { usePrefs } from './prefs.js'
import I from './icons.jsx'
import { supabase } from './supabase.js'
import { isMyDataQuestion, answerFromRecords, followUp } from './mySummary.js'

const topics = [
  ['💧', 'Acne', 'How is PCOS linked to acne?'], ['🗓️', 'Periods', 'When is a period cycle irregular?'],
  ['🍎', 'Diet', 'What should I eat with PCOS?'], ['🌙', 'Sleep', 'How can I sleep better?'],
  ['🏃', 'Exercise', 'Which exercise helps with PCOS?'], ['🩺', 'Doctor', 'When should I see a doctor?'],
]

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const { hideChat } = usePrefs()

  // Close when clicking or tapping outside the chat, or pressing Escape.
  useEffect(() => {
    if (!open) return
    const outside = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const escape = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  const [chat, setChat] = useState([])
  const [busy, setBusy] = useState(false)

  async function say(question) {
    if (busy) return
    const previous = [...chat].reverse().find((m) => !m.bot)
    const continued = previous?.local ? followUp(question, previous.query ?? previous.text) : null
    const query = continued ?? question
    if (continued || isMyDataQuestion(question)) {
      // Answered in the browser. Marked "local" so it is never sent to the AI.
      setBusy(true)
      setChat([...chat, { text: question, query, local: true }])
      const text = await answerFromRecords(supabase, query).catch(() => 'I could not load your records.')
      setChat([...chat, { text: question, query, local: true }, { bot: true, text, local: true }])
      setBusy(false)
      return
    }
    const next = [...chat, { text: question }]
    setChat(next)
    setBusy(true)
    let reply
    try {
      const { data } = await supabase.auth.getSession()
      const url = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
      // Only real questions and answers are sent back, not error notices.
      const messages = next.filter((m) => !m.error && !m.local).slice(-11)
        .map((m) => ({ role: m.bot ? 'assistant' : 'user', content: m.text.slice(0, 4000) }))
      const res = await fetch(`${url}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ messages }),
      })
      const json = await res.json()
      reply = res.ok ? { bot: true, text: json.reply } : { bot: true, error: true, text: json.detail || 'Could not send that.' }
    } catch {
      reply = { bot: true, error: true, text: 'Could not reach the assistant. Check that the backend is running.' }
    }
    setChat([...next, reply])
    setBusy(false)
  }

  function ask(e) {
    e.preventDefault()
    if (busy) return
    say(new FormData(e.target).get('q'))
    e.target.reset()
  }

  return (
    <div ref={box} hidden={hideChat} className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3 print:hidden">
      {open && (
        <section aria-label="Health assistant" className="w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-3xl border border-[#e4e7ec] bg-white text-[#101828] shadow-2xl">
          <div className="bg-gradient-to-br from-[#6d28d9] to-[#2563eb] p-5 text-white">
            <p className="text-xl font-bold">Hi there 👋</p>
            <p className="text-sm">Ask me about PCOS or this website. AI can be wrong.</p>
          </div>
          <div className="max-h-[45vh] overflow-y-auto p-4" role="log">
            <div className="grid grid-cols-3 gap-2">
              {topics.map(([icon, name, question]) => (
                <button key={name} type="button" onClick={() => say(question)} className="rounded-2xl bg-[#f4f3ff] py-3 text-xs font-semibold">
                  <span className="mb-1 block text-xl text-[#6d28d9]"><I e={icon} /></span>{name}
                </button>
              ))}
            </div>
            {chat.map((m, i) => (
              <p key={i} className={`mt-2 w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.bot ? 'whitespace-pre-wrap bg-[#f2f4f7]' : 'ml-auto bg-[#6d28d9] text-white'}`}>{m.text}</p>
            ))}
            {busy && <p className="mt-2 text-sm text-[#667085]">Thinking…</p>}
          </div>
          <p className="border-t border-[#e4e7ec] px-4 pt-3 text-xs">Questions about your records are answered in your browser. Others go to Google Gemini.</p>
          <form onSubmit={ask} className="flex gap-2 p-3">
            <input name="q" required maxLength={1000} placeholder="Type your question…" aria-label="Your question" className="min-w-0 flex-1 rounded-full border border-[#d0d5dd] px-4 py-2 text-sm" />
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
