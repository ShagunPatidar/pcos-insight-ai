import { Link } from 'react-router'
import I from './icons.jsx'

const nav = [['Home', '#home'], ['About', '#why'], ['Features', '#features'], ['How It Works', '#how'], ['FAQ', '#faq']]
const features = [['🗓️', 'Period Tracking'], ['💙', 'Symptom Tracker'], ['🤖', 'Health Assistant'], ['🌿', 'Lifestyle Tracker'], ['🍎', 'Meal Log'], ['📊', 'Health Reports']]
const steps = [['👤', 'Create Your Account'], ['📋', 'Track Your Health'], ['📈', 'See Your Patterns'], ['💙', 'Live Healthier']]
const faqs = [
  ['What is PCOS?', 'A hormone condition, now also called PMOS, that can affect periods, skin, hair and metabolism. A doctor can diagnose it.'],
  ['How can tracking help?', 'A dated record makes changes easier to describe to your doctor.'],
  ['Is my health data private?', 'Records are saved online under your account, with rules that limit each user to their own data.'],
]
const dot = 'mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#dce9fb] text-2xl text-[#1c3a66]'

export default function Home() {
  return (
    <div id="home" className="bg-[#f4f8fd]">
      <header className="sticky top-0 z-20 bg-[#f4f8fd]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <b className="text-lg"><I e="🪷" /> PCOS Insight AI</b>
          <nav className="hidden gap-7 font-semibold lg:flex">{nav.map(([t, h]) => <a key={t} href={h}>{t}</a>)}</nav>
          <div className="flex gap-2 whitespace-nowrap">
            <Link to="/login" className="btn-line">Login</Link>
            <Link to="/login?signup" className="btn !hidden sm:!inline-block">Sign Up Free →</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center md:grid-cols-2">
        <div className="px-5 py-12">
          <h1 className="text-5xl font-bold md:text-6xl">PCOS Insight AI</h1>
          <p className="mt-3 text-3xl">Track. Understand. Thrive.</p>
          <p className="mt-4 max-w-md text-lg">Your personal companion for PCOS/PCOD tracking, menstrual health and overall wellness.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/login?signup" className="btn">Get Started Free →</Link>
            <a href="#features" className="btn-line">Learn More</a>
          </div>
        </div>
        <img src="/hero.jpg" alt="" className="w-full self-end [mask-image:linear-gradient(to_right,transparent,black_12%)]" />
      </section>

      <section id="features" className="relative mx-auto -mt-4 max-w-6xl px-5">
        <div className="card grid grid-cols-2 gap-y-5 p-6 text-center sm:grid-cols-3 lg:grid-cols-6">
          {features.map(([icon, name]) => (
            <div key={name}><div className={dot}><I e={icon} /></div><p className="mt-2 font-semibold">{name}</p></div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-5xl px-5 py-12 text-center">
        <h2 className="text-3xl font-bold">How It Works</h2>
        <p>A simple 4-step journey to better health</p>
        <div className="mt-7 grid gap-6 sm:grid-cols-4">
          {steps.map(([icon, text]) => (
            <div key={text}><div className={dot}><I e={icon} /></div><p className="mt-3 font-semibold">{text}</p></div>
          ))}
        </div>
      </section>

      <section id="why" className="mx-auto max-w-6xl px-5">
        <div className="grid items-center overflow-hidden rounded-3xl bg-[#dde9f8] md:grid-cols-2">
          <div className="p-8">
            <h2 className="text-4xl font-bold">Why Choose<br />PCOS Insight AI?</h2>
            {['Privacy focused: each account sees its own records', 'Patterns based on your own entries', 'Easy and intuitive tracking'].map((t) => (
              <p key={t} className="mt-3"><I e="✅" /> {t}</p>
            ))}
            <Link to="/login?signup" className="btn mt-6">Start Tracking →</Link>
          </div>
          <img src="/why.jpg" alt="" className="h-full w-full object-cover" />
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-2xl px-5 py-12">
        <h2 className="text-center text-3xl font-bold">Frequently Asked Questions</h2>
        {faqs.map(([q, a]) => (
          <details key={q} className="card mt-3 p-4"><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-2">{a}</p></details>
        ))}
      </section>

      <footer className="bg-[#1c3a66] px-5 py-10 text-center text-white">
        <b><I e="🪷" /> PCOS Insight AI</b>
        <p className="text-sm">Track • Understand • Thrive</p>
        <p className="mt-4 text-xs text-[#cfe0f7]">For personal tracking and education. Not medical advice.</p>
      </footer>
    </div>
  )
}
