import { useEffect, useState } from 'react'
import { Activity, ChevronDown, Droplet, Dumbbell, Flame, Zap } from 'lucide-react'
import { Collapse, CountUp } from './DashUi'
import { BMI_SEGMENTS, bmiInfo } from '../../lib/recommend'

export function Card({ className = '', children }) {
  return <section className={`rounded-xl border border-white/10 bg-card p-4 transition hover:border-white/20 ${className}`}>{children}</section>
}

export const IconBox = ({ icon: Icon }) => (
  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/15 text-gold"><Icon size={16} /></span>
)

/* Eases a value from 0 to 1 whenever the card appears (login, register, or coming back to Home).
   `start` lets the page hold the animation until its loading screen is gone. Skipped for reduced-motion users. */
function useCountUp(target, start = true, duration = 1600) {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [p, setP] = useState(reduced ? 1 : 0)
  useEffect(() => {
    if (!start) return
    if (reduced) { setP(1); return }
    let raf, t0
    const tick = (t) => {
      t0 ??= t
      const x = Math.min(1, (t - t0) / duration)
      setP(1 - Math.pow(1 - x, 3))   // ease-out: fast at first, settles gently
      if (x < 1) raf = requestAnimationFrame(tick)
    }
    setP(0)
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [start, target, duration, reduced])
  return p
}

/* ---------- BMI: number and pill take the color of the user's category ---------- */
export function BmiCard({ weightKg = 70, heightM = 1.73, start = true }) {
  const { bmi: finalBmi, category, color: finalColor, message } = bmiInfo(weightKg, heightM)
  const finalIdx = BMI_SEGMENTS.findIndex((s) => s.label === category)
  const p = useCountUp(finalBmi, start)
  const done = p >= 1
  // While counting up, the number, marker and colour follow whichever segment the value is passing through.
  const bmi = done ? finalBmi : finalBmi * p
  const idx = done ? finalIdx : Math.max(0, BMI_SEGMENTS.filter((s) => bmi >= s.lo).length - 1)
  const seg = BMI_SEGMENTS[idx]
  const color = done ? finalColor : seg.color
  const frac = Math.min(1, Math.max(0, (bmi - seg.lo) / (seg.hi - seg.lo)))
  const pos = Math.min(97, Math.max(3, (idx + frac) * 25))
  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  return (
    <section className="rounded-2xl border-2 border-gold bg-[#101010] p-5 shadow-lg shadow-gold/5">
      <div className="flex items-start justify-between gap-2">
        <div><h3 className="text-lg font-bold leading-tight">Your BMI</h3><p className="text-xs text-mute">Body Mass Index</p></div>
        <p className="text-xs font-bold">{date}</p>
      </div>
      <p className="mt-3 text-center text-7xl font-extrabold leading-none tracking-tight" style={{ color }}>{bmi.toFixed(1)}</p>
      <p className="mt-4 text-center text-sm">{message}</p>

      <div className="relative mt-5">
        <div className="grid grid-cols-4 gap-1">
          {BMI_SEGMENTS.map((s) => <span key={s.label} className="dash-grow h-1.5 rounded-full" style={{ background: s.color }} />)}
        </div>
        <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-[#d9d9d9]" style={{ left: `${pos}%`, borderColor: color }} />
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1 text-center">
        {BMI_SEGMENTS.map((s) => (
          <div key={s.label} className="leading-tight"><p className="text-[10px]">{s.range}</p><p className="text-[10px] font-bold" style={{ color: s.color }}>{s.label}</p></div>
        ))}
      </div>
    </section>
  )
}

/* ---------- Summary of the user's condition, built from the onboarding answers ---------- */
function Tile({ icon: Icon, label, value, valueColor, sub }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-3">
      <Icon size={18} className="text-gold" />
      <p className="mt-2 text-[10px] text-mute">{label}</p>
      <p className="text-base font-bold leading-tight" style={valueColor ? { color: valueColor } : undefined}>{value}</p>
      <p className="mt-1 text-[10px] leading-snug text-mute">{sub}</p>
    </div>
  )
}

/* Starts open on larger screens and closed on phones, so it only takes the space you ask for there.
   Closed, it still shows today's focus and the key numbers on one line. */
export function FitnessSummary({ rec, focus }) {
  const [open, setOpen] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 768px)').matches)
  const chips = [rec.goal, rec.level, `${rec.age} yrs`, `${rec.weightKg} kg`, `${rec.heightCm} cm`]
  const glance = [
    { icon: Flame, text: `${rec.calories.toLocaleString()} kcal` },
    { icon: Dumbbell, text: `${rec.perWeek} days/wk` },
    { icon: Droplet, text: `${rec.waterL} L` },
  ]
  return (
    <Card>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="fitness-summary-more"
        className="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
        <IconBox icon={Zap} />
        <span className="flex-1">
          <span className="block text-sm font-semibold">Your Fitness Summary</span>
          <span className="block text-[10px] text-mute">{new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] font-semibold text-gold">
          {open ? 'Less' : 'More'}
          <ChevronDown size={16} className={`transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      <div className="mt-3 rounded-lg border border-gold/50 bg-gold/10 p-3">
        <p className="flex items-center gap-2 text-[10px] font-semibold tracking-wide text-gold">
          <span className="relative flex h-2 w-2"><span aria-hidden="true" className="dash-ping absolute inset-0 rounded-full bg-gold" /><span className="relative h-2 w-2 rounded-full bg-gold" /></span>
          TODAY
        </p>
        <p className="text-sm font-semibold">{focus.title}</p>
        <p className="text-[11px] text-ink/80">{focus.sub}</p>
      </div>

      <Collapse open={!open}>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs text-ink/90" aria-label="Daily targets at a glance">
          {glance.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-1.5"><Icon size={14} className="text-gold" />{text}</li>)}
        </ul>
      </Collapse>

      <div id="fitness-summary-more">
        <Collapse open={open}>
          <div className="flex flex-wrap gap-1.5 pt-3">
            {chips.map((c) => <span key={c} className="rounded-full bg-white/10 px-2.5 py-1 text-[10px]">{c}</span>)}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3">
            <Tile icon={Activity} label="Condition" value={rec.category} valueColor={rec.color} sub={rec.condition} />
            <Tile icon={Flame} label="Daily calories" value={<><CountUp value={rec.calories} /> kcal</>} sub={`Aim for about ${rec.protein} g of protein`} />
            <Tile icon={Dumbbell} label="Weekly workouts" value={`${rec.perWeek} days`} sub={`${rec.workout.minutes} min each, ${rec.level.toLowerCase()} level`} />
            <Tile icon={Droplet} label="Water" value={`${rec.waterL} L / day`} sub="Spread through the day" />
          </div>

          <p className="mt-3 text-[11px] text-ink/90"><span className="font-semibold text-gold">Your focus:</span> {rec.focus}</p>
          {rec.note && <p className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2.5 text-[11px] text-ink/90">{rec.note}</p>}
          <p className="mt-3 text-[10px] text-mute">Estimates based on your answers. Not medical advice.</p>
        </Collapse>
      </div>
    </Card>
  )
}
