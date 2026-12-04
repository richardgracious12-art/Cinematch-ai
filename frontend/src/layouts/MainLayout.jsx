import { AnimatePresence, motion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from '../components/Navbar'
import MoodCheckIn from '../components/MoodCheckIn'
import Footer from '../components/Footer'
import BottomTabs from '../components/BottomTabs'
import { ToastProvider } from '../components/Toast'
import { useAccountData } from '../hooks/useAccountData'
import { useAuth } from '../hooks/useAuth'

export default function MainLayout() {
  const { pathname } = useLocation()
  const { ready, loadError, retryLoad, syncError, retrySync } = useAccountData()
  const { error: authError, retryAuth } = useAuth()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface-900 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-white/10 bg-panel/70 p-6">
          {loadError ? (
            <>
              <h1 className="text-lg font-semibold text-primary">Could not load saved data</h1>
              <p className="mt-2 text-sm text-secondary" role="alert">{loadError}</p>
              <button className="btn btn-primary mt-5" onClick={retryLoad}>Try again</button>
            </>
          ) : (
            <p className="text-sm text-secondary" role="status">Loading your CineMatch account…</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col" style={{ background: 'var(--surface-900)' }}>
        <Navbar />
        {(authError || syncError) && (
          <div className="fixed right-4 top-20 z-[600] max-w-md rounded-xl border border-pop-orange/30 bg-surface-900/95 p-3 text-sm text-primary shadow-xl" role="alert">
            {authError && (
              <div>
                <p>Could not check your account session: {authError}</p>
                <button className="mt-2 text-xs font-semibold text-brand-300" onClick={retryAuth}>Retry account check</button>
              </div>
            )}
            {syncError && (
              <div className={authError ? 'mt-3 border-t border-white/10 pt-3' : ''}>
                <p>Could not save your data: {syncError}</p>
                <button className="mt-2 text-xs font-semibold text-brand-300" onClick={retrySync}>Retry save</button>
              </div>
            )}
          </div>
        )}
        <MoodCheckIn />
        <AnimatePresence mode="wait">
          <motion.main key={pathname} className="flex-1 pb-20 md:pb-0" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Outlet />
          </motion.main>
        </AnimatePresence>
        <Footer />
        <BottomTabs />
      </div>
    </ToastProvider>
  )
}