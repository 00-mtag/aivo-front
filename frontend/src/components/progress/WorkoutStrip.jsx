import { Check, Dumbbell, Moon, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardTitle, LinkButton, useGrow } from './ui'

const STYLE = {
  done: { box: 'border-gold/60 bg-gold/10', icon: Check, text: 'text-gold', label: 'Done' },
  todo: { box: 'border-white/25', icon: Dumbbell, text: 'text-white/80', label: 'To do' },
  missed: { box: 'border-red-500/40 bg-red-500/5', icon: X, text: 'text-red-400', label: 'Missed' },
  rest: { box: 'border-white/5 opacity-60', icon: Moon, text: 'text-white/40', label: 'Rest' },
  'before-account': { box: 'border-white/5 opacity-40', icon: Moon, text: 'text-white/30', label: 'Not tracked' },
}

export default function WorkoutStrip({ progress, onDetails, root }) {
  const { days, totals, targets } = progress
  const grown = useGrow()
  const hasPlan = days.some(d => d.plan) || totals.workoutsDone > 0
  const maxMin = Math.max(1, ...days.map(d => d.minutes || 0))
  return (
    <Card>
      <CardTitle icon={Dumbbell} hint={`${totals.workoutsDone} of ${targets.workoutsPerWeek} done · ${totals.minutes} active minutes`}
        action={<LinkButton onClick={onDetails}>See details</LinkButton>}>Workouts by day</CardTitle>
      {hasPlan ? (<>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((d, i) => {
            const s = STYLE[d.status] ?? STYLE.rest, Icon = s.icon
            return (
              <div key={d.key} className={`flex flex-col items-center rounded-xl border px-0.5 py-3 text-center ${s.box} ${d.isToday ? 'ring-1 ring-gold' : ''}`}>
                <p className="text-[11px] text-white/60 sm:text-xs">{d.isToday ? 'Today' : d.label}</p>
                <div className="my-2 flex h-20 w-2.5 items-end overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <div className="w-full rounded-full bg-gold transition-all duration-1000 ease-out motion-reduce:transition-none"
                    style={{ height: grown ? `${((d.minutes || 0) / maxMin) * 100}%` : '0%', transitionDelay: `${i * 70}ms` }} />
                </div>
                <Icon size={16} className={s.text} />
                <p className={`mt-1 text-[10px] font-semibold sm:text-xs ${s.text}`}>{d.status === 'done' ? `${d.minutes}m` : s.label}</p>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-xs text-white/40">Taller bar means more active minutes that day.</p>
      </>) : (
        <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
          <p className="text-sm text-white/60">Start or create your workout plan. Completed workouts show up here day by day.</p>
          <Link to={`${root}/workouts`} className="mt-3 inline-block rounded-full bg-gold px-5 py-2 text-xs font-semibold text-black">Go to Workouts</Link>
        </div>
      )}
    </Card>
  )
}
