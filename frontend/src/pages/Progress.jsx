import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CalendarCheck, ChevronLeft, ChevronRight, Dumbbell, Flame, LayoutDashboard, Loader2, Scale, TrendingDown, TrendingUp, UtensilsCrossed } from 'lucide-react'
import Sidebar from '../components/dashboard/Sidebar'
import ErrorBoundary from '../components/progress/ErrorBoundary'
import useProgress from '../lib/useProgress'
import { CountUp, MotionStyles, StatTile, fmt } from '../components/progress/ui'
import WeekCard from '../components/progress/WeekCard'
import WeekDetail from '../components/progress/WeekDetail'
import WorkoutStrip from '../components/progress/WorkoutStrip'
import NutritionCard from '../components/progress/NutritionCard'
import { CaloriesChart, WeightCard } from '../components/progress/Charts'
import { Badges, Insights } from '../components/progress/Highlights'
import { api } from '../lib/api'
import { todayKey } from '../lib/progress'

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workouts', label: 'Workouts', icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrition', icon: UtensilsCrossed },
  { id: 'body', label: 'Body', long: ' & awards', icon: Scale },
]

function SectionTabs({ active, onChange }) {
  const refs = useRef([])
  const index = SECTIONS.findIndex(s => s.id === active)
  const onKeyDown = e => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (index + step + SECTIONS.length) % SECTIONS.length
    onChange(SECTIONS[next].id)
    refs.current[next]?.focus()
  }
  return (
    <div className="sticky top-0 z-30 -mx-5 mt-4 bg-[#161616]/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8">
      <div role="tablist" aria-label="Progress sections" onKeyDown={onKeyDown} className="relative grid grid-cols-4 rounded-2xl border border-white/10 bg-card p-1">
        <span aria-hidden="true" className="absolute bottom-1 left-1 top-1 rounded-xl bg-gold transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ width: 'calc((100% - 0.5rem) / 4)', transform: `translateX(${index * 100}%)` }} />
        {SECTIONS.map((s, i) => (
          <button key={s.id} ref={el => { refs.current[i] = el }} type="button" role="tab" id={`tab-${s.id}`} aria-controls="progress-panel"
            aria-selected={active === s.id} tabIndex={active === s.id ? 0 : -1} onClick={() => onChange(s.id)}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${active === s.id ? 'text-black' : 'text-white/60 hover:text-white'}`}>
            <s.icon size={16} aria-hidden="true" />
            <span>{s.label}{s.long && <span className="hidden sm:inline">{s.long}</span>}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// One clear suggestion for what to do now. Only shown for the current week.
function NextStep({ progress, root }) {
  const today = progress.days.find(d => d.isToday)
  if (progress.weekOffset !== 0 || !today) return null
  const step = today.status === 'todo'
    ? { title: `Today: ${today.plan?.name || 'your planned workout'}`, to: `${root}/workouts`, cta: 'Start workout' }
    : !today.meals?.length
      ? { title: 'No meals logged yet today', to: `${root}/nutrition`, cta: 'Log a meal' }
      : null
  if (!step) return null
  return (
    <div className="pg-rise flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4">
      <div><p className="text-xs text-gold">Next step</p><p className="text-sm font-semibold">{step.title}</p></div>
      <Link to={step.to} className="flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110">{step.cta}<ArrowRight size={14} /></Link>
    </div>
  )
}

function ProgressBody() {
  const root = useLocation().pathname.startsWith('/preview') ? '/preview' : '/app'
  const [offset, setOffset] = useState(0)
  const [detail, setDetail] = useState(null) // null | 'workouts' | 'food' | 'water'
  const [section, setSection] = useState('overview')
  const hook = useProgress(offset) ?? {}

  // Works whether the hook returns the data directly, or wraps it as { progress, loading, error }.
  const p = hook.progress ?? hook
  const reload = hook.reload ?? hook.refetch
  const updateWeight = async (weight) => {
    await api.post('/progress', {
      record_date: todayKey(),
      weight: Number(weight.toFixed(2)),
    })
    if (typeof reload === 'function') reload()
  }
  const shapeOk = Array.isArray(p.days) && p.totals && p.targets && p.weight
  // 'loading' | 'error' | 'ready'
  let status = hook.status ?? (hook.loading ? 'loading' : hook.error ? 'error' : 'ready')
  if (status === 'ready' && !shapeOk) status = 'error'
  const WeightIcon = p.weight?.change > 0 ? TrendingUp : TrendingDown

  return (
    <>
      <MotionStyles />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Your Progress</h1>
          <p className="text-sm text-white/70">Built from the workouts and meals you log.</p>
        </div>
        <div className="flex items-center gap-2">
        {offset !== 0 && <button type="button" onClick={() => setOffset(0)} className="rounded-full border border-gold/60 px-3 py-2 text-xs font-semibold text-gold hover:bg-gold/10">Back to this week</button>}
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-card p-1">
          <button onClick={() => setOffset(o => Math.max(o - 1, p.earliestOffset ?? 0))} disabled={offset <= (p.earliestOffset ?? 0)} aria-label="Previous week" className="grid h-8 w-8 place-items-center rounded-full text-gold hover:bg-white/5 disabled:opacity-30"><ChevronLeft size={18} /></button>
          <span className="min-w-[8.5rem] text-center text-xs text-white/80">{offset === 0 ? 'This week' : p.range ?? ''}</span>
          <button onClick={() => setOffset(o => Math.min(o + 1, 0))} disabled={offset === 0} aria-label="Next week" className="grid h-8 w-8 place-items-center rounded-full text-gold hover:bg-white/5 disabled:opacity-30"><ChevronRight size={18} /></button>
        </div>
        </div>
      </header>

      {status === 'loading' ? (
        <p role="status" aria-live="polite" className="mt-10 flex items-center gap-2 text-sm text-mute">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading your progress...
        </p>
      ) : status === 'error' ? (
        <div role="alert" className="mt-10 text-sm">
          <p className="text-mute">We could not load your progress.</p>
          {typeof reload === 'function' && (
            <button type="button" onClick={reload} className="mt-3 rounded-full border border-gold/60 px-4 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10">Try again</button>
          )}
        </div>
      ) : (
        <>
          {p.warnings?.length > 0 && (
            <div role="status" className="mt-5 rounded-2xl border border-amber-400/40 bg-amber-400/5 p-4 text-sm text-ink/90 sm:flex sm:items-center sm:justify-between">
              <p>Some data could not be loaded ({p.warnings.join(', ')}). The rest is shown below.</p>
              {typeof reload === 'function' && <button type="button" onClick={reload} className="mt-3 rounded-full border border-gold/60 px-4 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 sm:mt-0">Try again</button>}
            </div>
          )}
          {!p.hasData && (
            <div className="mt-5 rounded-2xl border border-gold/40 bg-gold/5 p-4 text-sm text-white/80 sm:flex sm:items-center sm:justify-between">
              <p>Nothing logged yet. Complete a workout or log a meal and your numbers appear here.</p>
              <div className="mt-3 flex gap-2 sm:mt-0">
                <Link to={`${root}/workouts`} className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-black">Workouts</Link>
                <Link to={`${root}/nutrition`} className="rounded-full border border-gold/60 px-4 py-2 text-xs font-semibold text-gold">Meal plan</Link>
              </div>
            </div>
          )}

          <SectionTabs active={section} onChange={setSection} />

          {/* key remounts the panel so its animations replay on each tab */}
          <div key={section} id="progress-panel" role="tabpanel" aria-labelledby={`tab-${section}`} className="mt-2 space-y-4">
            {section === 'overview' && (<>
              <NextStep progress={p} root={root} />
              <WeekCard progress={p} onOpen={() => setDetail('workouts')} />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile delay={60} icon={CalendarCheck} label="Day streak" value={<><CountUp value={p.streak} /> day{p.streak === 1 ? '' : 's'}</>} note="Workout or meal logged" />
                <StatTile delay={120} icon={Dumbbell} label="Active time" value={<><CountUp value={p.totals.minutes} /> min</>} note={offset === 0 ? 'This week' : 'That week'} onClick={() => setSection('workouts')} />
                <StatTile delay={180} icon={Flame} label="Avg. calories" value={p.totals.foodDays ? <><CountUp value={p.totals.avgCalories} /> kcal</> : '--'} note={`Goal ${fmt(p.targets.calories)} kcal`} onClick={() => setSection('nutrition')} />
                <StatTile delay={240} icon={WeightIcon} label="Weight change" value={`${p.weight.change > 0 ? '+' : ''}${p.weight.change ?? 0} kg`} note="Since you started" onClick={() => setSection('body')} />
              </div>
              <Insights progress={p} />
            </>)}

            {section === 'workouts' && <WorkoutStrip progress={p} root={root} onDetails={() => setDetail('workouts')} />}

            {section === 'nutrition' && (
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                <NutritionCard progress={p} root={root} onDetails={() => setDetail('food')} />
                <CaloriesChart progress={p} />
              </div>
            )}

            {section === 'body' && (
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                <WeightCard progress={p} onUpdate={updateWeight} />
                <Badges progress={p} />
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-[11px] text-white/40">Estimates based on what you log. Not medical advice.</p>
        </>
      )}

      {detail && status === 'ready' && <WeekDetail progress={p} tab={detail} onTab={setDetail} onClose={() => setDetail(null)} root={root} />}
    </>
  )
}

export default function Progress() {
  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white">
      <Sidebar />
      <main className="min-h-screen bg-[#161616] px-5 pb-28 pt-8 sm:px-8 lg:ml-20 lg:rounded-tl-[2.5rem] lg:pb-12">
        <ErrorBoundary>
          <div className="mx-auto max-w-5xl">
            <ProgressBody />
          </div>
        </ErrorBoundary>
      </main>
    </div>
  )
}
