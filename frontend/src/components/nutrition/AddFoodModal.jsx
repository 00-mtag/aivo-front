import { useRef, useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import Modal, { Field, fieldClass, ghostBtn, goldBtn } from '../workouts/Modal'
import { macrosFor } from '../../lib/nutrition'
import { uid } from '../../lib/workouts'
import { MACRO_COLORS, MacroSliders, PORTIONS, Pop, chipCls } from './NutritionWidgets'

export function Stepper({ value, onChange, min = 0.5, max = 20, step = 0.5 }) {
  const btn = 'grid h-8 w-8 place-items-center rounded-full border border-white/20 transition hover:bg-white/10 disabled:opacity-30'
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Less" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className={btn}><Minus size={14} /></button>
      <span className="w-9 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="More" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} className={btn}><Plus size={14} /></button>
    </div>
  )
}

const UNITS = ['serving', 'g', 'ml', 'cup', 'piece', 'slice', 'bowl', 'tbsp']
const SIZES = ['1', '50', '100', '150', '200', '250']
const FILTERS = [
  { id: 'protein', label: 'High protein', test: (f) => f.protein >= 20 },
  { id: 'light', label: 'Under 200 kcal', test: (f) => f.calories <= 200 },
  { id: 'lowcarb', label: 'Low carb', test: (f) => f.carbohydrates <= 15 },
]

const perServing = (food) => `${food.serving_size} ${food.serving_unit} · ${Math.round(food.calories)} kcal · P ${food.protein} C ${food.carbohydrates} F ${food.fat}`

const MacroDots = ({ food }) => (
  <span className="flex flex-wrap items-center gap-x-2.5 text-[11px] text-mute">
    <span className="font-semibold text-ink/80">{Math.round(food.calories)} kcal</span>
    {[['P', food.protein, MACRO_COLORS.protein], ['C', food.carbohydrates, MACRO_COLORS.carbohydrates], ['F', food.fat, MACRO_COLORS.fat]].map(([k, v, c]) => (
      <span key={k} className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />{k} {Math.round(v * 10) / 10}</span>
    ))}
  </span>
)

