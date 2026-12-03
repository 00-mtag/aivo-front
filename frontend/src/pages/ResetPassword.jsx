import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import PasswordStrength from '../components/PasswordStrength'
import Button from '../components/Button'
import { clearSession, errorsFrom, resetPasswordRequest, saveSession } from '../lib/api'
import { refreshProfileFromServer } from '../lib/profile'

export default function ResetPassword() {
  const location = useLocation()
  const navigate = useNavigate()
  const query = new URLSearchParams(location.search)
  const token = query.get('token') ?? ''
  const [form, setForm] = useState({
    email: query.get('email') ?? '',
    token,
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (form.password.length < 8) next.password = 'Use at least 8 characters.'
    if (!form.password_confirmation) next.password_confirmation = 'Confirm your password.'
    else if (form.password_confirmation !== form.password) next.password_confirmation = 'Passwords do not match.'
    setErrors(next)
    setFormError('')
    if (!form.email) {
      setFormError('Enter the email address that received the reset link.')
      return
    }
    if (!form.token) {
      setFormError('This password reset link is invalid or expired. Request a new one.')
      return
    }
    if (Object.keys(next).length) return

    setBusy(true)
    try {
      const { data } = await resetPasswordRequest(form)
      saveSession(data)
      try {
        await refreshProfileFromServer()
      } catch {
        clearSession()
        setFormError('Your password was changed, but automatic sign-in failed. Please sign in with your new password.')
        return
      }
      navigate('/app', { replace: true })
    } catch (err) {
      const result = errorsFrom(err)
      setErrors(result.fields)
      setFormError(result.fields.token || result.form)
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <div className="rise">
          <p className="text-sm font-semibold text-gold">Account recovery</p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Invalid reset link</h2>
          <p className="mt-1 text-xs text-ink/90">Request a new password reset link and open it from your email.</p>
        </div>
        <Link to="/forgot-password" className="mt-6 inline-flex w-full justify-center rounded-full bg-gold px-5 py-3 text-sm font-bold text-black transition hover:brightness-110">Request a new link</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="rise">
        <p className="text-sm font-semibold text-gold">Account recovery</p>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Choose a new password</h2>
        <p className="mt-1 text-xs text-ink/90">Choose a new password for your AIVO account.</p>
      </div>

      <form onSubmit={submit} noValidate className="rise mt-6 space-y-5" style={{ animationDelay: '60ms' }}>
        <TextField label="Email" type="email" name="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <div className="space-y-2.5">
          <TextField label="New password" type="password" name="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
          <PasswordStrength password={form.password} />
        </div>
        <TextField label="Confirm new password" type="password" name="password_confirmation" autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} error={errors.password_confirmation} />

        {formError && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</p>}

        <Button type="submit" loading={busy}>Change password</Button>
      </form>

      <p className="mt-6 text-center text-sm">
        Need a new link? <Link to="/forgot-password" className="font-bold text-gold hover:underline">Request another</Link>
      </p>
    </AuthLayout>
  )
}
