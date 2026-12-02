import { useState } from 'react'
import { Flame, Scale, X } from 'lucide-react'
import { Card, CardTitle, fmt, useGrow } from './ui'
import WheelPicker from '../onboarding/WheelPicker'

const WEIGHT_KG = Array.from({ length: 331 }, (_, i) => i + 20)
const WEIGHT_DECIMALS = Array.from({ length: 100 }, (_, i) => i)

export function CaloriesChart({ progress }) {
  const { days, targets, totals } = progress
  const grown = useGrow()
  const [picked, setPicked] = useState(null)
  const sel = days.find(d => d.key === picked) ?? days.find(d => d.isToday) ?? days[days.length - 1]
  const max = Math.max(1, targets.calories * 1.25, ...days.map(d => d.calories))
  const over = d => d.calories > targets.calories * 1.1
  const gap = sel ? sel.calories - targets.calories : 0
  return (
    <Card delay={80}>
      <CardTitle icon={Flame} hint="Tap a day to see its numbers">Calories this week</CardTitle>
      {sel && (
        <p aria-live="polite" className="mb-3 rounded-xl bg-white/5 px-3 py-2 text-sm">
          <span className="font-semibold">{sel.label}: {fmt(sel.calories)} kcal</span>
          <span className="text-white/50"> · {sel.calories === 0 ? 'nothing logged' : gap > 0 ? `${fmt(gap)} above target` : `${fmt(-gap)} below target`}</span>
        </p>
      )}
      <div className="relative flex h-44 items-end gap-2 sm:gap-3">
        <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-gold/70" style={{ bottom: `${(targets.calories / max) * 100}%` }} />
        {days.map((d, i) => (
          <button type="button" key={d.key} onClick={() => setPicked(d.key)} aria-pressed={sel?.key === d.key} aria-label={`${d.label}: ${fmt(d.calories)} kcal`}
            className={`flex h-full flex-1 items-end rounded-t-lg transition hover:bg-white/5 ${sel?.key === d.key ? 'bg-white/5' : ''}`}>
            <span className={`block w-full rounded-t-lg transition-all duration-700 ease-out motion-reduce:transition-none ${d.calories === 0 ? 'bg-white/10' : over(d) ? 'bg-red-500' : 'bg-gold'} ${sel?.key === d.key ? '' : 'opacity-60'}`}
              style={{ height: d.calories === 0 || !grown ? 4 : `${(d.calories / max) * 100}%`, transitionDelay: picked ? '0ms' : `${i * 80}ms` }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {days.map(d => <span key={d.key} className={`flex-1 text-center text-[11px] ${d.isToday ? 'font-semibold text-gold' : 'text-white/50'}`}>{d.label}</span>)}
      </div>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/50">
        <span><span className="text-gold">Dashed line</span>: {fmt(targets.calories)} kcal target</span>
        <span><span className="text-red-400">Red</span>: more than 10% over</span>
        <span>Average: {fmt(totals.avgCalories)} kcal</span>
      </p>
    </Card>
  )
}

export function WeightCard({ progress, onUpdate }) {
  const { series = [], start, now, change = 0 } = progress.weight
  const grown = useGrow()
  const [open, setOpen] = useState(false)
  const [weightCenti, setWeightCenti] = useState(Math.round((now ?? 70) * 100))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const wholeKg = Math.floor(weightCenti / 100)
  const decimalKg = weightCenti % 100
  const w = 320, h = 110, pad = 10
  let chart = <p className="py-8 text-center text-sm text-white/50">Log your weight at least twice to see a trend.</p>
  if (series.length > 1) {
    const vals = series.map(s => s.kg)
    const min = Math.min(...vals) - 0.5, max = Math.max(...vals) + 0.5
    const pts = vals.map((v, i) => [pad + (i * (w - pad * 2)) / (vals.length - 1), h - pad - ((v - min) / (max - min)) * (h - pad * 2)])
    chart = (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Weight trend over time">
        {/* pathLength=1 lets the line draw itself in with a dash offset */}
        <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#f5b82e" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
          pathLength="1" strokeDasharray="1" strokeDashoffset={grown ? 0 : 1} className="transition-all duration-1000 ease-out motion-reduce:transition-none" />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="#f5b82e" className="pg-rise" style={{ animationDelay: `${(i / pts.length) * 800}ms` }} />)}
      </svg>
    )
  }
  return (
    <>
      <Card>
        <CardTitle icon={Scale} hint="Since you started" action={
          <button type="button" onClick={() => { setWeightCenti(Math.round((now ?? 70) * 100)); setError(''); setOpen(true) }}
            className="rounded-full border border-gold/60 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">Update weight</button>
        }>Weight trend</CardTitle>
        {chart}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[['Start', start ?? '--'], ['Now', now ?? '--'], ['Change', `${change > 0 ? '+' : ''}${change}`]].map(([label, v]) => (
            <div key={label} className="rounded-xl bg-white/5 py-2"><p className="text-xs text-white/50">{label}</p><p className="font-bold">{v} kg</p></div>
          ))}
        </div>
      </Card>

      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
          <form role="dialog" aria-modal="true" aria-labelledby="weight-modal-title"
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#161616] p-5"
            onSubmit={async e => {
              e.preventDefault()
              const value = weightCenti / 100
              if (!Number.isFinite(value) || value < 20 || value > 350) { setError('Weight must be between 20 and 350 kg.'); return }
              setSaving(true)
              setError('')
              try {
                await onUpdate(value)
                setOpen(false)
              } catch (submitError) {
                setError(submitError?.message || 'The weight could not be saved.')
              } finally {
                setSaving(false)
              }
            }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="weight-modal-title" className="text-lg font-bold">Update weight</h2>
                <p className="mt-1 text-xs text-white/50">Saved to today's progress record.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-white/70 hover:bg-white/10"><X size={18} /></button>
            </div>
            <p className="mt-5 text-xs font-medium text-white/70">Weight (kg)</p>
            <div className="mt-3 flex items-center justify-center gap-1">
              <WheelPicker label="Kilograms" options={WEIGHT_KG} index={wholeKg - 20}
                onChange={i => setWeightCenti((i + 20) * 100 + (i + 20 === 350 ? 0 : decimalKg))} />
              <span aria-hidden="true" className="-mt-4 text-xl font-bold text-gold">.</span>
              <WheelPicker label="Hundredths" options={wholeKg === 350 ? [0] : WEIGHT_DECIMALS} index={decimalKg}
                format={value => String(value).padStart(2, '0')}
                onChange={i => setWeightCenti(wholeKg * 100 + i)} />
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
            <button type="submit" disabled={saving} className="mt-5 w-full rounded-full bg-gold py-3 text-sm font-bold text-black disabled:opacity-50">
              {saving ? 'Saving...' : 'Save weight'}
            </button>
          </form>
        </div>
      )}
    </>
  )
}
