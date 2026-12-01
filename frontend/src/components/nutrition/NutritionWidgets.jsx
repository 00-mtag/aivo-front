import { useEffect, useId, useRef, useState } from 'react'

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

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

/* Progress bar that fills from zero when it appears and glides whenever the value changes. */
export function AnimatedBar({ pct, color, height = 'h-2.5', delay = 0 }) {
  const on = useMounted(60 + delay)
  const width = on ? Math.min(100, Math.max(0, pct || 0)) : 0
  return (
    <div className={`${height} overflow-hidden rounded-full bg-white/10`}>
      <div
        className={`${height} rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none`}
        style={{ width: `${width}%`, background: color, boxShadow: width > 0 ? `0 0 12px ${color}66` : 'none' }}
      />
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
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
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
          style={{ transition: 'stroke-dashoffset 1300ms cubic-bezier(.22,1,.36,1)', filter: 'drop-shadow(0 0 6px rgba(212,175,55,.45))' }} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="text-4xl font-extrabold leading-none tabular-nums">{Math.round(shown).toLocaleString()}</p>
        <p className="mt-1 text-[11px] text-mute">of {Math.round(goal).toLocaleString()} kcal</p>
        <p className={`mt-1 text-[11px] font-semibold ${over ? 'text-danger' : 'text-gold'}`}>
          {over ? `${Math.abs(left).toLocaleString()} over` : `${left.toLocaleString()} left`}
        </p>
      </div>
    </div>
  )
}
