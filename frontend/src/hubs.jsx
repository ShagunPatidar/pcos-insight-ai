import Hub from './Hub.jsx'
import Insights from './Insights.jsx'
import Patterns from './Patterns.jsx'
import Timeline from './Timeline.jsx'
import Cycles from './Cycles.jsx'
import Symptoms from './Symptoms.jsx'
import Lifestyle from './Lifestyle.jsx'
import Reports from './Reports.jsx'
import Wellness from './Wellness.jsx'
import Workouts from './Workouts.jsx'
import Nutrition from './Nutrition.jsx'
import Goals from './Goals.jsx'
import Learn from './Learn.jsx'
import Screening from './Screening.jsx'
import ReportCheck from './ReportCheck.jsx'
import Profile from './Profile.jsx'

export const InsightsHub = () => <Hub title="Insights & Patterns" subtitle="See how your records change over time" tabs={[['trends', 'Trends', Insights], ['patterns', 'Pattern check', Patterns]]} />
export const TimelineHub = () => <Hub title="Timeline & Reports" subtitle="Your history and your doctor summary" tabs={[['timeline', 'Timeline', Timeline], ['cycles', 'Cycle history', Cycles], ['symptoms', 'Symptom history', Symptoms], ['lifestyle', 'Medicines & meals', Lifestyle], ['report', 'Doctor report', Reports]]} />
export const WellnessHub = () => <Hub title="Wellness Hub" subtitle="Move, eat, build habits and learn" tabs={[['today', 'Today', Wellness], ['home', 'Home workouts', Workouts], ['recipes', 'Recipes', Nutrition], ['goals', 'Goals', Goals], ['learn', 'Learn & Guide', Learn]]} />
export const CheckHub = () => <Hub title="PCOS Check" subtitle="Screening, your reports and health details. Not a diagnosis." tabs={[['screening', 'Screening', Screening], ['reports', 'Report check', ReportCheck], ['profile', 'Health profile', Profile]]} />
