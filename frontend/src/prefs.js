import { useEffect, useState } from 'react'

const defaults = { dark: false, large: false, reminder: true, hideChat: false, lang: 'en' }
const hindi = {
  Dashboard: 'डैशबोर्ड', 'Daily Tracker': 'दैनिक ट्रैकर', 'Insights & Patterns': 'जानकारी और पैटर्न', 'Timeline & Reports': 'टाइमलाइन और रिपोर्ट', 'Wellness Hub': 'वेलनेस हब', 'PCOS Check': 'PCOS जाँच', Settings: 'सेटिंग्स',
  Trends: 'रुझान', 'Pattern check': 'पैटर्न जाँच', Timeline: 'टाइमलाइन', 'Cycle history': 'मासिक चक्र इतिहास', 'Symptom history': 'लक्षण इतिहास', 'Medicines & meals': 'दवा और भोजन', 'Doctor report': 'डॉक्टर रिपोर्ट', Today: 'आज', 'Home workouts': 'घर पर व्यायाम', Recipes: 'रेसिपी', Goals: 'लक्ष्य', 'Learn & Guide': 'सीखें', Screening: 'स्क्रीनिंग', 'Report check': 'रिपोर्ट जाँच', 'Health profile': 'स्वास्थ्य प्रोफ़ाइल',
  Profile: 'प्रोफ़ाइल', Security: 'सुरक्षा', 'Privacy and data': 'गोपनीयता और डेटा', Preferences: 'पसंद',
  'Cycle Day': 'चक्र का दिन', 'This Month': 'इस महीने', 'Latest Symptom': 'नया लक्षण', 'Wellness Streak': 'लगातार दिन', 'Next Period': 'अगला पीरियड', Hello: 'नमस्ते',
  'Dark mode': 'डार्क मोड', Language: 'भाषा', 'Large text': 'बड़े अक्षर', 'Daily check-in reminder': 'रोज़ की याद', 'Hide chat button': 'चैट बटन छिपाएँ',
  'You haven’t checked in today.': 'आपने आज की जानकारी नहीं भरी है।',
}
export const t = (lang, text) => (lang === 'hi' && hindi[text]) || text

export function getPrefs() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem('prefs')) } } catch { return defaults }
}
function apply(p) {
  const root = document.documentElement
  root.classList.toggle('dark', p.dark)
  root.classList.toggle('large', p.large)
  root.lang = p.lang
}
export function setPref(key, value) {
  const next = { ...getPrefs(), [key]: value }
  try { localStorage.setItem('prefs', JSON.stringify(next)) } catch { /* storage blocked */ }
  apply(next)
  window.dispatchEvent(new Event('prefs'))
}
export function usePrefs() {
  const [prefs, setPrefs] = useState(getPrefs)
  useEffect(() => {
    const update = () => setPrefs(getPrefs())
    window.addEventListener('prefs', update)
    return () => window.removeEventListener('prefs', update)
  }, [])
  return prefs
}
apply(getPrefs())
