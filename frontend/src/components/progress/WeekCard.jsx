import { Check, ChevronRight } from 'lucide-react'
import { CountUp, ProgressBar, Ring, fmt, fmt1 } from './ui'

// The headline summary: how far through the week's goals the user is.
export default function WeekCard({ progress, onOpen }) {
  const { totals, targets, days, range, weekOffset } = progress
  const goal = targets.workoutsPerWeek
  const left = Math.max(0, goal - totals.workoutsDone)
  const message = goal > 0 && left === 0 ? 'Weekly workout goal reached!'
    : weekOffset === 0 ? `${left} more workout${left === 1 ? '' : 's'} to reach your goal`
    : `${totals.workoutsDone} of ${goal} workouts done`
  const bars = [
    { label: 'Workouts', value: totals.workoutsDone, goal, text: `${totals.workoutsDone} / ${goal}` },
    { label: 'Calories (daily avg.)', value: totals.avgCalories, goal: targets.calories, text: `${fmt(totals.avgCalories)} / ${fmt(targets.calories)}` },
    { label: 'Water (daily avg.)', value: totals.avgWater, goal: targets.water, text: `${fmt1(totals.avgWater)} / ${fmt1(targets.water)} L` },
  ]
  return (
    <section className="pg-rise rounded-3xl border border-gold/50 bg-black p-4 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex items-center gap-4 sm:flex-col sm:text-center">
          <Ring value={totals.workoutsDone} goal={goal} size={112} stroke={11}>
            <span className="text-3xl font-extrabold text-gold"><CountUp value={totals.workoutsDone} /><span className="text-sm font-medium text-white/50">/{goal}</span></span>
          </Ring>
          <p className="text-xs text-white/50">workouts</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/50">{weekOffset === 0 ? 'This week' : 'Week of'} · {range}</p>
          <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">{message}</h2>
          <div className="mt-4 space-y-3">
            {bars.map((b, i) => (
              <div key={b.label}>
                <div className="mb-1 flex justify-between gap-2 text-xs"><span className="text-white/70">{b.label}</span><span className="text-white/50">{b.text}</span></div>
                <ProgressBar label={b.label} value={b.value} goal={b.goal} delay={i * 150} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <ul className="flex gap-1.5" aria-label="Days with a completed workout">
          {days.map(d => (
            <li key={d.key} title={`${d.label}: ${d.status}`} aria-label={`${d.label}: ${d.status}`}
              className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold ${
                d.status === 'done' ? 'bg-gold text-black' : d.isToday ? 'border border-gold text-gold' : 'bg-white/10 text-white/40'}`}>
              {d.status === 'done' ? <Check size={14} /> : d.label[0]}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onOpen} aria-haspopup="dialog" className="group flex items-center gap-1 text-xs font-semibold text-gold">
          Day-by-day details<ChevronRight size={16} className="transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  )
}
