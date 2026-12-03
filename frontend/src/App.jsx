import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Onboarding from './pages/Onboarding'
import Workouts from './pages/Workouts'
import Nutrition from './pages/Nutrition'
import AiCoach from './pages/AiCoach'
import { isLoggedIn } from './lib/api'
import { hasProfile } from './lib/profile'
import Progress from './pages/Progress'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import EmailVerified from './pages/EmailVerified'

// Logged in but no profile yet -> onboarding comes first; once done, go to the dashboard.
const Protected = ({ children }) => {
  if (!isLoggedIn()) return <Navigate to="/login" replace />
  return hasProfile() ? children : <Navigate to="/onboarding" replace />
}
const Onboard = ({ children }) => {
  if (!isLoggedIn()) return <Navigate to="/login" replace />
  return hasProfile() ? <Navigate to="/app" replace /> : children
}
const Guest = ({ children }) => (isLoggedIn() ? <Navigate to="/app" replace /> : children)
const PUBLIC_ROUTES = new Set(['/login', '/register', '/forgot-password', '/reset-password', '/email-verified'])

function RequireAuthentication({ children }) {
  const { pathname } = useLocation()
  return isLoggedIn() || PUBLIC_ROUTES.has(pathname) ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <RequireAuthentication>
      <Routes>
        <Route path="/login" element={<Guest><Login /></Guest>} />
        <Route path="/register" element={<Guest><Register /></Guest>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/email-verified" element={<EmailVerified />} />
        <Route path="/onboarding" element={<Onboard><Onboarding /></Onboard>} />
        <Route path="/app" element={<Protected><Dashboard /></Protected>} />
        <Route path="/app/workouts" element={<Protected><Workouts /></Protected>} />
        <Route path="/app/nutrition" element={<Protected><Nutrition /></Protected>} />
        <Route path="/app/ai-coach" element={<Protected><AiCoach /></Protected>} />
        <Route path="/app/progress" element={<Protected><Progress /></Protected>}/>
        {/* Dev-only previews: not included in production builds. */}
        {import.meta.env.DEV && <Route path="/preview" element={<Dashboard />} />}
        {import.meta.env.DEV && <Route path="/preview/workouts" element={<Workouts />} />}
        {import.meta.env.DEV && <Route path="/preview/nutrition" element={<Nutrition />} />}
        {import.meta.env.DEV && <Route path="/preview/ai-coach" element={<AiCoach />} />}
        {import.meta.env.DEV && <Route path="/preview/onboarding" element={<Onboarding />} />}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </RequireAuthentication>
  )
}
