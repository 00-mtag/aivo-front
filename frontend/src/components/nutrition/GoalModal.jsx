import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import Modal, { ghostBtn, goldBtn } from '../workouts/Modal'

const COLORS = { protein: '#38bdf8', carbs: '#fb923c', fat: '#f472b6', cal: '#d4af37' }

// Tap a style and the grams are worked out from the calorie target (protein/carbs 4 kcal per g, fat 9 kcal per g).
const SPLITS = [
  { name: 'Balanced', p: 0.3, c: 0.4, f: 0.3 },
  { name: 'High protein', p: 0.4, c: 0.3, f: 0.3 },
  { name: 'Low carb', p: 0.35, c: 0.25, f: 0.4 },
  { name: 'Endurance', p: 0.2, c: 0.55, f: 0.25 },
]

const stepBtn = 'grid h-7 w-7 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30'

function GoalSlider({ label, unit, value, min, max, step, color, onChange }) {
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

export default function GoalModal({ goal, onSave, onReset, onClose }) {
  const num = (v, fb) => Math.max(0, Math.round(Number(v) || fb))
  const [cal, setCal] = useState(Math.max(800, num(goal.daily_calories, 2000)))
  const [protein, setProtein] = useState(num(goal.daily_protein, 100))
  const [carbs, setCarbs] = useState(num(goal.daily_carbohydrates, 250))
  const [fat, setFat] = useState(num(goal.daily_fat, 65))

  const applySplit = (s) => {
    setProtein(Math.round((cal * s.p) / 4))
    setCarbs(Math.round((cal * s.c) / 4))
    setFat(Math.round((cal * s.f) / 9))
  }
  const kcalP = protein * 4, kcalC = carbs * 4, kcalF = fat * 9
  const kcalAll = kcalP + kcalC + kcalF || 1
  const share = (k) => Math.round((k / kcalAll) * 100)

  const submit = (e) => {
    e.preventDefault()
    onSave({ ...goal, daily_calories: Math.max(800, cal), daily_protein: protein, daily_carbohydrates: carbs, daily_fat: fat })
  }

  return (
    <Modal title="Daily nutrition goals" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-semibold text-mute">Pick a macro style</p>
          <div className="flex flex-wrap gap-2">
            {SPLITS.map((s) => (
              <button key={s.name} type="button" onClick={() => applySplit(s)}
                className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:border-gold/60 hover:bg-gold/10 active:scale-95">
                {s.name} <span className="text-mute">{Math.round(s.p * 100)}/{Math.round(s.c * 100)}/{Math.round(s.f * 100)}</span>
              </button>
            ))}
          </div>
        </div>

        <GoalSlider label="Calories" unit="kcal" value={cal} min={800} max={5000} step={50} color={COLORS.cal} onChange={setCal} />
        <GoalSlider label="Protein" unit="g" value={protein} min={20} max={300} step={5} color={COLORS.protein} onChange={setProtein} />
        <GoalSlider label="Carbs" unit="g" value={carbs} min={20} max={600} step={5} color={COLORS.carbs} onChange={setCarbs} />
        <GoalSlider label="Fat" unit="g" value={fat} min={10} max={200} step={5} color={COLORS.fat} onChange={setFat} />

        <div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            {[[kcalP, COLORS.protein], [kcalC, COLORS.carbs], [kcalF, COLORS.fat]].map(([k, c]) => (
              <span key={c} className="h-full transition-[width] duration-500 ease-out" style={{ width: `${(k / kcalAll) * 100}%`, background: c }} />
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-mute">
            Calories from macros: protein {share(kcalP)}% · carbs {share(kcalC)}% · fat {share(kcalF)}%
            {Math.abs(kcalAll - cal) > cal * 0.1 && <span className="text-amber-300"> — about {Math.round(kcalAll).toLocaleString()} kcal, not {cal.toLocaleString()}</span>}
          </p>
        </div>

        <p className="text-[11px] text-mute">Your starting targets come from your onboarding answers. They are estimates, not medical advice.</p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="button" onClick={onReset} className="text-xs font-semibold text-mute transition hover:text-ink">Reset to recommended</button>
          <div className="flex gap-3"><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button><button type="submit" className={goldBtn}>Save goals</button></div>
        </div>
      </form>
    </Modal>
  )
}
