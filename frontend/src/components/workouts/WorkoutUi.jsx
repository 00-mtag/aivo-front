import { useEffect, useMemo, useRef, useState } from 'react'

// Keyframes live here so no Tailwind config changes are needed.
export function WorkoutStyles() {
  return (
    <style>{`
      @keyframes wk-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
      @keyframes wk-fade { from { opacity: 0 } to { opacity: 1 } }
      @keyframes wk-sheet { from { opacity: 0; transform: translateY(32px) scale(.98) } to { opacity: 1; transform: none } }
      @keyframes wk-drop { from { opacity: 0; transform: translateY(-8px) } to { opacity: 1; transform: none } }
      @keyframes wk-slide { from { opacity: 0; transform: translateX(28px) } to { opacity: 1; transform: none } }
      @keyframes wk-pop { 0% { transform: scale(.4); opacity: 0 } 60% { transform: scale(1.25); opacity: 1 } 100% { transform: scale(1) } }
      @keyframes wk-bump { 0% { transform: scale(1) } 40% { transform: scale(1.18) } 100% { transform: scale(1) } }
      @keyframes wk-float { 50% { transform: translateY(-8px) } }
      @keyframes wk-ring { 0% { box-shadow: 0 0 0 0 rgba(245,184,46,.55) } 100% { box-shadow: 0 0 0 14px rgba(245,184,46,0) } }
      @keyframes wk-shimmer { 100% { transform: translateX(100%) } }
      @keyframes wk-fall { 0% { transform: translateY(-10vh) rotate(0); opacity: 1 } 100% { transform: translateY(105vh) rotate(720deg); opacity: .9 } }
      .wk-rise { animation: wk-rise .5s cubic-bezier(.22,1,.36,1) both }
      .wk-fade { animation: wk-fade .2s ease both }
      .wk-sheet { animation: wk-sheet .32s cubic-bezier(.22,1,.36,1) both }
      .wk-drop { animation: wk-drop .3s ease-out both }
      .wk-slide { animation: wk-slide .35s cubic-bezier(.22,1,.36,1) both }
      .wk-pop { animation: wk-pop .4s cubic-bezier(.34,1.56,.64,1) both }
      .wk-bump { animation: wk-bump .3s ease-out }
      .wk-float { animation: wk-float 3.2s ease-in-out infinite }
      .wk-ring { animation: wk-ring 1.8s ease-out infinite }
      .wk-skel { position: relative; overflow: hidden; background: rgba(255,255,255,.07) }
      .wk-skel::after { content: ''; position: absolute; inset: 0; transform: translateX(-100%); background: linear-gradient(90deg, transparent, rgba(255,255,255,.09), transparent); animation: wk-shimmer 1.4s infinite }
      .wk-fall { animation: wk-fall linear both }
      @media (prefers-reduced-motion: reduce) {
        .wk-rise, .wk-fade, .wk-sheet, .wk-drop, .wk-slide, .wk-pop, .wk-bump, .wk-float, .wk-ring, .wk-fall { animation: none }
        .wk-skel::after { display: none }
      }
    `}</style>
  )
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// False on first paint, then true, so CSS transitions have a starting point to grow from.
export function useGrow() {
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setGrown(true), 60)
    return () => clearTimeout(id)
  }, [])
  return grown
}

// True for a moment each time `key` changes (not on first render). Shows a skeleton while a panel switches.
// Pass ms = 0 to turn the effect off.
export function useBriefLoading(key, ms = 350) {
  const [loading, setLoading] = useState(false)
  const prev = useRef(key)
  useEffect(() => {
    if (prev.current === key) return undefined
    prev.current = key
    if (!ms) return undefined
    setLoading(true)
    const id = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(id)
  }, [key, ms])
  return loading
}

export function CountUp({ value, duration = 900 }) {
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

export function Confetti({ count = 36 }) {
  const [show, setShow] = useState(!reduced())
  useEffect(() => {
    const id = setTimeout(() => setShow(false), 4500)
    return () => clearTimeout(id)
  }, [])
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: (i * 37) % 100, delay: (i * 53) % 900, dur: 2200 + ((i * 131) % 1600), size: 6 + ((i * 7) % 7),
    color: ['#f5b82e', '#34d399', '#38bdf8', '#f472b6', '#ffffff'][i % 5],
  })), [count])
  if (!show) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[62] overflow-hidden">
      {pieces.map((p, i) => (
        <span key={i} className="wk-fall absolute top-0 block rounded-sm"
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.6, background: p.color, animationDelay: `${p.delay}ms`, animationDuration: `${p.dur}ms` }} />
      ))}
    </div>
  )
}

/* ---------- skeletons ---------- */
export const Sk = ({ className = '' }) => <span aria-hidden="true" className={`wk-skel block ${/rounded/.test(className) ? '' : 'rounded-md'} ${className}`} />

export function DayDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading day" className="space-y-2">
      {[0, 1].map((n) => (
        <div key={n} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
          <div className="flex-1 space-y-2"><Sk className="h-4 w-40 max-w-full" /><Sk className="h-3 w-56 max-w-full" /></div>
          <Sk className="h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function WeekStripSkeleton() {
  return (
    <section role="status" aria-label="Loading your week" className="rounded-2xl border border-white/10 bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between"><Sk className="h-5 w-24" /><Sk className="h-3 w-28" /></div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {[0, 1, 2, 3, 4, 5, 6].map((n) => <Sk key={n} className="h-[4.25rem] rounded-xl" />)}
      </div>
      <div className="mt-4"><Sk className="mb-2 h-3 w-24" /><DayDetailSkeleton /></div>
    </section>
  )
}

export function PlanCardSkeleton() {
  return (
    <div role="status" aria-label="Loading workout plan" className="rounded-2xl border border-white/10 bg-card">
      <div className="flex items-center gap-3 p-4">
        <Sk className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <Sk className="h-4 w-40 max-w-full" />
          <Sk className="h-3 w-56 max-w-full" />
          <div className="flex gap-1.5"><Sk className="h-4 w-14" /><Sk className="h-4 w-14" /><Sk className="h-4 w-14" /></div>
        </div>
        <Sk className="h-6 w-16 shrink-0 rounded-full" />
      </div>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-3">
        <div className="flex gap-1.5">{[0, 1, 2, 3, 4, 5, 6].map((n) => <Sk key={n} className="h-7 w-7 rounded-full" />)}</div>
        <Sk className="h-8 w-24 rounded-full" />
      </div>
    </div>
  )
}

export function ExerciseListSkeleton({ rows = 3 }) {
  return (
    <ul role="status" aria-label="Loading exercises" className="mt-3 divide-y divide-white/10 rounded-xl border border-white/10 bg-black/20">
      {Array.from({ length: rows }, (_, n) => (
        <li key={n} className="flex items-center gap-3 px-3 py-2.5">
          <Sk className="h-11 w-11 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2"><Sk className="h-4 w-36 max-w-full" /><Sk className="h-3 w-24" /></div>
        </li>
      ))}
    </ul>
  )
}
