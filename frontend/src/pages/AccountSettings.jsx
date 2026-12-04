import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { KeyRound, Loader2, Save, UserRound } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useAccountData } from '../hooks/useAccountData'
import { useToast } from '../components/Toast'

export default function AccountSettings() {
  const { user, updateProfile, changePassword, logout } = useAuth()
  const { flushData } = useAccountData()
  const location = useLocation()
  const toast = useToast()
  const [name, setName] = useState(user?.name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [error, setError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />

  const saveProfile = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await updateProfile(name)
      toast.success('Account settings saved')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.')
      return
    }
    setPasswordBusy(true)
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated')
    } catch (requestError) {
      setPasswordError(requestError.message)
    } finally {
      setPasswordBusy(false)
    }
  }

  const signOut = async () => {
    try {
      await flushData()
      await logout()
      toast.success('You have signed out')
    } catch (requestError) {
      toast.error('Could not sign out', { description: requestError.message })
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-28 sm:px-6">
      <div className="mb-8">
        <p className="text-sm font-medium text-brand-400">Your CineMatch account</p>
        <h1 className="mt-2 text-4xl font-bold text-primary">Settings</h1>
        <p className="mt-2 text-secondary">Manage your profile and account security.</p>
      </div>

      <section className="mb-5 rounded-2xl border border-white/10 bg-panel/70 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <UserRound className="h-5 w-5 text-brand-400" aria-hidden />
          <h2 className="text-lg font-semibold text-primary">Profile</h2>
        </div>
        <form className="space-y-4" onSubmit={saveProfile}>
          <label className="block text-sm font-medium text-secondary">
            Name
            <input className="field mt-1.5 w-full" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
          </label>
          <label className="block text-sm font-medium text-secondary">
            Email
            <input className="field mt-1.5 w-full opacity-70" value={user.email} readOnly />
          </label>
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy || name.trim() === user.name}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save profile
          </button>
        </form>
      </section>

      {user.has_password ? (
        <section className="rounded-2xl border border-white/10 bg-panel/70 p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-brand-400" aria-hidden />
            <h2 className="text-lg font-semibold text-primary">Change password</h2>
          </div>
          <form className="space-y-4" onSubmit={savePassword}>
            <label className="block text-sm font-medium text-secondary">
              Current password
              <input className="field mt-1.5 w-full" type="password" autoComplete="current-password" maxLength={128} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
            </label>
            <label className="block text-sm font-medium text-secondary">
              New password
              <input className="field mt-1.5 w-full" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
            </label>
            <label className="block text-sm font-medium text-secondary">
              Confirm new password
              <input className="field mt-1.5 w-full" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            </label>
            {passwordError && <p className="text-sm text-red-300" role="alert">{passwordError}</p>}
            <button className="btn btn-secondary" type="submit" disabled={passwordBusy}>
              {passwordBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Update password
            </button>
          </form>
        </section>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-panel/70 p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-brand-400" aria-hidden />
            <h2 className="text-lg font-semibold text-primary">Sign-in method</h2>
          </div>
          <p className="text-sm text-secondary">You use Google to sign in. Your password is managed by Google.</p>
        </section>
      )}

      <button className="btn btn-ghost mt-6 text-red-300 hover:bg-red-500/10" onClick={signOut}>Sign out</button>
    </div>
  )
}
