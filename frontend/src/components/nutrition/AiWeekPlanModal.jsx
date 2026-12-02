import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import Modal, { Field, fieldClass, ghostBtn, goldBtn } from '../workouts/Modal'
import { api, errorsFrom } from '../../lib/api'
import { fromYmd, toYmd } from '../../lib/nutrition'
import { PlanningLoader } from './NutritionWidgets'

const MAX_CALORIES = 5000
const stepBtn = 'grid h-8 w-8 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30'
const chip = (on) => `rounded-xl border px-3 py-2 text-left text-xs transition active:scale-95 ${on ? 'border-gold bg-gold/15 text-gold' : 'border-white/15 hover:border-white/40'}`

export default function AiWeekPlanModal({ defaultCalories, macroTargets, startDate, goal, gender, beforeGenerate, onSave, onClose }) {
  const minCalories = gender === 'Female' ? 1200 : 1500
  const recommendedCalories = Math.min(MAX_CALORIES, Math.max(minCalories, Math.round(defaultCalories / 50) * 50))
  const [planStartDate, setPlanStartDate] = useState(startDate)
  const [calories, setCalories] = useState(recommendedCalories)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dateOptions = { weekday: 'short', month: 'short', day: 'numeric' }
  const start = planStartDate ? fromYmd(planStartDate) : null
  const planEndDate = start
    ? toYmd(new Date(start.getFullYear(), start.getMonth(), start.getDate() + ((7 - start.getDay()) % 7)))
    : ''
  const dateRange = start
    ? `${start.toLocaleDateString('en-US', dateOptions)} – ${fromYmd(planEndDate).toLocaleDateString('en-US', dateOptions)}`
    : 'select a start date'

  // One-tap start dates
  const base = fromYmd(startDate)
  const plus = (n) => toYmd(new Date(base.getFullYear(), base.getMonth(), base.getDate() + n))
  const nextMonday = plus(((8 - base.getDay()) % 7) || 7)
  const quickDates = [
    { label: 'Today', value: startDate },
    { label: 'Tomorrow', value: plus(1) },
    { label: 'Next Monday', value: nextMonday },
  ].filter((d, i, all) => all.findIndex((x) => x.value === d.value) === i)
  const isQuick = quickDates.some((d) => d.value === planStartDate)
  const setCal = (n) => { setCalories(Math.min(MAX_CALORIES, Math.max(minCalories, n))); setError('') }

  const generate = async () => {
    const dailyCalories = Number(calories)
    if (!planStartDate) {
      setError('Choose a start date for the meal plan.')
      return
    }
    if (!Number.isInteger(dailyCalories) || dailyCalories < minCalories || dailyCalories > MAX_CALORIES) {
      setError(`Choose between ${minCalories.toLocaleString()} and ${MAX_CALORIES.toLocaleString()} kcal/day.`)
      return
    }
    if (!beforeGenerate(planStartDate)) return
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/nutrition/ai-week-plan', {
        daily_calories: dailyCalories,
        daily_protein: macroTargets.daily_protein,
        daily_carbohydrates: macroTargets.daily_carbohydrates,
        daily_fat: macroTargets.daily_fat,
        start_date: planStartDate,
        goal,
      })
      await onSave(data)
    } catch (requestError) {
      setError(requestError.response
        ? errorsFrom(requestError).form
        : requestError.message || 'The meal plan could not be created.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Let AI decide" onClose={onClose}>
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-ink/90">
          AIVO will plan breakfast, lunch, dinner and snack from your start date through Sunday ({dateRange}), using foods in the app database.
          Your daily protein, carbohydrate and fat targets guide the plan and are enforced as limits.
        </p>

        <div>
          <p className="mb-2 text-xs font-semibold text-mute">Start from</p>
          <div className="grid grid-cols-3 gap-2">
            {quickDates.map((d) => (
              <button key={d.value} type="button" onClick={() => { setPlanStartDate(d.value); setError('') }} className={chip(planStartDate === d.value)}>
                <span className="block font-bold">{d.label}</span>
                <span className="block text-[10px] opacity-80">{fromYmd(d.value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </button>
            ))}
          </div>
          <details className="mt-2" open={!isQuick}>
            <summary className="cursor-pointer text-[11px] font-semibold text-mute hover:text-ink">Pick another date</summary>
            <div className="mt-2"><Field label="Start date"><input type="date" value={planStartDate} onChange={(event) => { setPlanStartDate(event.target.value); setError('') }} className={fieldClass} /></Field></div>
          </details>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-mute">Daily calories</p>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Less calories" disabled={calories <= minCalories} onClick={() => setCal(calories - 100)} className={stepBtn}><Minus size={14} /></button>
              <span className="w-24 text-center text-lg font-extrabold tabular-nums">{calories.toLocaleString()}<span className="ml-1 text-[11px] font-medium text-mute">kcal</span></span>
              <button type="button" aria-label="More calories" disabled={calories >= MAX_CALORIES} onClick={() => setCal(calories + 100)} className={stepBtn}><Plus size={14} /></button>
            </div>
          </div>
          <input type="range" aria-label="Daily calories" min={minCalories} max={MAX_CALORIES} step={50} value={calories}
            onChange={(e) => setCal(Number(e.target.value))} className="mt-3 h-1.5 w-full cursor-pointer accent-gold" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => setCal(recommendedCalories)} className={chip(calories === recommendedCalories)}>Recommended · {recommendedCalories.toLocaleString()}</button>
            {[-200, 200].map((d) => (
              <button key={d} type="button" onClick={() => setCal(recommendedCalories + d)} className={chip(calories === recommendedCalories + d)}>{d > 0 ? '+' : '−'}{Math.abs(d)} kcal</button>
            ))}
          </div>
          <p className="mt-2 text-xs font-medium text-gold">Recommended for {goal}: {recommendedCalories.toLocaleString()} kcal/day</p>
        </div>

        <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
          AI-generated meals are suggestions and may not meet your daily macro-nutrient needs. Review and adjust the plan to fit your requirements.
        </p>
        <p className="text-[11px] text-mute">
          Your saved allergies and dietary preferences are checked against the food ingredients. AIVO retries once if a conflict is found; if it still cannot avoid an allergen, the plan will not be saved.
          Ingredient details can be incomplete, so review meals before eating. Calorie estimates are not medical advice.
        </p>
        {busy && <PlanningLoader />}
        {error && <p role="alert" className="nu-fade text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>Cancel</button>
          <button type="button" onClick={generate} disabled={busy} className={goldBtn}>{busy ? 'Planning your meals...' : 'Create plan through Sunday'}</button>
        </div>
      </div>
    </Modal>
  )
}
