import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DashStyles, QuickActions } from '../components/dashboard/DashUi'
import { Menu } from 'lucide-react'
import Sidebar from '../components/dashboard/Sidebar'
import AskAivo from '../components/dashboard/AskAivo'
import MenuDrawer from '../components/dashboard/MenuDrawer'
import NotificationsBell from '../components/dashboard/NotificationsBell'
import { BmiCard, FitnessSummary } from '../components/dashboard/Cards'
import Suggestions from '../components/dashboard/Suggestions'
import WeekCalendar from '../components/dashboard/WeekCalendar'
import DashboardSkeleton from '../components/dashboard/SkeletonCards'
import { api, clearSession, errorsFrom, saveSession } from '../lib/api'
import { calculateProfileTdee, getProfile, recommendedDailyCalories, saveProfile } from '../lib/profile'
import { recommend, todayFocus } from '../lib/recommend'
import { loadPlans } from '../lib/workouts'
import { defaultGoal, loadNutrition, saveNutrition } from '../lib/nutrition'
import { normGoal, pickGoal, saveGoal as saveNutritionGoal } from '../lib/nutritionApi'
import LoadingScreen from '../components/LoadingScreen'
import usePanelLoader, { resetPanelLoaders } from '../lib/usePanelLoader'
import { clearCache } from '../lib/cache'

const NAME_SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'v', 'phd', 'md'])

// "Buyan, Ira Clark, P." -> "Ira" | "Ira Clark Buyan" -> "Ira" | "Ira Buyan, Jr." -> "Ira"
function firstName(full) {
  if (typeof full !== 'string') return 'there'
  const parts = full.trim().replace(/\s+/g, ' ').split(',').map((p) => p.trim()).filter(Boolean)
  if (!parts.length) return 'there'
  // "Last, First Middle[, Suffix]": the first name is the first word after the first comma
  if (parts.length > 1 && !NAME_SUFFIXES.has(parts[1].replace(/\./g, '').toLowerCase())) return parts[1].split(' ')[0]
  return parts[0].split(' ')[0]
}

// The full name as saved. The menu drawer needs this so editing the profile never overwrites it with a first name only.
function fullName() {
  try {
    const profileName = getProfile()?.name          // a name edited in the menu wins
    if (profileName) return profileName
    const u = JSON.parse(localStorage.getItem('aivo_user') ?? 'null')
    return u?.username ?? u?.name ?? 'there'
  } catch { return 'there' }
}

// Only the first name, for the "Welcome" heading
function userName() { return firstName(fullName()) }

