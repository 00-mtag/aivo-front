import { useEffect, useState } from 'react'

// Keyframes live here so no Tailwind config changes are needed.
export function MotionStyles() {
  return (
    <style>{`
      @keyframes pg-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
      @keyframes pg-shine { 0% { transform: translateX(-100%) } 60%, 100% { transform: translateX(250%) } }
      .pg-rise { animation: pg-rise .45s cubic-bezier(.22,1,.36,1) both }
      .pg-shine { animation: pg-shine 2.8s ease-in-out 1s infinite }
      @media (prefers-reduced-motion: reduce) {
        .pg-rise { animation: none }
        .pg-shine { display: none }
      }
    `}</style>
  )
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// False on first paint, then true, so CSS transitions have a starting point to grow from.
export function useGrow() {
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setGrown(true), 60)
    return () => clearTimeout(id)
  }, [])
  return grown
}

export function CountUp({ value, decimals = 0, duration = 900 }) {
  const target = Number(value) || 0
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0))
  useEffect(() => {
    if (reducedMotion()) { setShown(target); return }
    let frame, start
    const tick = t => {
      start ??= t
      const k = Math.min(1, (t - start) / duration)
      setShown(target * (1 - Math.pow(1 - k, 3)))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])
  return shown.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

export function Card({ className = '', delay = 0, children, ...rest }) {
  return (
    <section className={`pg-rise rounded-2xl border border-white/10 bg-card p-4 sm:p-5 ${className}`} style={{ animationDelay: `${delay}ms` }} {...rest}>
      {children}
    </section>
  )
}

export function CardTitle({ icon: Icon, children, action, hint }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold"><Icon size={18} /></span>}
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white sm:text-base">{children}</h2>
          {hint && <p className="text-xs text-white/50">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function LinkButton({ children, ...rest }) {
  return (
    <button type="button" className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-gold transition hover:border-gold/60 hover:bg-gold/10" {...rest}>
      {children}
    </button>
  )
}

export function ProgressBar({ value, goal, color = 'bg-gold', delay = 0, size = 'h-2.5', label }) {
  const grown = useGrow()
  const p = goal > 0 ? Math.max(0, Math.min(100, Math.round((value / goal) * 100))) : 0
  return (
    <div className={`${size} w-full overflow-hidden rounded-full bg-white/10`} role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <div className={`relative h-full overflow-hidden rounded-full transition-all duration-1000 ease-out motion-reduce:transition-none ${color}`}
        style={{ width: grown ? `${p}%` : '0%', transitionDelay: `${delay}ms` }}>
        <span aria-hidden="true" className="pg-shine absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      </div>
    </div>
  )
}

export function Ring({ value, goal, size = 64, stroke = 7, children }) {
  const grown = useGrow()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = grown && goal > 0 ? Math.max(0, Math.min(1, value / goal)) : 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f5b82e" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} opacity={p > 0 ? 1 : 0} className="transition-all duration-1000 ease-out motion-reduce:transition-none" />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function StatTile({ icon: Icon, label, value, note, delay = 0, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} style={{ animationDelay: `${delay}ms` }}
      className={`pg-rise rounded-2xl border border-white/10 bg-card p-3 text-left sm:p-4 ${onClick ? 'transition hover:border-gold/60' : ''}`}>
      <div className="flex items-center gap-2">
        <Icon size={16} className="text-gold" />
        <p className="text-xs text-white/60">{label}</p>
      </div>
      <p className="mt-2 text-xl font-bold text-white sm:text-2xl">{value}</p>
      <p className="text-xs text-white/40">{note}</p>
    </Tag>
  )
}

export const fmt = n => Math.round(n || 0).toLocaleString()
export const fmt1 = n => (Math.round((n || 0) * 10) / 10).toLocaleString()
