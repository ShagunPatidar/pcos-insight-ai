import './prefs.js'
import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { supabase } from './supabase.js'
import Daily from './Daily.jsx'
import ChatWidget from './ChatWidget.jsx'
import Nav from './Nav.jsx'
import I from './icons.jsx'
import { InsightsHub, TimelineHub, WellnessHub, CheckHub } from './hubs.jsx'
import Home from './Home.jsx'
import Dashboard from './Dashboard.jsx'
import Account from './Account.jsx'

const files = import.meta.glob('./{DailyTracker,Insights,Timeline,Wellness,Symptoms,Cycles,Reports,Lifestyle,Nutrition,Patterns,Learn,Goals,Workouts,ReportCheck,Profile,Assistant,Screening}.jsx', { eager: true })
const page = ([path, icon, label, name, sub]) => ({
  path, icon, label, sub,
  Page: name === 'Dashboard' ? Dashboard : name === 'Account' ? Account : files[`./${name}.jsx`]?.default,
})
const hubs = { Insights: InsightsHub, Timeline: TimelineHub, Wellness: WellnessHub, Check: CheckHub }
const main = [
  ['/dashboard', '🏠', 'Dashboard', Dashboard],
  ['/tracker', '📋', 'Daily Tracker', files['./DailyTracker.jsx']?.default],
  ['/insights', '📈', 'Insights & Patterns', hubs.Insights],
  ['/timeline', '🕒', 'Timeline & Reports', hubs.Timeline],
  ['/wellness', '💗', 'Wellness Hub', hubs.Wellness],
  ['/check', '🩺', 'PCOS Check', hubs.Check],
  ['/account', '⚙️', 'Settings', Account],
].map(([path, icon, label, Page]) => ({ path, icon, label, Page }))
// Old addresses keep working; they are just not listed in the sidebar.
const others = ['Cycles', 'Symptoms', 'Lifestyle', 'Reports', 'Nutrition', 'Goals', 'Workouts', 'Learn', 'Screening', 'ReportCheck', 'Profile', 'Assistant']
  .map((n) => ({ path: n === 'ReportCheck' ? '/report-check' : `/${n.toLowerCase()}`, Page: files[`./${n}.jsx`]?.default, sub: true }))
const menu = [...main, ...others].filter((m) => m.Page)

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
            <Nav menu={menu} name={session.user.user_metadata?.full_name || session.user.email.split('@')[0]} />
          </aside>
          <div className="min-w-0 pb-24">
            <ChatWidget />
            <Daily />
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
