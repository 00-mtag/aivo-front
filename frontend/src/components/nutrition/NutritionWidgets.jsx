import { useEffect, useId, useRef, useState } from 'react'
import { Minus, Plus, Sparkles, X } from 'lucide-react'

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const MACRO_COLORS = { calories: '#d4af37', protein: '#38bdf8', carbohydrates: '#fb923c', fat: '#f472b6' }
export const PORTIONS = [0.5, 1, 1.5, 2, 3, 4]
export const chipCls = (on) => `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${on ? 'border-gold bg-gold/15 text-gold' : 'border-white/15 hover:border-white/40'}`

/* Keyframes used across the nutrition screens. Render <NutritionStyles /> once on the page. */
export function NutritionStyles() {
  return (
    <style>{`
@keyframes nu-shimmer{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}
@keyframes nu-pop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
@keyframes nu-flash{0%{background-color:rgba(212,175,55,.3)}100%{background-color:rgba(212,175,55,0)}}
@keyframes nu-check{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.25)}100%{transform:scale(1);opacity:1}}
@keyframes nu-rise{0%{opacity:0;transform:translateY(14px)}100%{opacity:1;transform:none}}
@keyframes nu-fade{0%{opacity:0}100%{opacity:1}}
@keyframes nu-slide-l{0%{opacity:0;transform:translateX(26px)}100%{opacity:1;transform:none}}
@keyframes nu-slide-r{0%{opacity:0;transform:translateX(-26px)}100%{opacity:1;transform:none}}
@keyframes nu-skel{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes nu-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes nu-twinkle{0%,100%{transform:scale(1) rotate(0);opacity:1}50%{transform:scale(1.2) rotate(14deg);opacity:.75}}
@keyframes nu-breathe{0%,100%{opacity:1}50%{opacity:.55}}
@keyframes nu-glow{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}50%{box-shadow:0 0 30px 4px rgba(52,211,153,.28)}}
@keyframes nu-burst{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(0);opacity:0}}
@keyframes nu-toast{0%{opacity:0;transform:translate(-50%,16px) scale(.96)}100%{opacity:1;transform:translate(-50%,0) scale(1)}}
@keyframes nu-sweep{0%{transform:translateX(-140%) skewX(-20deg)}60%,100%{transform:translateX(380%) skewX(-20deg)}}
.nu-shimmer{animation:nu-shimmer 2.6s ease-in-out infinite}
.nu-pop{animation:nu-pop .45s ease-out}
.nu-flash{animation:nu-flash 1.6s ease-out}
.nu-check{animation:nu-check .35s ease-out}
.nu-rise{animation:nu-rise .5s cubic-bezier(.22,1,.36,1) both}
.nu-fade{animation:nu-fade .35s ease-out both}
.nu-slide-l{animation:nu-slide-l .4s cubic-bezier(.22,1,.36,1) both}
.nu-slide-r{animation:nu-slide-r .4s cubic-bezier(.22,1,.36,1) both}
.nu-skel{background:linear-gradient(90deg,rgba(255,255,255,.05) 25%,rgba(255,255,255,.13) 50%,rgba(255,255,255,.05) 75%);background-size:200% 100%;animation:nu-skel 1.5s ease-in-out infinite}
.nu-float{animation:nu-float 3s ease-in-out infinite}
.nu-twinkle{animation:nu-twinkle 2.2s ease-in-out infinite}
.nu-breathe{animation:nu-breathe 2s ease-in-out infinite}
.nu-glow{animation:nu-glow 2.4s ease-in-out infinite}
.nu-burst{animation:nu-burst .8s cubic-bezier(.22,1,.36,1) forwards}
.nu-toast{animation:nu-toast .3s cubic-bezier(.22,1,.36,1) both}
.nu-sweep{animation:nu-sweep 4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.nu-shimmer,.nu-pop,.nu-flash,.nu-check,.nu-rise,.nu-fade,.nu-slide-l,.nu-slide-r,.nu-skel,.nu-float,.nu-twinkle,.nu-breathe,.nu-glow,.nu-toast,.nu-sweep{animation:none}.nu-burst{display:none}}
`}</style>
  )
}

