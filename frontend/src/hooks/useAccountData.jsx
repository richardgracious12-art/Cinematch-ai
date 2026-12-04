import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { authApi } from '../services/api'
import { useAuth } from './useAuth'

const STORAGE_KEYS = {
  watchlist: 'cinematch.watchlist.v1',
  history: 'cinematch.watch-history.v1',
  answers: 'cinematch.watched-answers.v1',
  feedback: 'cinematch.feedback.v1',
}

const EMPTY_DATA = { watchlist: [], history: [], answers: {}, feedback: {} }
const AccountDataContext = createContext(null)

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch {
    return fallback
  }
}

function readGuestData() {
  const data = {
    watchlist: readStorage(STORAGE_KEYS.watchlist, []),
    history: readStorage(STORAGE_KEYS.history, []),
    answers: readStorage(STORAGE_KEYS.answers, {}),
    feedback: readStorage(STORAGE_KEYS.feedback, {}),
  }
  return {
    watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
    history: Array.isArray(data.history) ? data.history : [],
    answers: data.answers && typeof data.answers === 'object' && !Array.isArray(data.answers) ? data.answers : {},
    feedback: data.feedback && typeof data.feedback === 'object' && !Array.isArray(data.feedback) ? data.feedback : {},
  }
}

function writeGuestData(data) {
  Object.entries(STORAGE_KEYS).forEach(([field, key]) => {
    localStorage.setItem(key, JSON.stringify(data[field]))
  })
}

function clearGuestData() {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key))
}

function hasGuestData(data) {
  return data.watchlist.length > 0
    || data.history.length > 0
    || Object.keys(data.answers).length > 0
    || Object.keys(data.feedback).length > 0
}

function normalizeData(data) {
  return {
    watchlist: Array.isArray(data?.watchlist) ? data.watchlist : [],
    history: Array.isArray(data?.history) ? data.history : [],
    answers: data?.answers && typeof data.answers === 'object' && !Array.isArray(data.answers) ? data.answers : {},
    feedback: data?.feedback && typeof data.feedback === 'object' && !Array.isArray(data.feedback) ? data.feedback : {},
  }
}

export function AccountDataProvider({ children }) {
  const {
    user,
    loading: authLoading,
    isNewRegistration,
    completeRegistration,
  } = useAuth()
  const ownerId = user?.id || null
  const ownerRef = useRef(ownerId)
  ownerRef.current = ownerId
  const [data, setData] = useState(EMPTY_DATA)
  const [loadedOwner, setLoadedOwner] = useState(undefined)
  const [loadFailure, setLoadFailure] = useState(null)
  const [syncFailure, setSyncFailure] = useState(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [syncAttempt, setSyncAttempt] = useState(0)
  const saveQueue = useRef(Promise.resolve())

  useEffect(() => {
    if (authLoading) return undefined
    let active = true
    setLoadFailure(null)

    const load = async () => {
      let nextData
      if (user) {
        const remote = await authApi.data()
        nextData = normalizeData(remote.data)
        if (isNewRegistration(user.id)) {
          if (remote.is_new) {
            const guestData = readGuestData()
            if (hasGuestData(guestData)) {
              await authApi.saveData({ ...guestData, account_id: user.id })
              nextData = guestData
            }
          }
          clearGuestData()
          completeRegistration(user.id)
        }
      } else {
        nextData = readGuestData()
      }

      if (active) {
        setData(nextData)
        setLoadedOwner(ownerId)
      }
    }

    load().catch((error) => {
      if (active) setLoadFailure({ ownerId, message: error.message })
    })

    return () => { active = false }
  }, [
    authLoading, user, ownerId, loadAttempt, isNewRegistration, completeRegistration,
  ])

  const ready = !authLoading && loadedOwner === ownerId && loadFailure?.ownerId !== ownerId
  const loadError = loadFailure?.ownerId === ownerId ? loadFailure.message : null
  const syncError = syncFailure?.ownerId === ownerId ? syncFailure.message : null

  useEffect(() => {
    if (!ready) return undefined
    if (!user) {
      try {
        writeGuestData(data)
        setSyncFailure(null)
      } catch (error) {
        setSyncFailure({ ownerId: null, message: error.message })
      }
      return undefined
    }

    const accountId = user.id
    const payload = { ...data, account_id: accountId }
    const timer = setTimeout(() => {
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(() => authApi.saveData(payload))
        .then(() => {
          if (ownerRef.current === accountId) setSyncFailure(null)
        })
        .catch((error) => {
          if (ownerRef.current === accountId) setSyncFailure({ ownerId: accountId, message: error.message })
        })
    }, 350)

    return () => clearTimeout(timer)
  }, [data, ready, user, syncAttempt])

  const updateData = useCallback((field, updater) => {
    setData((current) => ({
      ...current,
      [field]: typeof updater === 'function' ? updater(current[field]) : updater,
    }))
  }, [])

  const retryLoad = useCallback(() => setLoadAttempt((value) => value + 1), [])
  const retrySync = useCallback(() => setSyncAttempt((value) => value + 1), [])
  const flushData = useCallback(async () => {
    if (!user) return
    if (!ready) throw new Error('Your saved data is still loading. Please try signing out again.')
    await saveQueue.current.catch(() => undefined)
    await authApi.saveData({ ...data, account_id: user.id })
    setSyncFailure(null)
  }, [data, ready, user])

  return (
    <AccountDataContext.Provider value={{
      data, updateData, ready, loadError, syncError, retryLoad, retrySync, flushData,
    }}>
      {children}
    </AccountDataContext.Provider>
  )
}

export function useAccountData() {
  const context = useContext(AccountDataContext)
  if (!context) throw new Error('useAccountData must be used within AccountDataProvider')
  return context
}
