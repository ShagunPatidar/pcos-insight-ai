import { predictPeriod, describe } from './predict.js'
// Builds answers about the user's own records in the browser. Nothing here is sent to an AI.
const personal = /\b(i|my|me|mera|meri|mere|maine|mujhe)\b/i
const topic = /period|cycle|symptom|sleep|slept|water|glass(es)?|drink|drank|drunk|fatigue|stress|mood|goal|medic|meal|\bate\b|exercise|workout|weight|height|\bage\b|bmi|profile|report|record|data|history|\blogs?\b|logged|paani|\bpani\b|neend|dawai/i
const asksRecord = /when|\blast\b|how (much|many|long)|did i|have i|i (got|had|logged|drank|slept|ate)|show|give|tell|report|record|history|what('s| is| are| was| were)? my|my (last|recent)|mera|meri|\bkab\b|kitn[ai]|yesterday|today|\bkal\b|\baaj\b|did\b/i
// Advice questions go to the AI, even when they mention "my".
const advice = /\bwhere\b|\bkaha[n]?\b|\bkaise\b|\bkyu[n]?\b|\bwhy\b|how (can|do|to|should)|should|can i|is it|normal|irregular|what (should|can)|\bhelp\b|\btips?\b/i
export const isMyDataQuestion = (q) => /summar/i.test(q) || /(next|agl[ae]).*(period|cycle)/i.test(q) && personal.test(q) && !/why|how can|delay/i.test(q) || (personal.test(q) && topic.test(q) && asksRecord.test(q) && !advice.test(q))

const average = (rows, key) => {
  const values = rows.map((r) => r[key]).filter((v) => v != null)
  return values.length ? (values.reduce((a, b) => a + Number(b), 0) / values.length).toFixed(1) : null
}
const count = (names) => Object.entries(names.reduce((c, n) => ({ ...c, [n]: (c[n] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])

// "only for this month" continues the previous question about records.
export function followUp(question, previous) {
  const onlyRange = /^\s*(and |only |just )*(for |in )?(the )?(this|last) (month|week)( only)?[\s?.!]*$/i
  return previous && onlyRange.test(question) ? `${previous.replace(/\b(this|last) (month|week)\b/gi, '')} ${question}` : null
}

function period(question, now) {
  const today = new Date(now)
  const iso = (d) => d.toLocaleDateString('en-CA')
  const y = today.getFullYear(), m = today.getMonth()
  if (/day before yesterday|\bparso\b/i.test(question)) { const d = iso(new Date(y, m, today.getDate() - 2)); return [d, d, `${d} (day before yesterday)`] }
  if (/yesterday|\bkal\b/i.test(question)) { const d = iso(new Date(y, m, today.getDate() - 1)); return [d, d, `yesterday (${d})`] }
  if (/\btoday\b|\baaj\b/i.test(question)) return [iso(today), iso(today), `today (${iso(today)})`]
  if (/this month/i.test(question)) return [iso(new Date(y, m, 1)), iso(today), 'this month']
  if (/last month/i.test(question)) return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0)), 'last month']
  if (/(this|last) week/i.test(question)) return [iso(new Date(now - 6 * 86400000)), iso(today), 'the last 7 days']
  return [iso(new Date(now - 90 * 86400000)), iso(today), 'the last 3 months']
}

export function summarise(data, question, now = Date.now()) {
  if (/next (period|cycle|month)|upcoming|predict|agl[ae]/i.test(question) && /period|cycle|date/i.test(question)) {
    return describe(predictPeriod(data.periods ?? [], new Date(now).toLocaleDateString('en-CA')))
  }
  const [since, until, label] = period(question, now)
  const recent = (table, key) => (data[table] ?? []).filter((r) => r[key] >= since && r[key] <= until).sort((a, b) => a[key].localeCompare(b[key]))
  // A question about one daily value gets a direct answer.
  const single = [
    [/water|glass|drink|drank|drunk|paani|\bpani\b/i, 'water', 'Water', 'glasses'],
    [/sleep|slept|neend/i, 'sleep_hours', 'Sleep', 'hours'],
    [/fatigue/i, 'fatigue', 'Fatigue', 'out of 10'],
    [/stress/i, 'stress', 'Stress', 'out of 10'],
  ].find(([words]) => words.test(question))
  if (single && since === until && !/summar|report/i.test(question)) {
    const [, key, name, unit] = single
    const value = (data.checkins ?? []).find((c) => c.day === since)?.[key]
    return value == null ? `You did not log ${name.toLowerCase()} for ${label}.` : `${name} for ${label}: ${value} ${unit}.`
  }
  const periods = recent('periods', 'start_date')
  const symptoms = recent('symptoms', 'logged_on')
  const checkins = recent('checkins', 'day')
  const logs = recent('logs', 'day')
  const gaps = periods.slice(1).map((p, i) => Math.round((Date.parse(p.start_date) - Date.parse(periods[i].start_date)) / 86400000))
  const show = (label, value, unit = '') => value != null && `${label}: ${value}${unit}`
  const kind = (k) => logs.filter((l) => l.kind === k)

  const sections = [
    ['period|cycle', '🩸 Periods', periods.length ? [`Periods started: ${periods.length}`, `Last started: ${periods.at(-1).start_date}`, `Dates: ${periods.map((p) => p.end_date && p.end_date !== p.start_date ? `${p.start_date} to ${p.end_date}` : p.start_date).join('; ')}`, gaps.length && `Cycle lengths: ${gaps.join(', ')} days`] : []],
    ['symptom', '💗 Symptoms', count(symptoms.map((s) => s.name)).slice(0, 5).map(([name, n]) => `${name}: logged ${n} time(s), average ${average(symptoms.filter((s) => s.name === name), 'severity')}/10`)],
    ['sleep|slept|water|glass|drink|drank|drunk|fatigue|stress|paani|pani|neend', '🌙 Daily check-ins', checkins.length ? [`Days: ${checkins.length}`, show('Average sleep', average(checkins, 'sleep_hours'), ' h'), show('Average fatigue', average(checkins, 'fatigue'), '/10'), show('Average stress', average(checkins, 'stress'), '/10'), show('Average water', average(checkins, 'water'), ' glasses')] : []],
    ['medic|meal|\\bate\\b|diet|exercise|workout|mood', '📝 Lifestyle', [kind('exercise').length && `Workouts logged: ${kind('exercise').length}`, kind('meal').length && `Meals logged: ${kind('meal').length}`, kind('medication').length && `Medicines logged: ${[...new Set(kind('medication').map((l) => l.detail))].join(', ')}`, kind('mood').length && `Most common mood: ${count(kind('mood').map((l) => l.detail))[0][0]}`]],
    ['goal', '🎯 Goals', (data.goals ?? []).map((g) => `${g.title}: ${g.done.filter((d) => d >= new Date(now - 6 * 86400000).toLocaleDateString('en-CA')).length}/${g.target} days this week`)],
    ['weight|height|\\bage\\b|bmi|profile', '👤 Health profile', Object.entries(data.health_profile?.[0]?.answers ?? {}).filter(([, v]) => v !== '').map(([k, v]) => `${k.replaceAll('_', ' ')}: ${v}`)],
  ]
  const asked = sections.filter(([words]) => new RegExp(words, 'i').test(question))
  const text = (asked.length ? asked : sections)
    .map(([, title, lines]) => `${title}\n${lines.filter(Boolean).map((l) => `• ${l}`).join('\n') || '• Nothing logged yet'}`)
    .join('\n\n')
  return `Your records from ${label}\n\n${text}\n\nThis is a summary of what you entered, not a diagnosis. Take it to your doctor if something worries you.`
}

export async function answerFromRecords(supabase, question) {
  const tables = ['periods', 'symptoms', 'checkins', 'logs', 'goals', 'health_profile']
  const results = await Promise.all(tables.map((t) => supabase.from(t).select('*')))
  const failed = tables.filter((_, i) => results[i].error)
  if (failed.length) return `I could not load: ${failed.join(', ')}. Please try again.`
  return summarise(Object.fromEntries(tables.map((t, i) => [t, results[i].data])), question)
}