/* Stagger helper: style={rise(index)} on an element with the nu-rise class. */
export const rise = (i = 0, step = 70) => ({ animationDelay: `${i * step}ms` })

export function Skeleton({ className = '', style }) {
  return <div aria-hidden="true" className={`nu-skel rounded-lg ${className}`} style={style} />
}

/* Placeholder shaped like the real page (week strip, summary ring + macros, four meal cards). */
export function NutritionSkeleton() {
  const card = 'rounded-2xl border border-white/10 bg-card'
  return (
    <div role="status" aria-label="Loading your meal plan" className="mt-6 max-w-3xl space-y-5">
      <span className="sr-only">Loading your meal plan...</span>
      <div className={`${card} nu-rise p-4`}>
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-8 w-40 !rounded-full" />
          <Skeleton className="h-6 w-24 !rounded-full" />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-[4.25rem] !rounded-xl" />)}
        </div>
      </div>
      <div className={`${card} nu-rise p-5`} style={rise(1)}>
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-8 w-28 !rounded-full" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-5">
          <Skeleton className="mx-auto h-44 w-44 !rounded-full sm:mx-0" />
          <div className="grid min-w-[14rem] flex-1 gap-5">
            {[0, 1, 2].map((i) => (
              <div key={i}><Skeleton className="mb-2 h-3 w-1/3" /><Skeleton className="h-2 w-full !rounded-full" /></div>
            ))}
          </div>
        </div>
        <Skeleton className="mt-5 h-9 w-full !rounded-xl" />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`${card} nu-rise p-4`} style={rise(i + 2)}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 !rounded-xl" />
              <div><Skeleton className="mb-2 h-4 w-24" /><Skeleton className="h-3 w-40" /></div>
            </div>
            <Skeleton className="h-8 w-24 !rounded-full" />
          </div>
          <Skeleton className="mt-4 h-1.5 w-full !rounded-full" />
          <Skeleton className="mt-4 h-12 w-full" />
        </div>
      ))}
    </div>
  )
}

/* A little confetti pop. Put inside a `relative` element and render only while celebrating. */
export function Burst({ show }) {
  if (!show) return null
  const colors = Object.values(MACRO_COLORS)
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        const d = 28 + (i % 2) * 12
        return <span key={i} className="nu-burst absolute h-1.5 w-1.5 rounded-full" style={{ background: colors[i % colors.length], '--x': `${Math.cos(a) * d}px`, '--y': `${Math.sin(a) * d}px` }} />
      })}
    </span>
  )
}

/* Small bottom toast with an optional action (e.g. Undo). toast = { id, message, actionLabel?, onAction? } */
export function Toast({ toast, onClose }) {
  const id = toast?.id
  useEffect(() => {
    if (!id) return
    const t = setTimeout(onClose, 5000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  if (!toast) return null
  return (
    <div key={toast.id} role="status" aria-live="polite"
      className="nu-toast fixed bottom-24 left-1/2 z-[60] flex max-w-[92vw] items-center gap-3 rounded-full border border-white/15 bg-[#222]/95 py-2 pl-4 pr-2 text-xs shadow-2xl backdrop-blur lg:bottom-8">
      <span className="font-medium">{toast.message}</span>
      {toast.actionLabel && (
        <button type="button" onClick={() => { toast.onAction?.(); onClose() }} className="rounded-full bg-gold px-3 py-1.5 font-bold text-black transition hover:brightness-110 active:scale-95">{toast.actionLabel}</button>
      )}
      <button type="button" aria-label="Dismiss" onClick={onClose} className="grid h-7 w-7 place-items-center rounded-full text-mute transition hover:bg-white/10 hover:text-ink"><X size={14} /></button>
    </div>
  )
}

const PLANNING_STEPS = [
  'Checking your goals and allergies...',
  'Picking foods from the database...',
  'Balancing protein, carbs and fat...',
  'Filling in each day through Sunday...',
  'Almost there, polishing your plan...',
]

/* Shown while the AI week plan is being generated, so the wait feels alive. */
export function PlanningLoader() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(PLANNING_STEPS.length - 1, n + 1)), 2800)
    return () => clearInterval(t)
  }, [])
  return (
    <div role="status" aria-live="polite" className="nu-fade rounded-xl border border-gold/30 bg-gold/5 p-3">
      <div className="flex items-center gap-2.5">
        <Sparkles size={16} className="nu-twinkle shrink-0 text-gold" />
        <p key={i} className="nu-fade text-xs font-medium text-gold">{PLANNING_STEPS[i]}</p>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10"><span className="nu-shimmer block h-full w-1/3 rounded-full bg-gold" /></div>
    </div>
  )
}

