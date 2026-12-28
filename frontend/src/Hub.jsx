import { useSearchParams } from 'react-router'
import { t, usePrefs } from './prefs.js'

export default function Hub({ title, subtitle, tabs }) {
  const [params, setParams] = useSearchParams()
  const { lang } = usePrefs()
  const active = tabs.find(([key]) => key === params.get('tab')) ?? tabs[0]
  const [key, , Page] = active
  return (
    <div className="hub">
      <header className="border-b border-[#e4e7ec] bg-white px-6 pt-4">
        <h1 className="text-3xl font-bold">{t(lang, title)}</h1>
        <p className="text-sm text-[#667085]">{subtitle}</p>
        <nav className="mt-3 flex gap-6 overflow-x-auto">
          {tabs.map(([k, label]) => (
            <button key={k} onClick={() => setParams({ tab: k })} className={`plain whitespace-nowrap border-b-2 py-2 font-semibold ${k === key ? 'border-[#1d4ed8] text-[#1d4ed8]' : 'border-transparent text-[#667085]'}`}>{t(lang, label)}</button>
          ))}
        </nav>
      </header>
      <div className="p-6"><Page key={key} /></div>
    </div>
  )
}
