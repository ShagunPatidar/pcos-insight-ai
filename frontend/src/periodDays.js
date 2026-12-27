const shift = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10)

// Returns the database changes needed when a calendar date is tapped.
export function togglePeriodDay(periods, date) {
  const end = (p) => p.end_date || p.start_date
  const inside = periods.find((p) => date >= p.start_date && date <= end(p))
  if (inside) {
    const { id, start_date } = inside
    if (start_date === end(inside)) return [{ type: 'delete', id }]
    if (date === start_date) return [{ type: 'update', id, values: { start_date: shift(date, 1) } }]
    const trim = { type: 'update', id, values: { end_date: shift(date, -1) } }
    if (date === end(inside)) return [trim]
    return [trim, { type: 'insert', values: { start_date: shift(date, 1), end_date: end(inside) } }]
  }
  const before = periods.find((p) => end(p) === shift(date, -1))
  const after = periods.find((p) => p.start_date === shift(date, 1))
  if (before && after) {
    return [{ type: 'delete', id: after.id }, { type: 'update', id: before.id, values: { end_date: end(after) } }]
  }
  if (before) return [{ type: 'update', id: before.id, values: { end_date: date } }]
  if (after) return [{ type: 'update', id: after.id, values: { start_date: date, end_date: end(after) } }]
  return [{ type: 'insert', values: { start_date: date, end_date: date } }]
}
