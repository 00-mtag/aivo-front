import { useState } from 'react'
import Modal, { ghostBtn, goldBtn } from '../workouts/Modal'
import { MACRO_COLORS, ValueSlider } from './NutritionWidgets'

// Tap a style and the grams are worked out from the calorie target (protein/carbs 4 kcal per g, fat 9 kcal per g).
const SPLITS = [
  { name: 'Balanced', p: 0.3, c: 0.4, f: 0.3 },
  { name: 'High protein', p: 0.4, c: 0.3, f: 0.3 },
  { name: 'Low carb', p: 0.35, c: 0.25, f: 0.4 },
  { name: 'Endurance', p: 0.2, c: 0.55, f: 0.25 },
]

export default function GoalModal({ goal, onSave, onReset, onClose }) {
  const num = (v, fb) => Math.max(0, Math.round(Number(v) || fb))
  const [cal, setCal] = useState(Math.max(800, num(goal.daily_calories, 2000)))
  const [protein, setProtein] = useState(num(goal.daily_protein, 100))
  const [carbs, setCarbs] = useState(num(goal.daily_carbohydrates, 250))
  const [fat, setFat] = useState(num(goal.daily_fat, 65))
  const [style, setStyle] = useState('')

  const applySplit = (s, c = cal) => {
    setStyle(s.name)
    setProtein(Math.round((c * s.p) / 4))
    setCarbs(Math.round((c * s.c) / 4))
    setFat(Math.round((c * s.f) / 9))
  }
  // Changing calories keeps a chosen style in proportion; touching a macro by hand clears the style.
  const changeCal = (v) => { setCal(v); const s = SPLITS.find((x) => x.name === style); if (s) applySplit(s, v) }
  const manual = (set) => (v) => { setStyle(''); set(v) }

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
            {SPLITS.map((s) => {
              const on = style === s.name
              return (
                <button key={s.name} type="button" onClick={() => applySplit(s)} aria-pressed={on}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${on ? 'border-gold bg-gold/15 text-gold' : 'border-white/15 hover:border-gold/60 hover:bg-gold/10'}`}>
                  {s.name} <span className="text-mute">{Math.round(s.p * 100)}/{Math.round(s.c * 100)}/{Math.round(s.f * 100)}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-mute">Shown as protein / carbs / fat. Fine-tune any number below.</p>
        </div>

        <ValueSlider label="Calories" unit="kcal" value={cal} min={800} max={5000} step={50} color={MACRO_COLORS.calories} onChange={changeCal} />
        <ValueSlider label="Protein" unit="g" value={protein} min={20} max={300} step={5} color={MACRO_COLORS.protein} onChange={manual(setProtein)} />
        <ValueSlider label="Carbs" unit="g" value={carbs} min={20} max={600} step={5} color={MACRO_COLORS.carbohydrates} onChange={manual(setCarbs)} />
        <ValueSlider label="Fat" unit="g" value={fat} min={10} max={200} step={5} color={MACRO_COLORS.fat} onChange={manual(setFat)} />

        <div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            {[[kcalP, MACRO_COLORS.protein], [kcalC, MACRO_COLORS.carbohydrates], [kcalF, MACRO_COLORS.fat]].map(([k, c]) => (
              <span key={c} className="h-full transition-[width] duration-500 ease-out" style={{ width: `${(k / kcalAll) * 100}%`, background: c }} />
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-mute">
            Calories from macros: protein {share(kcalP)}% · carbs {share(kcalC)}% · fat {share(kcalF)}%
            {Math.abs(kcalAll - cal) > cal * 0.1 && <span className="nu-fade text-amber-300"> — about {Math.round(kcalAll).toLocaleString()} kcal, not {cal.toLocaleString()}</span>}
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
