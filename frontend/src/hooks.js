import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

export const day = (ago = 0) => new Date(Date.now() - ago * 86400000).toLocaleDateString('en-CA')
const tables = { periods: 'start_date', symptoms: 'logged_on', checkins: 'day', logs: 'day' }

// Loads all of the user's records, oldest first.
export function useRecords() {
  const [data, setData] = useState({ periods: [], symptoms: [], checkins: [], logs: [] })
  const [error, setError] = useState('')
  async function load() {
    const results = await Promise.all(Object.entries(tables).map(([t, d]) => supabase.from(t).select('*').order(d)))
    setError(results.find((r) => r.error)?.error.message ?? '')
    setData(Object.fromEntries(Object.keys(tables).map((t, i) => [t, results[i].data ?? []])))
  }
  useEffect(() => { load() }, [])
  return { ...data, error, load }
}
export const chip = (on) => `plain rounded-full border px-4 py-1.5 text-sm font-medium ${on ? 'border-[#4f46e5] bg-[#eef2ff] text-[#4f46e5]' : 'border-[#e4e7ec] bg-white'}`