/* true shortly after mount, so width/offset transitions have a "from zero" frame to start from */
export function useMounted(delay = 60) {
  const [on, setOn] = useState(prefersReduced())
  useEffect(() => {
    const t = setTimeout(() => setOn(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  return on
}

/* Counts to `target`; when the target changes it counts from wherever it currently is. */
export function useAnimatedNumber(target, duration = 1000) {
  const reduced = prefersReduced()
  const [value, setValue] = useState(reduced ? target : 0)
  const from = useRef(reduced ? target : 0)
  useEffect(() => {
    if (reduced) { setValue(target); from.current = target; return }
    const start = from.current
    let raf, t0
    const tick = (t) => {
      t0 ??= t
      const x = Math.min(1, (t - t0) / duration)
      const v = start + (target - start) * (1 - Math.pow(1 - x, 3))
      from.current = v
      setValue(v)
      if (x < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, reduced])
  return value
}

export const AnimatedNumber = ({ value, className = '' }) => {
  const v = useAnimatedNumber(value)
  return <span className={`tabular-nums ${className}`}>{Math.round(v).toLocaleString()}</span>
}

/* Gives its children a quick "pop" whenever `trigger` changes (not on first render). */
export function Pop({ trigger, className = '', children }) {
  const first = useRef(true)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setOn(true)
    const t = setTimeout(() => setOn(false), 450)
    return () => clearTimeout(t)
  }, [trigger])
  return <span className={`inline-block ${on ? 'nu-pop' : ''} ${className}`}>{children}</span>
}

/* Progress bar that fills from zero when it appears, glides when the value changes, and shimmers while filled. */
export function AnimatedBar({ pct, color, height = 'h-2.5', delay = 0, shimmer = true }) {
  const on = useMounted(60 + delay)
  const width = on ? Math.min(100, Math.max(0, pct || 0)) : 0
  return (
    <div className={`${height} overflow-hidden rounded-full bg-white/10`}>
      <div
        className={`relative ${height} overflow-hidden rounded-full transition-[width,background-color] duration-1000 ease-out motion-reduce:transition-none`}
        style={{ width: `${width}%`, background: color }}
      >
        {shimmer && width > 6 && (
          <span className="nu-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        )}
      </div>
    </div>
  )
}

/* A labelled macro row: name, animated "x / goal g", bar, and grams to go. */
export function MacroBar({ label, value, goal, color, delay = 0 }) {
  const g = Number(goal) || 0
  const pct = g > 0 ? (value / g) * 100 : 0
  const left = Math.round(g - value)
  const over = g > 0 && value > g
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}
        </span>
        <span className="tabular-nums text-mute">
          <AnimatedNumber value={value} className="font-semibold text-ink" /> / {Math.round(g).toLocaleString()} g
        </span>
      </div>
      <AnimatedBar pct={pct} color={over ? '#ef4444' : color} height="h-2" delay={delay} />
      <p className={`mt-1 text-[11px] ${over ? 'text-danger' : 'text-mute'}`}>{over ? `${Math.abs(left)} g over` : `${left} g to go`}</p>
    </div>
  )
}

/* Circular calorie ring: the arc sweeps round and the number counts up in the middle. */
export function CalorieRing({ value, goal, size = 176 }) {
  const id = useId().replace(/:/g, '')
  const on = useMounted(80)
  const stroke = 14
  const r = (size - stroke) / 2
  const C = 2 * Math.PI * r
  const ratio = goal > 0 ? Math.min(1, value / goal) : 0
  const over = goal > 0 && value > goal
  const shown = useAnimatedNumber(value)
  const left = Math.round(goal - value)
  const onTarget = value > 0 && Math.abs(left) <= 50
  return (
    <div className={`relative shrink-0 rounded-full ${onTarget ? 'nu-glow' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={over ? '#fca5a5' : '#f5d76e'} />
            <stop offset="100%" stopColor={over ? '#dc2626' : '#d4af37'} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={on ? C * (1 - ratio) : C} opacity={value > 0 ? 1 : 0}
          style={{ transition: 'stroke-dashoffset 1300ms cubic-bezier(.22,1,.36,1)', filter: `drop-shadow(0 0 ${onTarget ? 10 : 6}px rgba(212,175,55,.5))` }} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="text-4xl font-extrabold leading-none tabular-nums">{Math.round(shown).toLocaleString()}</p>
        <p className="mt-1 text-[11px] text-mute">of {Math.round(goal).toLocaleString()} kcal</p>
        <p className={`mt-1 text-[11px] font-semibold ${over ? 'text-danger' : onTarget ? 'text-emerald-300' : 'text-gold'}`}>
          {onTarget ? 'On target' : over ? `${Math.abs(left).toLocaleString()} over` : `${left.toLocaleString()} left`}
        </p>
      </div>
    </div>
  )
}

const stepBtn = 'grid h-7 w-7 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30'

/* Slider with -/+ buttons: pick a value by dragging or tapping, no typing needed. */
export function ValueSlider({ label, unit, value, min, max, step, color, onChange }) {
  const top = Math.max(max, value)
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`Lower ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className={stepBtn}><Minus size={12} /></button>
          <span className="w-20 text-center text-sm font-bold tabular-nums">{value.toLocaleString()} {unit}</span>
          <button type="button" aria-label={`Raise ${label}`} disabled={value >= top} onClick={() => onChange(Math.min(top, value + step))} className={stepBtn}><Plus size={12} /></button>
        </div>
      </div>
      <input type="range" aria-label={label} min={min} max={top} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-1.5 w-full cursor-pointer" style={{ accentColor: color }} />
    </div>
  )
}

/* Per-serving calories + macros as four sliders. `values` = { calories, protein, carbohydrates, fat }. */
export function MacroSliders({ values, onChange, presets = [] }) {
  const set = (k) => (v) => onChange({ ...values, [k]: v })
  return (
    <div className="space-y-2.5">
      <ValueSlider label="Calories" unit="kcal" value={values.calories} min={0} max={1500} step={10} color={MACRO_COLORS.calories} onChange={set('calories')} />
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-mute">Quick pick</span>
          {presets.map((p) => <button key={p} type="button" onClick={() => set('calories')(p)} className={chipCls(values.calories === p)}>{p}</button>)}
        </div>
      )}
      <ValueSlider label="Protein" unit="g" value={values.protein} min={0} max={100} step={1} color={MACRO_COLORS.protein} onChange={set('protein')} />
      <ValueSlider label="Carbs" unit="g" value={values.carbohydrates} min={0} max={150} step={1} color={MACRO_COLORS.carbohydrates} onChange={set('carbohydrates')} />
      <ValueSlider label="Fat" unit="g" value={values.fat} min={0} max={80} step={1} color={MACRO_COLORS.fat} onChange={set('fat')} />
    </div>
  )
}
