import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Coffee, Cookie, Flame, Moon, Pencil, Plus, Sparkles, Sun, Trash2 } from 'lucide-react'
import Sidebar from '../components/dashboard/Sidebar'
import AskAivoFloating from '../components/AskAivoFloating'
import AddFoodModal, { Stepper } from '../components/nutrition/AddFoodModal'
import EditItemModal from '../components/nutrition/EditItemModal'
import GoalModal from '../components/nutrition/GoalModal'
import AiWeekPlanModal from '../components/nutrition/AiWeekPlanModal'
import { AnimatedBar, Burst, CalorieRing, MACRO_COLORS, MacroBar, NutritionSkeleton, NutritionStyles, Pop, Toast, rise } from '../components/nutrition/NutritionWidgets'
import { goldBtn } from '../components/workouts/Modal'
import { api } from '../lib/api'
import { getProfile, recommendedDailyCalories } from '../lib/profile'
import { recommend } from '../lib/recommend'
import { parseNutritionSuggestion } from '../lib/nutritionSuggestion'
import useNutrition from '../lib/useNutrition'
import { MEAL_TYPES, dayTotals, fromYmd, mealTotals, toYmd, weekDates } from '../lib/nutrition'

const AI_SUGGESTIONS = ['Calculate my calorie and macro goals', 'Suggest a high-protein meal', 'How should I fuel endurance training?']

const fmt = (n) => Math.round(n).toLocaleString()
const MACRO_ROWS = [
  { key: 'protein', goalKey: 'daily_protein', label: 'Protein', color: MACRO_COLORS.protein },
  { key: 'carbohydrates', goalKey: 'daily_carbohydrates', label: 'Carbs', color: MACRO_COLORS.carbohydrates },
  { key: 'fat', goalKey: 'daily_fat', label: 'Fat', color: MACRO_COLORS.fat },
]
const MEAL_MACRO_SHARES = { Breakfast: 0.25, Lunch: 0.35, Dinner: 0.30, Snack: 0.10 }
const MEAL_ICONS = { Breakfast: Coffee, Lunch: Sun, Dinner: Moon, Snack: Cookie }
const NOTE_CHIPS = ['Meal prepped', 'Ate out', 'Light portion']

/* Cache: the last loaded plan is kept in memory (and sessionStorage) so switching panels shows it instantly
   while fresh data loads quietly in the background. Remove this key on logout. */
const CACHE_KEY = 'aivo:nutrition:snapshot:v1'
let memorySnapshot = null
const readSnapshot = () => {
  if (memorySnapshot) return memorySnapshot
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (raw) memorySnapshot = JSON.parse(raw)
  } catch { /* storage unavailable or corrupt: just load normally */ }
  return memorySnapshot
}
const writeSnapshot = (snapshot) => {
  memorySnapshot = snapshot
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)) } catch { /* too large or blocked: memory cache still works */ }
}

