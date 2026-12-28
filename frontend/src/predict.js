const DAY = 86400000
const iso = (t) => new Date(t).toISOString().slice(0, 10)

// Estimates the next period start from the person's own recent cycle lengths.
export function predictPeriod(periods, today = new Date().toLocaleDateString('en-CA')) {
  const starts = periods.map((p) => p.start_date).sort()
  // Very short or long gaps are usually a mistaken tap or a period that was not logged.
  const gaps = starts.slice(1).map((d, i) => (Date.parse(d) - Date.parse(starts[i])) / DAY).filter((g) => g >= 15 && g <= 90).slice(-6)
  if (!gaps.length) return null
  const sorted = [...gaps].sort((a, b) => a - b)
  const mid = sorted.length / 2
  const typical = Math.round(sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2)
  const last = Date.parse(starts.at(-1))
  const from = iso(last + sorted[0] * DAY)
  const to = iso(last + sorted.at(-1) * DAY)
  return { date: iso(last + typical * DAY), from, to, cycles: gaps.length, late: to < today }
}
export const nice = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export function describe(p) {
  if (!p) return 'Log at least 2 periods (more than 2 weeks apart) to get an estimate.'
  const range = p.from === p.to ? '' : ` It could be between ${nice(p.from)} and ${nice(p.to)}.`
  const note = p.late ? ' That window has passed, so log your latest period, or see a doctor if it is very late.' : ''
  return `Next period around ${nice(p.date)}.${range} Based on ${p.cycles} cycle(s), so treat it as a rough guess, not for contraception.${note}`
}
