import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Clapperboard, Menu, Search, UserRound, X, Sparkles, Heart, Brain, Film, Settings, LogOut } from 'lucide-react'
import { useWatchlist } from '../hooks/useWatchlist'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../hooks/useAuth'
import { useAccountData } from '../hooks/useAccountData'
import { useToast } from './Toast'

const links = [
  ['/', 'Home', Film],
  ['/explore', 'Explore', Search],
  ['/vibe-search', 'Vibe Check', Brain],
  ['/hidden-gems', 'Hidden Gems', Heart],
  ['/compare', 'Face-off', Sparkles],
  ['/recommendations', 'AI Picks', Brain],
  ['/history', 'History', Film],
  ['/watchlist', 'Watchlist', Heart],
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [accountMenu, setAccountMenu] = useState(false)
  const accountMenuRef = useRef(null)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const { items } = useWatchlist()
  const { theme, setTheme, themes } = useTheme()
  const { user, logout } = useAuth()
  const { flushData } = useAccountData()
  const toast = useToast()

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 24)
    h()
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  useEffect(() => {
    setAccountMenu(false)
  }, [pathname])

  useEffect(() => {
    if (!accountMenu) return undefined
    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenu(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setAccountMenu(false)
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenu])

  const handleSignOut = async () => {
    try {
      await flushData()
      await logout()
      setAccountMenu(false)
      toast.success('You have signed out')
    } catch (error) {
      toast.error('Could not sign out', { description: error.message })
    }
  }

  const themeIcons = {
    purple: Sparkles,
    pink: Heart,
    orange: Film,
    green: Brain,
    cyan: Search,
  }

  const CurrentThemeIcon = themeIcons[theme] || Sparkles

  return (
    <header className={`fixed inset-x-0 top-0 z-[300] transition-all duration-300 ${scrolled || menu || search ? 'bg-surface-900/80 backdrop-blur-2xl border-b border-white/5' : 'bg-gradient-to-b from-surface-900/70 to-transparent backdrop-blur-[2px]'}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-2 text-display text-2xl" aria-label="CineMatch AI Home">
          <Clapperboard className="h-6 w-6" style={{ color: 'var(--brand-500)' }} aria-hidden />
          <span className="text-primary">CineMatch</span><span className="text-gradient-brand">AI</span>
        </Link>

        {/* Desktop Navigation */}
        <ul className="hidden items-center gap-1 md:flex" role="menubar">
          {links.map(([to, label, Icon]) => {
            const isActive = pathname === to || (to !== '/' && pathname.startsWith(`${to}/`))
            return (
              <li key={to} role="none">
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={`
                  relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
                  ${isActive
                    ? 'text-primary bg-brand-500/10'
                    : 'text-secondary hover:text-primary hover:bg-white/5'}
                `}
                  role="menuitem"
                  aria-current={to === '/' ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{label}</span>
                  {to === '/watchlist' && items.length > 0 && (
                    <motion.span
                      layoutId="watchlist-count"
                      className="ml-1 rounded-full bg-pop-orange/20 px-1.5 text-[10px] font-bold"
                      style={{ color: 'var(--pop-orange)' }}
                    >
                      {items.length}
                    </motion.span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-glow"
                      className="absolute bottom-0 left-3 right-3 h-0.5 rounded"
                      style={{ background: 'var(--brand-500)', boxShadow: '0 0 12px var(--brand-500)' }}
                    />
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {/* Mood button */}
          <button
            onClick={() => window.dispatchEvent(new Event('cinematch:open-mood'))}
            aria-label="Choose your mood"
            title="Mood match"
            className="relative grid h-11 w-11 place-items-center rounded-full text-brand-400 hover:bg-white/5 transition-colors group"
          >
            <Sparkles className="h-5 w-5 transition-transform group-hover:rotate-12" />
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-pop-pink/20 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden />
          </button>

          {/* Theme switcher */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => {
                const currentIndex = themes.indexOf(theme)
                const nextIndex = (currentIndex + 1) % themes.length
                setTheme(themes[nextIndex])
              }}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/5 transition-colors"
              aria-label={`Current theme: ${theme}. Click to cycle themes.`}
              title={`Theme: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`}
            >
              <CurrentThemeIcon className="h-5 w-5 text-brand-400" />
            </button>
          </div>

          {/* Search */}
          <button
            onClick={() => setSearch((s) => !s)}
            aria-label="Search movies"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/5 transition-colors"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* Account menu */}
          <div className="relative" ref={accountMenuRef}>
            <button
              type="button"
              onClick={() => setAccountMenu((open) => !open)}
              className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-pop-pink text-primary"
              aria-label={user ? `Account menu for ${user.name}` : 'Sign in or create an account'}
              aria-haspopup="menu"
              aria-expanded={accountMenu}
              title={user ? user.name : 'Account'}
            >
              {user?.name ? <span className="font-semibold">{user.name.charAt(0).toUpperCase()}</span> : <UserRound className="h-5 w-5" />}
            </button>
            <AnimatePresence>
              {accountMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  className="absolute right-0 top-12 z-[320] w-64 overflow-hidden rounded-2xl border border-white/10 bg-surface-900 p-2 shadow-2xl"
                  role="menu"
                  aria-label="Account options"
                >
                  {user ? (
                    <>
                      <div className="border-b border-white/10 px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-primary">{user.name}</p>
                        <p className="truncate text-xs text-secondary">{user.email}</p>
                      </div>
                      <Link
                        to="/settings"
                        role="menuitem"
                        onClick={() => setAccountMenu(false)}
                        className="mt-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-secondary hover:bg-white/5 hover:text-primary"
                      >
                        <Settings className="h-4 w-4" /> Settings
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-red-300 hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="px-3 py-2 text-sm text-secondary">Save your movie picks across sessions.</p>
                      <Link
                        to="/login"
                        role="menuitem"
                        onClick={() => setAccountMenu(false)}
                        className="flex min-h-11 items-center rounded-xl bg-brand-500/15 px-3 text-sm font-semibold text-brand-300 hover:bg-brand-500/25"
                      >
                        Sign in / Create account
                      </Link>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile menu */}
          <button
            onClick={() => setMenu((m) => !m)}
            aria-label="Menu"
            aria-expanded={menu}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/5 transition-colors md:hidden"
          >
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Movie Search */}
      <AnimatePresence>
        {search && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-visible"
          >
            <div className="mx-auto max-w-2xl px-4 pb-4">
              <SearchBar autoFocus onSelect={(m) => { nav(`/movie/${m.id}`); setSearch(false) }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 pb-4 md:hidden border-t border-white/5"
          >
            <div className="py-2 flex flex-wrap gap-2 justify-center" role="group" aria-label="Theme selector">
              {themes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    theme === t
                      ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                      : 'text-secondary hover:text-primary hover:bg-white/5'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            <motion.ul
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid gap-1"
              role="menu"
            >
              {links.map(([to, label, Icon]) => (
                <li key={to} role="none">
                  <NavLink
                    to={to}
                    end={to === '/'}
                    onClick={() => setMenu(false)}
                    className={({ isActive }) => `
                      flex min-h-[44px] items-center gap-3 rounded-xl px-4 text-sm font-medium
                      ${isActive
                        ? 'bg-brand-500/10 text-primary'
                        : 'text-secondary'}
                    `}
                    role="menuitem"
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden />
                    {label}
                    {to === '/watchlist' && items.length > 0 && (
                      <span className="ml-auto rounded-full bg-pop-orange/20 px-2 text-[10px] font-bold" style={{ color: 'var(--pop-orange)' }}>
                        {items.length}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/* SearchBar imported separately to avoid circular dependency */
import SearchBar from './SearchBar'