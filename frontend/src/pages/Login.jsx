import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { Clapperboard, Loader2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ''

export default function Login() {
  const { user, login, loginWithGoogle, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  if (user) return <Navigate to="/settings" replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register({ name, email, password })
      else await login({ email, password })
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleSuccess = async ({ credential }) => {
    if (!credential) {
      setError('Google did not return a sign-in credential. Please try again.')
      return
    }

    setError('')
    setBusy(true)
    try {
      await loginWithGoogle(credential)
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-4 pb-16 pt-28 sm:px-6">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-panel/80 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/15 text-brand-400">
            <Clapperboard className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-primary">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
            <p className="mt-1 text-sm text-secondary">Your movie life, saved in one place.</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-surface-900/70 p-1" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${!isRegister ? 'bg-brand-500/20 text-primary' : 'text-secondary'}`}
            onClick={() => { setMode('login'); setError('') }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${isRegister ? 'bg-brand-500/20 text-primary' : 'text-secondary'}`}
            onClick={() => { setMode('register'); setError('') }}
          >
            Create account
          </button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          {isRegister && (
            <label className="block text-sm font-medium text-secondary">
              Name
              <input
                className="field mt-1.5 w-full"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
          )}
          <label className="block text-sm font-medium text-secondary">
            Email
            <input
              className="field mt-1.5 w-full"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium text-secondary">
            Password
            <input
              className="field mt-1.5 w-full"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={isRegister ? 10 : 1}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {isRegister && <span className="mt-1 block text-xs text-mist">Use at least 10 characters.</span>}
          </label>

          {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">{error}</p>}

          <button className="btn btn-primary w-full justify-center" type="submit" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-mist">
          <span className="h-px flex-1 bg-white/10" />
          <span>or continue with</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
        {googleClientId ? (
          <div className="flex justify-center">
            <GoogleOAuthProvider clientId={googleClientId}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google sign-in was not completed. Please try again.')}
                theme="outline"
                size="large"
                shape="rectangular"
                text="continue_with"
                width="320"
              />
            </GoogleOAuthProvider>
          </div>
        ) : (
          <p className="text-center text-xs text-mist" role="status">
            Google sign-in is unavailable in this deployment.
          </p>
        )}

        <p className="mt-5 text-xs leading-relaxed text-mist">
          {isRegister
            ? 'Your existing guest watchlist and viewing history on this device will be added to your new account.'
            : 'Your watchlist, viewing history and movie feedback stay private to your account.'}
        </p>
        <Link to="/" className="mt-5 inline-block text-sm text-brand-400 hover:text-brand-300">Continue browsing as a guest</Link>
      </section>
    </div>
  )
}
