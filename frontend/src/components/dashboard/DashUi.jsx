import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Dumbbell, TrendingUp, UtensilsCrossed } from 'lucide-react'

// Keyframes live here so no Tailwind config changes are needed.
export function DashStyles() {
  return (
    <style>{`
      @keyframes dash-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
      @keyframes dash-pop { from { opacity: 0; transform: translateY(-6px) scale(.96) } to { opacity: 1; transform: none } }
      @keyframes dash-ring { 0%, 100% { transform: rotate(0) } 10%, 30% { transform: rotate(14deg) } 20%, 40% { transform: rotate(-14deg) } 50% { transform: rotate(0) } }
      @keyframes dash-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
      @keyframes dash-grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }
      .dash-rise { animation: dash-rise .5s cubic-bezier(.22,1,.36,1) both }
      .dash-pop { animation: dash-pop .2s ease-out both; transform-origin: top right }
      .dash-bell { animation: dash-ring 1.6s ease-in-out 1s 2; transform-origin: 50% 0 }
      .dash-ping { animation: dash-ping 1.8s ease-out infinite }
      .dash-grow { animation: dash-grow .7s cubic-bezier(.22,1,.36,1) both; transform-origin: left }
      @media (prefers-reduced-motion: reduce) {
        .dash-rise, .dash-pop, .dash-bell, .dash-ping, .dash-grow { animation: none }
        .dash-ping { display: none }
      }
    `}</style>
  )
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function CountUp({ value, duration = 1000 }) {
  const target = Number(value) || 0
  const [shown, setShown] = useState(() => (reduced() ? target : 0))
  useEffect(() => {
    if (reduced()) { setShown(target); return undefined }
    let frame, start
    const tick = (t) => {
      start ??= t
      const k = Math.min(1, (t - start) / duration)
      setShown(target * (1 - Math.pow(1 - k, 3)))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])
  return Math.round(shown).toLocaleString()
}

// Smoothly opens and closes its content. Closed content is also removed from tab order and screen readers.
export function Collapse({ open, children }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.inert = !open }, [open])
  return (
    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
      <div ref={ref} className="overflow-hidden">{children}</div>
    </div>
  )
}

const ACTIONS = [
  { to: 'workouts', label: 'Workouts', icon: Dumbbell },
  { to: 'nutrition', label: 'Meal plan', icon: UtensilsCrossed },
  { to: 'progress', label: 'Progress', icon: TrendingUp },
  { to: 'ai-coach', label: 'Ask AIVO', icon: Bot },
]

export function QuickActions({ root }) {
  return (
    <nav aria-label="Quick actions" className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
      {ACTIONS.map(({ to, label, icon: Icon }, i) => (
        <Link key={to} to={`${root}/${to}`} style={{ animationDelay: `${150 + i * 70}ms` }}
          className="dash-rise group flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-card px-4 py-2.5 text-xs font-semibold transition hover:border-gold/60 hover:bg-gold/10 active:scale-95">
          <Icon size={16} className="text-gold transition group-hover:scale-110" />{label}
        </Link>
      ))}
    </nav>
  )
}
