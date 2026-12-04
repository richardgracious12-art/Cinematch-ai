import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Film, Search, Sparkles, Heart, Brain, MoreHorizontal } from 'lucide-react'
import { useWatchlist } from '../hooks/useWatchlist'

const tabs = [
  { path: '/', label: 'Home', icon: Film, exact: true },
  { path: '/explore', label: 'Explore', icon: Search },
  { path: '/vibe-search', label: 'Vibe Check', icon: Brain },
  { path: '/watchlist', label: 'Watchlist', icon: Heart },
]

const moreTabs = [
  { path: '/hidden-gems', label: 'Hidden Gems', icon: Sparkles },
  { path: '/surprise', label: 'Surprise Me', icon: Brain },
  { path: '/compare', label: 'Face-off', icon: Film },
  { path: '/history', label: 'History', icon: Sparkles },
  { path: '/recommendations', label: 'AI Picks', icon: Brain },
]

export default function BottomTabs() {
  const location = useLocation()
  const { items } = useWatchlist()
  const [showMore, setShowMore] = useState(false)

  const isActive = (path, exact = false) => {
    if (exact) return location.pathname === path
    return location.pathname.startsWith(path) && path !== '/'
  }

  return (
    <>
      {/* Bottom Tab Bar */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 right-0 z-[300] md:hidden bg-surface-900/95 backdrop-blur-2xl border-t border-white/5 safe-area-bottom"
      >
        <div className="grid grid-cols-5 h-16">
          {tabs.slice(0, 3).map((tab) => {
            const Icon = tab.icon
            const active = isActive(tab.path, tab.exact)
            return (
              <button
                key={tab.path}
                onClick={() => window.location.href = tab.path}
                className={`relative flex flex-col items-center justify-center gap-1 px-2 py-2 transition-colors ${
                  active
                    ? 'text-brand-400'
                    : 'text-secondary active:text-primary'
                }`}
                aria-current={active ? 'page' : undefined}
                aria-label={tab.label}
              >
                <Icon className={`h-5 w-5 transition-transform ${active ? 'scale-110' : ''}`} aria-hidden />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            )
          })}

          {/* Watchlist tab with badge */}
          <button
            onClick={() => window.location.href = '/watchlist'}
            className="relative flex flex-col items-center justify-center gap-1 px-2 py-2 transition-colors text-secondary active:text-primary"
            aria-label={`Watchlist${items.length > 0 ? ` (${items.length} items)` : ''}`}
          >
            <Heart className="h-5 w-5 transition-transform" aria-hidden />
            <span className="text-[10px] font-medium">Watchlist</span>
            {items.length > 0 && (
              <motion.span
                layoutId="bottom-watchlist-badge"
                className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-pop-orange text-[10px] font-bold flex items-center justify-center px-1.5"
                style={{ color: 'var(--surface-900)' }}
              >
                {items.length > 99 ? '99+' : items.length}
              </motion.span>
            )}
          </button>

          {/* More tab */}
          <button
            onClick={() => setShowMore(!showMore)}
            className="relative flex flex-col items-center justify-center gap-1 px-2 py-2 transition-colors text-secondary active:text-primary"
            aria-label="More options"
            aria-expanded={showMore}
          >
            <MoreHorizontal className="h-5 w-5 transition-transform" aria-hidden />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>

        {/* Active indicator */}
        <motion.div
          layoutId="bottom-tab-indicator"
          className="absolute bottom-[calc(100%_-2px)] left-0 h-0.5 rounded-t"
          style={{ width: '20%', background: 'var(--brand-500)', boxShadow: '0 0 12px var(--brand-500)' }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </motion.div>

      {/* More Sheet */}
      <AnimatePresence>
        {showMore && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] md:hidden"
            onClick={() => setShowMore(false)}
            role="dialog"
            aria-modal="true"
            aria-label="More options"
          >
            <motion.div
              onClick={e => e.stopPropagation()}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute bottom-16 left-0 right-0 bg-surface-800/95 backdrop-blur-2xl border-t border-white/5 rounded-t-3xl shadow-2xl p-4 safe-area-bottom"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-primary">More</h3>
                <button onClick={() => setShowMore(false)} className="p-2 rounded-lg hover:bg-white/5 transition-colors" aria-label="Close">
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {moreTabs.map((tab) => {
                  const Icon = tab.icon
                  const active = isActive(tab.path)
                  return (
                    <button
                      key={tab.path}
                      onClick={() => { window.location.href = tab.path; setShowMore(false) }}
                      className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${
                        active
                          ? 'bg-brand-500/15 text-brand-400'
                          : 'text-secondary hover:text-primary hover:bg-white/5'
                      }`}
                    >
                      <Icon className="h-6 w-6" aria-hidden />
                      <span className="text-xs font-medium text-center">{tab.label}</span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}