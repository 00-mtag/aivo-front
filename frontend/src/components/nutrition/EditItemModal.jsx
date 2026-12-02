import { useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import Modal, { Field, fieldClass, ghostBtn, goldBtn } from '../workouts/Modal'
import { macrosFor } from '../../lib/nutrition'
import { uid } from '../../lib/workouts'
import { Stepper } from './AddFoodModal'
import { MACRO_COLORS, MacroSliders, PORTIONS, Pop, chipCls } from './NutritionWidgets'

const SWAP_SORTS = [
  { id: 'similar', label: 'Similar calories' },
  { id: 'protein', label: 'More protein' },
  { id: 'lighter', label: 'Fewer calories' },
  { id: 'all', label: 'A–Z' },
]
const VALUE_KEYS = ['calories', 'protein', 'carbohydrates', 'fat']
const round1 = (v) => Math.round(v * 10) / 10

// A food that was deleted from the database still shows in old meals; rebuild a per-serving food from the saved item.
const fallbackFood = (item) => {
  const q = Number(item.quantity) || 1
  return {
    food_id: item.food_id, name: item.food_name ?? 'Removed food', serving_size: '1', serving_unit: 'serving',
    calories: item.calories / q, protein: item.protein / q, carbohydrates: item.carbohydrates / q, fat: item.fat / q,
  }
}

export default function EditItemModal({ mealType, item, food, foods, onSave, onRemove, onCreate, onClose }) {
  const original = food ?? fallbackFood(item)
  const [tab, setTab] = useState('portion')
  const [qty, setQty] = useState(Number(item.quantity) || 1)
  const [swap, setSwap] = useState(null)
  const [sort, setSort] = useState('similar')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState(null)   // edited nutrition for the chosen food: { name, calories, protein, carbohydrates, fat }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const current = swap ?? original
  const seed = { name: `${current.name} (edited)`, ...Object.fromEntries(VALUE_KEYS.map((k) => [k, round1(current[k])])) }
  const values = draft ?? seed
  const changed = draft != null && (draft.name !== seed.name || VALUE_KEYS.some((k) => draft[k] !== seed[k]))
  const shownFood = changed ? { ...current, ...draft } : current
  const m = macrosFor(shownFood, qty)

  const chooseSwap = (f) => { setSwap(f.food_id === original.food_id ? null : f); setDraft(null) }

  const taken = new Set(foods.map((x) => x.name.toLowerCase()))
  const uniqueName = (raw) => {
    const base = raw.trim() || `${current.name} (edited)`
    if (!taken.has(base.toLowerCase())) return base
    let i = 2
    while (taken.has(`${base} ${i}`.toLowerCase())) i++
    return `${base} ${i}`
  }

  const swapList = foods
    .filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()))
    .slice()
    .sort((a, b) => {
      if (sort === 'protein') return b.protein - a.protein
      if (sort === 'lighter') return a.calories - b.calories
      if (sort === 'all') return a.name.localeCompare(b.name)
      return Math.abs(a.calories - original.calories) - Math.abs(b.calories - original.calories)
    })

  const save = async () => {
    setBusy(true); setError('')
    try {
      let target = current
      if (changed) {
        const n = (v) => Math.max(0, Number(v) || 0)
        target = await onCreate({
          food_id: `custom_${uid()}`, uploaded_by: 'me', name: uniqueName(draft.name), ingredients: current.ingredients ?? '',
          calories: n(draft.calories), protein: n(draft.protein), carbohydrates: n(draft.carbohydrates), fat: n(draft.fat),
          serving_size: String(current.serving_size ?? '1'), serving_unit: current.serving_unit ?? 'serving',
        })
      }
      onSave(target, qty)
    } catch (err) {
      setError(err.message || 'Could not save your changes.')
      setBusy(false)
    }
  }

  const delta = (now, was) => {
    const d = Math.round(now - was)
    return d === 0 ? null : <span className={d > 0 ? 'text-amber-300' : 'text-emerald-300'}> {d > 0 ? '+' : '−'}{Math.abs(d)}</span>
  }
  const tabs = [['portion', 'Portion'], ['swap', 'Swap food'], ['nutrition', 'Edit nutrition']]
  const canEditNutrition = Boolean(food) || swap != null

  return (
    <Modal title={`Edit in ${mealType}`} onClose={onClose}>
      <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
        <p className="truncate text-lg font-bold">{changed ? (draft.name || seed.name) : current.name}</p>
        {swap && <p className="text-[11px] text-gold">Replacing {original.name}</p>}
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[['kcal', m.calories, item.calories, MACRO_COLORS.calories], ['Protein', m.protein, item.protein, MACRO_COLORS.protein], ['Carbs', m.carbohydrates, item.carbohydrates, MACRO_COLORS.carbohydrates], ['Fat', m.fat, item.fat, MACRO_COLORS.fat]].map(([k, v, was, c]) => (
            <div key={k} className="rounded-lg border border-white/10 bg-black/30 py-2">
              <p className="text-sm font-bold tabular-nums transition-colors" style={{ color: c }}><Pop trigger={Math.round(v)}>{Math.round(v)}{delta(v, was)}</Pop></p>
              <p className="text-[10px] text-mute">{k}</p>
            </div>
          ))}
        </div>
      </div>

      <div role="tablist" aria-label="What to change" className="mt-4 flex gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} disabled={id === 'nutrition' && !canEditNutrition} className={`${chipCls(tab === id)} disabled:opacity-40`}>{label}</button>
        ))}
      </div>

      <div key={tab} className="nu-fade mt-4">
        {tab === 'portion' && (
          <div>
            <p className="mb-2 text-xs font-semibold text-mute">How many servings?</p>
            <div className="flex flex-wrap gap-2">
              {PORTIONS.map((p) => <button key={p} type="button" onClick={() => setQty(p)} className={chipCls(qty === p)}>{p}×</button>)}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-4">
              <div><p className="text-xs text-mute">Servings</p><p className="text-[11px] text-mute">{qty} × {current.serving_size} {current.serving_unit}</p></div>
              <Stepper value={qty} onChange={setQty} />
            </div>
          </div>
        )}

        {tab === 'swap' && (
          <div>
            <div className="flex flex-wrap gap-2">
              {SWAP_SORTS.map((s) => <button key={s.id} type="button" onClick={() => setSort(s.id)} className={chipCls(sort === s.id)}>{s.label}</button>)}
            </div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods" className={`${fieldClass} mt-3`} />
            <ul className="mt-3 max-h-60 divide-y divide-white/10 overflow-y-auto rounded-xl border border-white/10">
              {swapList.map((f) => {
                const on = (swap ?? original).food_id === f.food_id
                return (
                  <li key={f.food_id}>
                    <button type="button" onClick={() => chooseSwap(f)} className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-white/5 ${on ? 'bg-gold/10' : ''}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{f.name}{f.food_id === original.food_id && <span className="ml-2 text-[10px] font-medium text-mute">current</span>}</span>
                        <span className="block text-[11px] text-mute">{Math.round(f.calories)} kcal · P {f.protein} C {f.carbohydrates} F {f.fat} · per {f.serving_size} {f.serving_unit}</span>
                      </span>
                      {on && <Check size={16} className="nu-check shrink-0 text-gold" />}
                    </button>
                  </li>
                )
              })}
              {swapList.length === 0 && <li className="p-4 text-center text-sm text-mute">No food found.</li>}
            </ul>
          </div>
        )}

        {tab === 'nutrition' && (
          <div className="space-y-3">
            <p className="text-[11px] text-mute">Adjust the numbers for one {current.serving_size} {current.serving_unit}. Your changes are saved as a new food, so the original stays untouched.</p>
            <MacroSliders values={values} onChange={(v) => setDraft({ ...values, ...v })} />
            <details>
              <summary className="cursor-pointer text-[11px] font-semibold text-mute hover:text-ink">Rename this food</summary>
              <div className="mt-2"><Field label="Name"><input value={values.name} maxLength={50} onChange={(e) => setDraft({ ...values, name: e.target.value })} className={fieldClass} /></Field></div>
            </details>
            {changed && <button type="button" onClick={() => setDraft(null)} className="text-xs font-semibold text-mute transition hover:text-ink">Undo my changes</button>}
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onRemove} disabled={busy} className="flex items-center gap-1.5 text-xs font-semibold text-mute transition hover:text-danger"><Trash2 size={14} /> Remove from {mealType.toLowerCase()}</button>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>Cancel</button>
          <button type="button" onClick={save} disabled={busy} className={goldBtn}>{busy ? 'Saving...' : 'Save changes'}</button>
        </div>
      </div>
    </Modal>
  )
}