function CustomFood({ foods, onSave, onBack }) {
  const [name, setName] = useState('')
  const [ingredients, setIngredients] = useState('')
  const [size, setSize] = useState('1')
  const [unit, setUnit] = useState('serving')
  const [vals, setVals] = useState({ calories: 100, protein: 5, carbohydrates: 10, fat: 3 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dupe = foods.some((x) => x.name.toLowerCase() === name.trim().toLowerCase())
  const ok = name.trim() && !dupe && !busy
  const submit = async (e) => {
    e.preventDefault()
    if (!ok) return
    setBusy(true); setError('')
    try {
      await onSave({ food_id: `custom_${uid()}`, uploaded_by: 'me', name: name.trim(), ingredients: ingredients.trim(), ...vals, serving_size: size.trim() || '1', serving_unit: unit.trim() || 'serving' })
    } catch (err) {
      setError(err.message || 'Could not save this food.')
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Food name"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="e.g. Chicken adobo" className={fieldClass} /></Field>
      {dupe && <p className="text-xs text-danger">A food with this name already exists.</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      <div>
        <p className="mb-2 text-xs font-semibold text-mute">Unit</p>
        <div className="flex flex-wrap gap-2">
          {UNITS.map((u) => <button key={u} type="button" onClick={() => setUnit(u)} className={chipCls(unit === u)}>{u}</button>)}
        </div>
        <p className="mb-2 mt-3 text-xs font-semibold text-mute">Serving size</p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((z) => <button key={z} type="button" onClick={() => setSize(z)} className={chipCls(size === z)}>{z}</button>)}
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer text-[11px] font-semibold text-mute hover:text-ink">Something else? Set your own size or unit</summary>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Field label="Other size"><input value={size} onChange={(e) => setSize(e.target.value)} maxLength={10} className={fieldClass} /></Field>
            <Field label="Other unit"><input value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={15} placeholder="g, cup, piece" className={fieldClass} /></Field>
          </div>
        </details>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold text-mute">Nutrition for one serving ({size} {unit})</p>
        <MacroSliders values={vals} onChange={setVals} presets={[50, 100, 200, 300, 500]} />
      </div>
      <details>
        <summary className="cursor-pointer text-[11px] font-semibold text-mute hover:text-ink">Add ingredients (optional, helps allergy checks)</summary>
        <textarea value={ingredients} onChange={(e) => setIngredients(e.target.value)} maxLength={5000} rows={2} placeholder="e.g. Rice, salt, chicken meat" className={`${fieldClass} mt-2`} />
      </details>
      <div className="flex justify-end gap-3 pt-1">
        <button type="button" onClick={onBack} className={ghostBtn}>Back</button>
        <button type="submit" disabled={!ok} className={goldBtn}>{busy ? 'Saving...' : 'Save food'}</button>
      </div>
    </form>
  )
}

/* The modal stays open after adding so several foods can be tapped in a row. */
export default function AddFoodModal({ mealType, foods, frequent = [], onAdd, onCreate, onClose }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [picked, setPicked] = useState(null)
  const [qty, setQty] = useState(1)
  const [creating, setCreating] = useState(false)
  const [added, setAdded] = useState([])
  const [justAdded, setJustAdded] = useState('')
  const timer = useRef(null)

  const active = FILTERS.find((f) => f.id === filter)
  const list = foods.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()) && (!active || active.test(x)))

  const add = (food, n = 1) => {
    onAdd(food, n)
    setAdded((a) => [...a, food.name])
    setJustAdded(food.food_id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setJustAdded(''), 1400)
  }

  if (creating) {
    return (
      <Modal title="Create custom food" onClose={onClose}>
        <CustomFood foods={foods} onBack={() => setCreating(false)} onSave={async (food) => { const created = await onCreate(food); setPicked(created); setQty(1); setCreating(false) }} />
      </Modal>
    )
  }
  if (picked) {
    const m = macrosFor(picked, qty)
    return (
      <Modal title={`Add to ${mealType}`} onClose={onClose}>
        <p className="text-lg font-bold">{picked.name}</p>
        <p className="text-xs text-mute">Per serving: {perServing(picked)}</p>
        <p className="mb-2 mt-5 text-xs font-semibold text-mute">How many servings?</p>
        <div className="flex flex-wrap gap-2">
          {PORTIONS.map((p) => <button key={p} type="button" onClick={() => setQty(p)} className={chipCls(qty === p)}>{p}×</button>)}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-4">
          <div><p className="text-xs text-mute">Servings</p><p className="text-[11px] text-mute">{qty} × {picked.serving_size} {picked.serving_unit}</p></div>
          <Stepper value={qty} onChange={setQty} />
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[['kcal', m.calories, MACRO_COLORS.calories], ['Protein', m.protein, MACRO_COLORS.protein], ['Carbs', m.carbohydrates, MACRO_COLORS.carbohydrates], ['Fat', m.fat, MACRO_COLORS.fat]].map(([k, v, c]) => (
            <div key={k} className="rounded-lg border border-white/10 bg-black/20 py-2"><p className="text-sm font-bold tabular-nums" style={{ color: c }}><Pop trigger={v}>{Math.round(v * 10) / 10}</Pop></p><p className="text-[10px] text-mute">{k}</p></div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setPicked(null)} className={ghostBtn}>Back</button>
          <button type="button" onClick={() => { add(picked, qty); setPicked(null) }} className={goldBtn}>Add to {mealType}</button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title={`Add food to ${mealType}`} onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, or just tap a food below" className={fieldClass} />

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((f) => <button key={f.id} type="button" onClick={() => setFilter(filter === f.id ? '' : f.id)} className={chipCls(filter === f.id)}>{f.label}</button>)}
      </div>

      {frequent.length > 0 && q.trim() === '' && !filter && (
        <div className="mt-3">
          <p className="mb-2 text-xs font-semibold text-mute">Your usual picks · tap to add</p>
          <div className="flex flex-wrap gap-2">
            {frequent.map((food) => (
              <button key={food.food_id} type="button" onClick={() => add(food, 1)} className="flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold/20 active:scale-95">
                {justAdded === food.food_id ? <Check size={12} className="nu-check" /> : <Plus size={12} />}{food.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <ul className="mt-3 max-h-72 divide-y divide-white/10 overflow-y-auto rounded-xl border border-white/10">
        {list.map((food, i) => {
          const done = justAdded === food.food_id
          return (
            <li key={food.food_id} style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }} className={`nu-rise flex items-center transition hover:bg-white/5 ${done ? 'bg-gold/10' : ''}`}>
              <button type="button" onClick={() => { setPicked(food); setQty(1) }} className="min-w-0 flex-1 px-3 py-2.5 text-left">
                <span className="block truncate text-sm font-semibold">{food.name}</span>
                <span className="mt-0.5 block"><MacroDots food={food} /></span>
                <span className="block text-[10px] text-mute/80">per {food.serving_size} {food.serving_unit} · tap for portions</span>
              </button>
              <button type="button" aria-label={`Add 1 serving of ${food.name}`} title="Add 1 serving" onClick={() => add(food, 1)}
                className={`mr-3 grid h-9 w-9 shrink-0 place-items-center rounded-full transition active:scale-90 ${done ? 'bg-emerald-400 text-black' : 'bg-gold text-black hover:brightness-110'}`}>
                {done ? <Check size={16} className="nu-check" /> : <Plus size={16} />}
              </button>
            </li>
          )
        })}
        {list.length === 0 && <li className="p-4 text-center text-sm text-mute">No food matches. Try another filter, or create your own below.</li>}
      </ul>

      <button type="button" onClick={() => setCreating(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gold/50 py-3 text-sm font-semibold text-gold transition hover:bg-gold/10">
        <Plus size={16} /> Create custom food
      </button>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[11px] text-mute">Values are typical estimates and can vary by brand and cooking method.</p>
        {added.length > 0 && <button type="button" onClick={onClose} className={`${goldBtn} shrink-0`}>Done · {added.length} added</button>}
      </div>
    </Modal>
  )
}
