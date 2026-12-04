import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { authApi } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const newlyRegisteredUser = useRef(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    authApi.me()
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser)
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) {
          setUser(null)
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [attempt])

  const login = useCallback(async (credentials) => {
    setError(null)
    const result = await authApi.login(credentials)
    newlyRegisteredUser.current = null
    setUser(result.user)
    return result.user
  }, [])

  const loginWithGoogle = useCallback(async (credential) => {
    setError(null)
    const result = await authApi.googleLogin(credential)
    newlyRegisteredUser.current = result.is_new ? result.user.id : null
    setUser(result.user)
    return result.user
  }, [])

  const register = useCallback(async (details) => {
    setError(null)
    const result = await authApi.register(details)
    newlyRegisteredUser.current = result.user.id
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    newlyRegisteredUser.current = null
    setUser(null)
    setError(null)
  }, [])

  const updateProfile = useCallback(async (name) => {
    const result = await authApi.updateProfile(name)
    setUser(result.user)
    return result.user
  }, [])

  const changePassword = useCallback((passwords) => authApi.changePassword(passwords), [])
  const retryAuth = useCallback(() => setAttempt((value) => value + 1), [])
  const clearAuthError = useCallback(() => setError(null), [])
  const isNewRegistration = useCallback((userId) => newlyRegisteredUser.current === userId, [])
  const completeRegistration = useCallback((userId) => {
    if (newlyRegisteredUser.current === userId) newlyRegisteredUser.current = null
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    error,
    login,
    loginWithGoogle,
    register,
    logout,
    updateProfile,
    changePassword,
    retryAuth,
    clearAuthError,
    isNewRegistration,
    completeRegistration,
  }), [
    user, loading, error, login, loginWithGoogle, register, logout, updateProfile, changePassword,
    retryAuth, clearAuthError, isNewRegistration, completeRegistration,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