function ItemRow({ item, food, fresh, onQty, onEdit, onRemove }) {
  const name = food?.name ?? item.food_name ?? 'Removed food'
  const [leaving, setLeaving] = useState(false)
  const leave = () => { setLeaving(true); setTimeout(onRemove, 220) }
  return (
    <li className={`px-4 py-3 transition-[transform,opacity] duration-200 ${fresh ? 'nu-flash nu-slide-r' : 'nu-fade'} ${leaving ? 'translate-x-6 opacity-0' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} className="group min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-semibold transition group-hover:text-gold">{name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-mute">
            <span>{item.quantity} × {food ? `${food.serving_size} ${food.serving_unit}` : 'serving'}</span>
            {MACRO_ROWS.map((m) => (
              <span key={m.key} className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />{m.label[0]} {fmt(item[m.key])}</span>
            ))}
          </p>
        </button>
        <Pop trigger={Math.round(item.calories)} className="shrink-0 text-sm font-bold tabular-nums text-gold">{fmt(item.calories)} kcal</Pop>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Stepper value={item.quantity} onChange={onQty} />
        <div className="flex items-center gap-1">
          <button type="button" onClick={onEdit} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold transition hover:border-gold/60 hover:text-gold"><Pencil size={12} /> Edit</button>
          <button type="button" aria-label={`Remove ${name}`} onClick={leave} className="grid h-8 w-8 place-items-center rounded-lg text-mute transition hover:bg-danger/10 hover:text-danger"><Trash2 size={16} /></button>
        </div>
      </div>
    </li>
  )
}

export default function Nutrition() {
  const rec = recommend(getProfile())
  const nu = useNutrition(rec)
  const { status } = nu
  // While the hook is (re)loading, show the last known data instead of a blank screen.
  const cached = status === 'loading' ? readSnapshot() : null
  const meals = cached?.meals ?? nu.meals
  const goal = cached?.goal ?? nu.goal
  const foods = cached?.foods ?? nu.foods
  const loading = status === 'loading' && !cached
  const refreshing = status === 'loading' && Boolean(cached)
  const [selected, setSelected] = useState(() => toYmd(new Date()))
  const [weekOffset, setWeekOffset] = useState(0)
  const [addFor, setAddFor] = useState(null)      // meal type whose "Add food" modal is open
  const [goalOpen, setGoalOpen] = useState(false)
  const [aiPlanOpen, setAiPlanOpen] = useState(false)
  const [aiPlanSaving, setAiPlanSaving] = useState(false)
  const [mealDoneSaving, setMealDoneSaving] = useState('')
  const [mealDoneError, setMealDoneError] = useState('')
  const [aiOpen, setAiOpen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches)
  const [aiWide, setAiWide] = useState(false)
  const [editing, setEditing] = useState(null)   // { type, id } of the meal item being edited
  const knownIds = useRef(null)
  const [weekDir, setWeekDir] = useState(0)       // -1 / 1 = slide direction after changing week
  const [celebrate, setCelebrate] = useState('')  // meal type that was just marked done
  const [toast, setToast] = useState(null)
  const notify = (message, action = {}) => setToast({ id: Date.now(), message, ...action })

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)')
    const onChange = (e) => setAiOpen(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const foodById = Object.fromEntries(foods.map((x) => [x.food_id, x]))

  useEffect(() => {
    if (status !== 'loading' && goal) writeSnapshot({ meals, goal, foods })
  }, [status, meals, goal, foods])

  // Items we haven't seen before get a brief highlight so the person sees what was just added.
  useEffect(() => {
    if (status === 'loading') return
    knownIds.current = new Set(meals.flatMap((m) => m.items.map((i) => i.meal_item_id)))
  }, [meals, status])
  const isNewItem = (id) => knownIds.current !== null && !knownIds.current.has(id)

  // The foods you log most, offered as one-tap chips.
  const useCount = {}
  meals.forEach((m) => m.items.forEach((i) => { useCount[i.food_id] = (useCount[i.food_id] || 0) + 1 }))
  const frequent = Object.entries(useCount).sort((a, b) => b[1] - a[1]).map(([id]) => foodById[id]).filter(Boolean).slice(0, 6)
  const dates = weekDates(weekOffset)
  const today = new Date()
  const todayYmd = toYmd(today)
  const totals = dayTotals(meals, selected)
  const profile = getProfile()
  const goalAdjustment = { 'Lose weight': -500, 'Build muscle': 300, 'Improve endurance': 100, 'Maintain fitness': 0 }[rec.goal] ?? 0
  const recommendedCalories = recommendedDailyCalories(profile) ?? (rec.calories - goalAdjustment)
  const calGoal = goal.daily_calories || recommendedCalories
  const remaining = calGoal - totals.calories
  const mealOf = (type) => meals.find((m) => m.meal_date === selected && m.meal_type === type)
  const markMealDone = async (type) => {
    setMealDoneSaving(type)
    setMealDoneError('')
    try {
      await nu.markDone(selected, type)
      setCelebrate(type)
      setTimeout(() => setCelebrate(''), 1000)
      notify(`${type} marked done. Nice work!`)
    } catch (error) {
      setMealDoneError(error.message || 'The meal could not be marked done.')
    } finally {
      setMealDoneSaving('')
    }
  }

  const changeWeek = (delta) => {
    const idx = Math.max(0, dates.findIndex((d) => toYmd(d) === selected))
    setWeekDir(delta)
    setWeekOffset(weekOffset + delta)
    setSelected(toYmd(weekDates(weekOffset + delta)[idx]))
  }
  const goToday = () => { setWeekDir(weekOffset > 0 ? -1 : weekOffset < 0 ? 1 : 0); setWeekOffset(0); setSelected(todayYmd) }
  const showMealDate = (dateString) => {
    const date = fromYmd(dateString)
    const monday = (day) => new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7))
    const targetWeek = monday(date)
    const currentWeek = weekDates(0)[0]
    const offset = Math.round((
      Date.UTC(targetWeek.getFullYear(), targetWeek.getMonth(), targetWeek.getDate())
      - Date.UTC(currentWeek.getFullYear(), currentWeek.getMonth(), currentWeek.getDate())
    ) / (7 * 24 * 60 * 60 * 1000))
    setWeekOffset(offset)
    setSelected(dateString)
  }

  const confirmReplaceWeek = (startDate) => {
    const start = fromYmd(startDate)
    const daysUntilSunday = (7 - start.getDay()) % 7
    const planDates = Array.from({ length: daysUntilSunday + 1 }, (_, offset) =>
      toYmd(new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset)),
    )
    const endDate = fromYmd(planDates[planDates.length - 1])
    const range = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

    return !meals.some((meal) => planDates.includes(meal.meal_date) && meal.items.length)
      || window.confirm(`Replace the meals already planned for ${range}?`)
  }
  const saveGeneratedWeek = async (generatedPlan) => {
    setAiPlanSaving(true)
    try {
      nu.replaceWeekMeals(generatedPlan)
      setAiPlanOpen(false)
      notify('Your meal plan is ready!')
    } finally {
      setAiPlanSaving(false)
    }
  }
  const saveChatSuggestion = async ({ question, suggestion }) => {
    if (status === 'loading') throw new Error('Wait for your meal plan to finish loading before saving a suggestion.')
    try {
      const parsed = parseNutritionSuggestion(suggestion)
      if (!parsed) throw new Error('Ask AIVO for a single meal or a complete dated weekly plan before saving.')
      if (parsed.type === 'week') {
        await Promise.all(parsed.dates.map((date) => nu.flushDate(date)))
        const existingMeals = meals.some((meal) => parsed.dates.includes(meal.meal_date))
        const replaceExisting = existingMeals && window.confirm(
          `Replace the meals already planned for ${fromYmd(parsed.dates[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${fromYmd(parsed.dates[parsed.dates.length - 1]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}?`,
        )
        if (existingMeals && !replaceExisting) throw new Error('The weekly plan was not saved; existing meals were left unchanged.')

        const { data } = await api.post('/ai/suggestions/nutrition/save-week', {
          question,
          suggestion,
          start_date: parsed.dates[0],
          end_date: parsed.dates[parsed.dates.length - 1],
          replace_existing: replaceExisting,
        })
        nu.replaceWeekMeals({ meals: data.meals, nutrition_goal: goal })
        showMealDate(parsed.dates[0])
        return `Saved ${data.meals.length} meals to your meal plan.`
      }

      await nu.flushDate(selected)
      const { data } = await api.post('/ai/suggestions/nutrition/save', {
        question,
        suggestion,
        meal_date: selected,
      })
      nu.acceptSavedMeal(data.meal)
      showMealDate(data.meal.meal_date)
      return `${data.meal.meal_type} was saved to your meal plan for ${data.meal.meal_date}.`
    } catch (error) {
      const requestError = new Error(error.response?.data?.message || error.message || 'This suggestion could not be saved.', { cause: error })
      requestError.closestSuggestion = error.response?.data?.closest_suggestion ?? null
      throw requestError
    }
  }

  const quickAdd = (type, food) => {
    nu.addItem(selected, type, food, 1)
    notify(`Added ${food.name} to ${type}`)
  }
  const removeWithUndo = (type, item) => {
    const food = foodById[item.food_id]
    nu.removeItem(selected, type, item.meal_item_id)
    notify(`Removed ${food?.name ?? item.food_name ?? 'item'}`,
      food ? { actionLabel: 'Undo', onAction: () => nu.addItem(selected, type, food, Number(item.quantity) || 1) } : {})
  }

  const hour = today.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const upNext = selected === todayYmd ? (hour < 10 ? 'Breakfast' : hour < 15 ? 'Lunch' : hour < 20 ? 'Dinner' : 'Snack') : ''
  const doneCount = MEAL_TYPES.filter((t) => mealOf(t)?.is_done).length

  const defaultCalories = recommendedCalories
  const dateLabel = fromYmd(selected).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const weekLabel = `${dates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${dates[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

  const coach = totals.calories === 0
    ? 'Nothing logged yet. Tap a meal below to start, or let AI plan your week.'
    : remaining < -50
      ? `You're ${fmt(-remaining)} kcal over today. A lighter next meal balances it out.`
      : Math.abs(remaining) <= 50
        ? "Right on target. Nice work."
        : (goal.daily_protein - totals.protein) > 15
          ? `${fmt(remaining)} kcal left, with about ${fmt(goal.daily_protein - totals.protein)} g of protein still to go.`
          : `${fmt(remaining)} kcal left to fill today.`

  const editMeal = editing ? mealOf(editing.type) : null
  const editItem = editMeal?.items.find((i) => i.meal_item_id === editing.id) ?? null
  const saveEdit = (newFood, qty) => {
    const { type, id } = editing
    if (newFood.food_id !== editItem.food_id) {
      nu.removeItem(selected, type, id)
      nu.addItem(selected, type, newFood, qty)
    } else {
      nu.setQty(selected, type, id, qty)
    }
    setEditing(null)
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      <NutritionStyles />
      <Sidebar />
      <main className={`min-h-screen bg-[#161616] px-5 pb-28 pt-8 transition-[padding] sm:px-8 lg:ml-20 lg:rounded-tl-[2.5rem] lg:pb-12 ${aiOpen ? (aiWide ? 'xl:pr-[43rem] 2xl:pr-[51rem]' : 'xl:pr-[31rem] 2xl:pr-[35rem]') : ''}`}>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Meal Plan</h1>
            <p className="nu-fade mt-1 text-sm text-ink/80">{greeting}! Tap to add, adjust or swap foods. Your targets update as you go.</p>
          </div>
          <button type="button" onClick={() => setAiPlanOpen(true)} disabled={aiPlanSaving} className={`${goldBtn} group relative flex items-center gap-2 overflow-hidden`}>
            <span aria-hidden="true" className="nu-sweep pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            <Sparkles size={16} className="nu-twinkle transition-transform duration-500 group-hover:rotate-180" /> Let AI decide
          </button>
        </header>

        {loading ? (
          <NutritionSkeleton />
        ) : (
          <div className={`mt-6 max-w-3xl space-y-5 ${refreshing ? 'pointer-events-none' : ''}`} aria-busy={refreshing}>
            {refreshing && (
              <div role="status" aria-label="Refreshing your meal plan" className="h-0.5 overflow-hidden rounded-full bg-white/10">
                <div className="nu-shimmer h-full w-1/3 bg-gold" />
              </div>
            )}
            {status === 'offline' && <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs text-amber-300">{nu.notice}</p>}
            {nu.syncError && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">
                <span>Couldn't save to the server: {nu.syncError}</span>
                <button type="button" onClick={nu.retry} className="font-semibold underline">Retry</button>
              </div>
            )}
            {mealDoneError && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">{mealDoneError}</p>}

            {/* Week strip */}
            <section className="nu-rise rounded-2xl border border-white/10 bg-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Previous week" onClick={() => changeWeek(-1)} className="grid h-8 w-8 place-items-center rounded-full text-mute transition hover:bg-white/10 hover:text-ink"><ChevronLeft size={18} /></button>
                  <p className="min-w-28 text-center text-sm font-semibold">{weekLabel}</p>
                  <button type="button" aria-label="Next week" onClick={() => changeWeek(1)} className="grid h-8 w-8 place-items-center rounded-full text-mute transition hover:bg-white/10 hover:text-ink"><ChevronRight size={18} /></button>
                </div>
                {(weekOffset !== 0 || selected !== todayYmd) && <button type="button" onClick={goToday} className="rounded-full border border-gold/50 px-3 py-1 text-xs font-semibold text-gold transition hover:bg-gold/10">Back to today</button>}
              </div>
              <div key={weekOffset} role="tablist" aria-label="Day" className={`grid grid-cols-7 gap-1.5 ${weekDir > 0 ? 'nu-slide-l' : weekDir < 0 ? 'nu-slide-r' : ''}`}>
                {dates.map((d) => {
                  const y = toYmd(d), on = y === selected
                  const ratio = calGoal ? dayTotals(meals, y).calories / calGoal : 0
                  return (
                    <button key={y} type="button" role="tab" aria-selected={on} onClick={() => setSelected(y)}
                      className={`rounded-xl px-1 py-2 text-center transition duration-200 active:scale-95 ${on ? 'scale-[1.04] bg-gold text-black shadow-lg shadow-gold/20' : `border bg-black/20 hover:-translate-y-0.5 hover:border-white/30 ${y === todayYmd ? 'border-gold/60' : 'border-white/10'}`}`}>
                      <span className="block text-[10px] font-semibold">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                      <span className="block text-base font-bold leading-tight">{d.getDate()}</span>
                      <span className={`mx-auto mt-1.5 block h-1 w-7 overflow-hidden rounded-full ${on ? 'bg-black/20' : 'bg-white/10'}`} aria-hidden="true">
                        <span className="block h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.min(100, ratio * 100)}%`, background: on ? '#111' : ratio > 1.05 ? '#ef4444' : '#d4af37' }} />
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-center text-[10px] text-mute">The small bar under each day shows how much of your calorie goal is planned.</p>
            </section>

            {/* Daily totals vs goals */}
            <section className="nu-rise rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/10 via-card to-card p-5" style={rise(1)}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-sm font-semibold">{dateLabel}</p><p className="mt-0.5 text-[11px] text-mute">{doneCount} of {MEAL_TYPES.length} meals done</p></div>
                <button type="button" onClick={() => setGoalOpen(true)} className="flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold transition hover:bg-white/5"><Pencil size={13} /> Edit goals</button>
              </div>
              <div key={selected} className="nu-fade mt-4 flex flex-wrap items-center gap-x-8 gap-y-5">
                <div className="mx-auto sm:mx-0"><CalorieRing value={totals.calories} goal={calGoal} /></div>
                <div className="grid min-w-[14rem] flex-1 gap-4">
                  {MACRO_ROWS.map(({ key, goalKey, label, color }, i) => (
                    <MacroBar key={key} label={label} value={totals[key]} goal={goal[goalKey]} color={color} delay={i * 150} />
                  ))}
                </div>
              </div>
              <p key={coach} className="nu-fade mt-5 flex items-start gap-2 rounded-xl bg-black/20 px-3 py-2.5 text-xs text-ink/90">
                <Flame size={14} className="mt-0.5 shrink-0 text-gold" />{coach}
              </p>
            </section>

            {/* Meals */}
            {MEAL_TYPES.map((type, mi) => {
              const meal = mealOf(type)
              const items = meal?.items ?? []
              const t = mealTotals(meal)
              const Icon = MEAL_ICONS[type] ?? Plus
              const target = calGoal * (MEAL_MACRO_SHARES[type] ?? 0.25)
              const done = Boolean(meal?.is_done)
              const quick = frequent.filter((f) => !items.some((i) => i.food_id === f.food_id)).slice(0, 3)
              return (
                <section key={`${selected}-${type}`} style={rise(mi + 2)} className={`nu-rise overflow-hidden rounded-2xl border bg-card transition-[border-color,box-shadow] duration-300 hover:shadow-lg hover:shadow-black/30 ${done ? 'border-emerald-400/30' : 'border-white/10 hover:border-white/20'}`}>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${done ? 'bg-emerald-400/15 text-emerald-300' : 'bg-gold/10 text-gold'}`}><Icon size={18} /></span>
                        <div className="min-w-0">
                          <h2 className="flex items-center gap-2 font-bold">{type}{upNext === type && !done && <span className="nu-breathe rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">Up next</span>}</h2>
                          <p className="text-xs text-mute"><Pop trigger={Math.round(t.calories)}>{fmt(t.calories)}</Pop> of ~{fmt(target)} kcal suggested</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" onClick={() => markMealDone(type)}
                          disabled={!items.length || done || status !== 'online' || mealDoneSaving === type}
                          className={`relative flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition active:scale-95 disabled:cursor-not-allowed ${done ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300' : 'border-emerald-400/50 text-emerald-300 hover:bg-emerald-400/10 disabled:opacity-50'}`}>
                          <Burst show={celebrate === type} />
                          {done && <Check size={13} className="nu-check" />}
                          {mealDoneSaving === type ? 'Saving...' : done ? 'Done' : 'Meal done'}
                        </button>
                        <button type="button" onClick={() => setAddFor(type)} className="group flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-bold text-black transition hover:brightness-110 active:scale-95"><Plus size={14} className="transition-transform duration-300 group-hover:rotate-90" /> Add food</button>
                      </div>
                    </div>
                    <div className="mt-3"><AnimatedBar pct={target ? (t.calories / target) * 100 : 0} color={t.calories > target * 1.15 ? '#ef4444' : MACRO_COLORS.calories} height="h-1.5" /></div>
                    <p className="mt-2 flex flex-wrap gap-x-3 text-[11px] text-mute">
                      {MACRO_ROWS.map((m) => <span key={m.key} className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />{m.label} {fmt(t[m.key])} g</span>)}
                    </p>
                  </div>

                  {items.length === 0 ? (
                    <div className="border-t border-white/10 px-4 py-4">
                      <div className="flex items-center gap-3"><span className="nu-float grid h-8 w-8 place-items-center rounded-full bg-white/5 text-mute"><Icon size={15} /></span><p className="text-sm text-mute">Nothing planned for {type.toLowerCase()} yet.</p></div>
                      {quick.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-mute">Tap to add</span>
                          {quick.map((f) => (
                            <button key={f.food_id} type="button" onClick={() => quickAdd(type, f)} className="flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold transition hover:bg-gold/20 active:scale-95"><Plus size={12} />{f.name}</button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <ul className="divide-y divide-white/10 border-t border-white/10">
                        {items.map((item) => (
                          <ItemRow key={item.meal_item_id} item={item} food={foodById[item.food_id]} fresh={isNewItem(item.meal_item_id)}
                            onQty={(q) => nu.setQty(selected, type, item.meal_item_id, q)}
                            onEdit={() => setEditing({ type, id: item.meal_item_id })}
                            onRemove={() => removeWithUndo(type, item)} />
                        ))}
                      </ul>
                      {quick.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3">
                          <span className="text-[11px] text-mute">Quick add</span>
                          {quick.map((f) => (
                            <button key={f.food_id} type="button" onClick={() => quickAdd(type, f)} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold transition hover:border-gold/60 hover:text-gold active:scale-95"><Plus size={12} />{f.name}</button>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-2.5">
                    <input value={meal?.notes ?? ''} onChange={(e) => nu.setNote(selected, type, e.target.value)} maxLength={120} aria-label={`${type} note`} placeholder="Add a note..." className="min-w-[8rem] flex-1 bg-transparent py-1 text-xs outline-none placeholder:text-mute/70" />
                    {items.length > 0 && !meal?.notes && NOTE_CHIPS.map((n) => (
                      <button key={n} type="button" onClick={() => nu.setNote(selected, type, n)} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-mute transition hover:border-white/30 hover:text-ink">{n}</button>
                    ))}
                  </div>
                </section>
              )
            })}
            <p className="text-[11px] text-mute">Calories and macros are estimates based on typical servings. Not medical advice.</p>
          </div>
        )}
      </main>

      {addFor && (
        <AddFoodModal mealType={addFor} foods={foods} frequent={frequent} onClose={() => setAddFor(null)} onCreate={nu.createFood}
          onAdd={(food, qty) => nu.addItem(selected, addFor, food, qty)} />
      )}
      {editing && editItem && (
        <EditItemModal mealType={editing.type} item={editItem} food={foodById[editItem.food_id]} foods={foods}
          onClose={() => setEditing(null)} onCreate={nu.createFood} onSave={saveEdit}
          onRemove={() => { nu.removeItem(selected, editing.type, editing.id); setEditing(null) }} />
      )}
      {goalOpen && (
        <GoalModal goal={goal} onClose={() => setGoalOpen(false)}
          onSave={(g) => { nu.saveGoal(g); setGoalOpen(false); notify('Goals updated') }}
          onReset={() => { nu.resetGoal(); setGoalOpen(false) }} />
      )}
      {aiPlanOpen && (
        <AiWeekPlanModal defaultCalories={defaultCalories} macroTargets={goal}
          startDate={todayYmd} goal={rec.goal} gender={profile?.gender}
          beforeGenerate={confirmReplaceWeek}
          onSave={saveGeneratedWeek}
          onClose={() => { if (!aiPlanSaving) setAiPlanOpen(false) }} />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
      <AskAivoFloating
        open={aiOpen}
        onOpen={() => setAiOpen(true)}
        onClose={() => setAiOpen(false)}
        suggestions={AI_SUGGESTIONS}
        context={{
          page: 'Nutrition',
          category: 'nutrition',
          persistConversations: true,
          data: {
            today: todayYmd,
            selectedDate: selected,
            dailyGoal: {
              calories: calGoal,
              proteinGrams: goal.daily_protein,
              carbohydratesGrams: goal.daily_carbohydrates,
              fatGrams: goal.daily_fat,
            },
            perMealMacroTargets: Object.fromEntries(Object.entries(MEAL_MACRO_SHARES).map(([type, share]) => [
              type,
              {
                calories: Number(calGoal) * share,
                proteinGrams: Number(goal.daily_protein) * share,
                carbohydratesGrams: Number(goal.daily_carbohydrates) * share,
                fatGrams: Number(goal.daily_fat) * share,
              },
            ])),
            loggedSoFar: {
              calories: totals.calories,
              proteinGrams: totals.protein,
              carbohydratesGrams: totals.carbohydrates,
              fatGrams: totals.fat,
            },
            caloriesRemaining: remaining,
            meals: meals
              .filter((meal) => meal.meal_date === selected)
              .map((meal) => ({
                type: meal.meal_type,
                notes: meal.notes,
                items: meal.items.map((item) => ({
                  name: foodById[item.food_id]?.name ?? item.food_name ?? 'Food',
                  servings: item.quantity,
                  calories: item.calories,
                  proteinGrams: item.protein,
                  carbohydratesGrams: item.carbohydrates,
                  fatGrams: item.fat,
                })),
              })),
          },
        }}
        onSaveRecommendation={saveChatSuggestion}
        wide={aiWide}
        onToggleWide={() => setAiWide((w) => !w)}
      />
    </div>
  )
}
