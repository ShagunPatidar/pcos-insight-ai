import { Link, NavLink, useLocation } from 'react-router'
import Avatar from './Avatar.jsx'
import I from './icons.jsx'
import { supabase } from './supabase.js'
import { t, usePrefs } from './prefs.js'

const groups = {
  '/tracker': [['Symptoms', '/tracker?tab=symptoms'], ['Cycle & Period', '/tracker?tab=cycle'], ['Sleep & Fatigue', '/tracker?tab=sleep'], ['Nutrition', '/tracker?tab=nutrition']],
  '/wellness': [['Workouts', '/workouts'], ['Recipes', '/nutrition']],
}

export default function Nav({ menu, name }) {
  const { pathname, search } = useLocation()
  const { lang } = usePrefs()
  return (
    <>
      <nav>
        {menu.filter((m) => !m.sub).map((m) => {
          const subs = groups[m.path]
          const open = subs && (pathname === m.path || subs.some(([, to]) => to === pathname))
          return (
            <div key={m.path}>
              <NavLink to={m.path}><I e={m.icon} size={18} /> <span>{t(lang, m.label)}</span>{subs && <span className="ml-auto text-xs">{open ? '▴' : '▾'}</span>}</NavLink>
              {open && subs.map(([label, to]) => {
                const current = to === pathname + search || (!search && to.endsWith('tab=symptoms') && pathname === '/tracker')
                return <Link key={to} to={to} className={`!py-1.5 !pl-10 !text-sm ${current ? '!font-bold !text-white' : ''}`}>{label}</Link>
              })}
            </div>
          )
        })}
      </nav>
      <div className="mt-6 flex items-center gap-3 border-t border-white/15 pt-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10"><Avatar tile={<I e="👤" />} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <button className="underline text-xs" onClick={() => supabase.auth.signOut()}>Logout</button>
        </div>
        <Link to="/account" aria-label="Settings" className="!p-1"><I e="⚙️" size={18} /></Link>
      </div>
    </>
  )
}