function sessionUser() {
  try {
    const user = JSON.parse(localStorage.getItem('aivo_user') ?? 'null')
    return user && typeof user === 'object' && !Array.isArray(user) ? user : null
  } catch { return null }
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [loading, finishLoading] = usePanelLoader('dashboard')
  const { pathname, key } = useLocation()
  const root = pathname.startsWith('/preview') ? '/preview' : '/app'
  // Always open at the top: on arrival, and when Home is clicked again while already here (each click gets a new location key)
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [key])
  const rec = recommend(getProfile())
  const plans = loadPlans()
  const focus = todayFocus(plans, rec)
  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountUser, setAccountUser] = useState(sessionUser)
  // Loading cards shown briefly right after login/register (flag is set in Login.jsx / Register.jsx)
  const [showSkeleton, setShowSkeleton] = useState(() => {
    try { return sessionStorage.getItem('aivo_welcome') === '1' } catch { return false }
  })
  useEffect(() => {
    if (!showSkeleton || loading) return
    try { sessionStorage.removeItem('aivo_welcome') } catch { /* ignore */ }
    const t = setTimeout(() => setShowSkeleton(false), 1400)
    return () => clearTimeout(t)
  }, [showSkeleton, loading])
  const [, refresh] = useState(0)   // re-reads the profile after it is edited in the menu
  const menuBtn = useRef(null)
  const onLoaded = () => { finishLoading(); window.scrollTo(0, 0) }   // widgets that scroll themselves into view while loading cannot leave the page halfway down
  const closeMenu = () => { setMenuOpen(false); menuBtn.current?.focus() }
  const saveProfileValues = async (values) => {
    const previousProfile = getProfile() ?? {}
    const updatedProfile = { ...previousProfile, ...values }
    let serverTdee = null
    if (!pathname.startsWith('/preview')) {
      try {
        const { data } = await api.put('/profile', {
          gender: values.gender === 'Other' ? 'Prefer not to say' : values.gender,
          phone_number: values.phone,
          birth_date: values.birthDate,
          height: String(values.heightCm),
          weight: String(values.weightKg),
          activity_level: values.activityLevel,
          fitness_goal: values.goal ?? values.fitnessGoal,
          experience_level: values.level ?? values.experience ?? values.experienceLevel,
          target_weight: values.targetWeightKg == null ? null : String(values.targetWeightKg),
          allergies: values.allergies,
          health_conditions: values.healthConditions,
        })
        serverTdee = data.profile?.tdee == null ? null : Number(data.profile.tdee)
      } catch (error) {
        throw new Error(errorsFrom(error).form || 'Your profile could not be saved to the server.', { cause: error })
      }
    }
    const tdee = serverTdee ?? calculateProfileTdee(updatedProfile)
    if (tdee !== null) updatedProfile.tdee = tdee
    const previousTarget = recommendedDailyCalories(previousProfile)
    const updatedTarget = recommendedDailyCalories(updatedProfile)
    saveProfile(updatedProfile)   // keep the onboarding answers, change only what was edited
    if (updatedTarget !== null && updatedTarget !== previousTarget) {
      const updatedRecommendation = recommend(updatedProfile)
      const updatedGoal = {
        ...defaultGoal({ ...updatedRecommendation, calories: updatedTarget }),
        goal_id: loadNutrition(updatedRecommendation).goal?.goal_id,
      }
      const localNutrition = loadNutrition(updatedRecommendation)
      saveNutrition({ ...localNutrition, goal: updatedGoal })

      try {
        const { data } = await api.get('/nutrition/goals')
        const currentGoal = pickGoal((data.nutrition_goals ?? []).map(normGoal))
        await saveNutritionGoal({ ...updatedGoal, goal_id: currentGoal?.goal_id })
      } catch (error) {
        throw new Error(`Your profile was saved, but the daily calorie goal could not be synced: ${error.message}`, { cause: error })
      }
    }
    refresh((n) => n + 1)
  }
  const updateAccountEmail = async (email) => {
    try {
      const { data } = await api.put('/user/email', { email })
      saveSession({ user: data.user })
      setAccountUser(data.user)
      return data.user
    } catch (error) {
      throw new Error(errorsFrom(error).form || 'Your email could not be updated.', { cause: error })
    }
  }
  const sendVerificationEmail = async () => {
    try {
      const { data } = await api.post('/email/verification-notification')
      return data.message
    } catch (error) {
      throw new Error(errorsFrom(error).form || 'Could not send a verification link.', { cause: error })
    }
  }
  const logout = () => { clearSession(); resetPanelLoaders(); clearCache(); navigate('/login', { replace: true }) }
  const iconBtn = 'grid h-10 w-10 place-items-center rounded-xl transition hover:bg-white/5'

  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      <DashStyles />
      <Sidebar />
      <main className="min-h-screen bg-[#161616] px-5 pb-24 pt-8 sm:px-8 lg:ml-20 lg:rounded-tl-[2.5rem] lg:pb-10">
        <header className="dash-rise flex items-start justify-between">
          <div>
            <p className="text-xs text-mute">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Welcome, {userName()}</h1>
            <p className="mt-1 text-sm">{greeting}, start your day now.</p>
          </div>
          <div className="flex items-center gap-1 text-gold">
            <NotificationsBell rec={rec} focus={focus} plans={plans} root={root} onOpenMenu={() => setMenuOpen(true)} />
            <button ref={menuBtn} type="button" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="app-menu"
              onClick={() => setMenuOpen(true)} className={iconBtn}><Menu size={28} /></button>
          </div>
        </header>

        {!showSkeleton && <QuickActions root={root} />}

        {showSkeleton ? <DashboardSkeleton /> : (
          <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_21rem]">
            <div className="grid gap-5 md:grid-cols-[1fr_1.35fr] md:items-start">
              {/* Two stacked columns on wide screens so no card is stretched to match its neighbour. On phones the order is BMI, summary, suggestions, calendar. */}
              <div className="contents md:block md:space-y-5">
                <div className="dash-rise order-1" style={{ animationDelay: '200ms' }}><BmiCard weightKg={rec.weightKg} heightM={rec.heightCm / 100} start={!loading} /></div>
                <div className="dash-rise order-3" style={{ animationDelay: '360ms' }}><Suggestions rec={rec} /></div>
              </div>
              <div className="contents md:block md:space-y-5">
                <div className="dash-rise order-2" style={{ animationDelay: '280ms' }}><FitnessSummary rec={rec} focus={focus} /></div>
                <div className="dash-rise order-4" style={{ animationDelay: '440ms' }}><WeekCalendar /></div>
              </div>
            </div>
            <div className="dash-rise" style={{ animationDelay: '520ms' }}>
            <AskAivo context={{
              page: 'Dashboard',
              category: 'general',
              persistConversations: true,
              data: {
                fitnessGoal: rec.goal,
                experienceLevel: rec.level,
                dailyCalorieTargetEstimate: rec.calories,
                dailyProteinTargetEstimateGrams: rec.protein,
                todayWorkoutFocus: focus,
              },
            }} />
            </div>
          </div>
        )}
      </main>

      <MenuDrawer open={menuOpen} onClose={closeMenu} name={fullName()} rec={rec} onLogout={logout}
        profile={getProfile()} accountUser={accountUser} onSaveProfile={saveProfileValues}
        onUpdateEmail={updateAccountEmail} onSendVerification={sendVerificationEmail} />
      {loading && <LoadingScreen message="Loading your dashboard" onDone={onLoaded} />}
    </div>
  )
}
