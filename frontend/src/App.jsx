import I from './icons.jsx'
import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Link, Navigate } from 'react-router'
import { supabase } from './supabase.js'
import Avatar from './Avatar.jsx'
import ChatWidget from './ChatWidget.jsx'
import Home from './Home.jsx'
import Dashboard from './Dashboard.jsx'
import Account from './Account.jsx'

const files = import.meta.glob('./{Symptoms,Cycles,Reports,Lifestyle,Nutrition,Patterns,Learn,Goals,Timeline,Workouts,ReportCheck,Profile,Assistant,Screening}.jsx', { eager: true })
const menu = [
  ['/dashboard', '🏠', 'Dashboard', 'Dashboard'], ['/symptoms', '💙', 'Symptom Tracker', 'Symptoms'],
  ['/cycles', '🗓️', 'Menstrual Tracker', 'Cycles'], ['/reports', '📊', 'Health Reports', 'Reports'],
  ['/lifestyle', '🌿', 'Lifestyle Tracker', 'Lifestyle'], ['/nutrition', '🍎', 'Nutrition Guide', 'Nutrition'],
  ['/goals', '🎯', 'Goals', 'Goals'], ['/timeline', '🕒', 'Health Timeline', 'Timeline'],
  ['/workouts', '🏃', 'Home Workouts', 'Workouts'], ['/patterns', '📈', 'Patterns', 'Patterns'], ['/profile', '👤', 'Health Profile', 'Profile'], ['/report-check', '🧾', 'Report Check', 'ReportCheck'], ['/learn', '📘', 'Learn', 'Learn'], ['/screening', '🩺', 'PCOS Screening', 'Screening'], ['/assistant', '💬', 'AI Assistant', 'Assistant'], ['/account', '⚙️', 'Settings', 'Account'],
].map(([path, icon, label, name]) => ({
  path, icon, label,
  Page: name === 'Dashboard' ? Dashboard : name === 'Account' ? Account : files[`./${name}.jsx`]?.default,
})).filter((m) => m.Page)

export default function App() {
  const [session, setSession] = useState(undefined)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="p-8">Loading…</p>

  return (
    <BrowserRouter>
      {!session ? (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Account />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <div className="shell">
          <div className="mobilebar">
            <button aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>☰</button>
            <b>PCOS Insight AI</b>
          </div>
          {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}
          <aside className={`side ${menuOpen ? 'open' : ''}`} onClick={(e) => e.target.closest('a') && setMenuOpen(false)}>
            <div className="mb-4 text-center">
              <p className="text-4xl"><I e="🪷" /></p>
              <p className="font-serif text-xl font-bold text-[#1c3a66]">PCOS Insight AI</p>
              <p className="text-xs">Track • Understand • Thrive</p>
            </div>
            <Link to="/account" aria-label="Open settings" className="mx-auto mb-3 h-20 w-20 !justify-center overflow-hidden !rounded-full border-2 border-white/40 !p-0 text-3xl">
              <Avatar tile={<I e="👤" />} />
            </Link>
            <nav>
              {menu.map((m) => <NavLink key={m.path} to={m.path}><I e={m.icon} size={18} /> <span>{m.label}</span></NavLink>)}
            </nav>
            <div className="extra mt-5 rounded-2xl bg-[#e8f1fd] p-4 text-center text-sm">
              <p className="font-serif text-lg italic">You’re not alone</p>
              <p>Let’s take care of your health.</p>
              <Link to="/learn" className="btn mt-3 !text-white">Explore support →</Link>
            </div>
            <button className="mt-4 px-3 font-semibold" onClick={() => supabase.auth.signOut()}>Logout</button>
          </aside>
          <div className="min-w-0 pb-24">
            <ChatWidget />
            <Routes>
              {menu.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </div>
      )}
    </BrowserRouter>
  )
}
