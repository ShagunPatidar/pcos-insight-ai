import * as L from 'lucide-react'

const map = {
  '🏠': 'LayoutDashboard', '💙': 'HeartPulse', '🗓️': 'CalendarDays', '📊': 'ChartColumn', '🌿': 'Leaf', '🍎': 'Apple',
  '🎯': 'Target', '🕒': 'Clock', '🏃': 'Dumbbell', '📈': 'TrendingUp', '👤': 'User', '🧾': 'ClipboardCheck', '📘': 'BookOpen',
  '⚙️': 'Settings', '💧': 'Droplet', '🏆': 'Trophy', '🩸': 'Droplets', '💊': 'Pill', '🌙': 'Moon', '🛏️': 'Bed', '🪷': 'Flower2',
  '🔮': 'CalendarClock', '🤖': 'Bot', '🔔': 'Bell', '📋': 'ClipboardList', '🩺': 'Stethoscope', '✅': 'CircleCheck', '💗': 'Heart', '💬': 'MessageCircle',
}

export default function I({ e, size = '1em' }) {
  const Icon = L[map[e]] ?? L.Circle
  return <Icon size={size} aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" />
}
