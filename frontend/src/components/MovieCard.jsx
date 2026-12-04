import { useRef, useState, useCallback, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bookmark, BookmarkCheck, Eye, Star, ThumbsUp, ThumbsDown, CheckCircle2,
  Play, Share2, Film, TrendingUp, Gem, Zap, Heart, X
} from 'lucide-react'
import Poster from './Poster'
import TrailerModal from './TrailerModal'
import { getMedia } from '../services/api'
import { useWatchlist } from '../hooks/useWatchlist'
import { useMovieFeedback } from '../hooks/useMovieFeedback'
import { useWatchHistory } from '../hooks/useWatchHistory'
import { useToast } from './Toast'

// Badge types based on movie data
function getBadges(movie) {
  const badges = []
  const currentYear = new Date().getFullYear()

  if (movie.popularity && movie.popularity > 200) badges.push({ type: 'trending', label: '🔥 Trending', icon: TrendingUp })
  if (movie.year === currentYear) badges.push({ type: 'new', label: '🆕 New', icon: Zap })
  if (movie.rating >= 8.5 && movie.votes > 10000) badges.push({ type: 'masterpiece', label: '💎 Masterpiece', icon: Gem })
  if (movie.popularity && movie.popularity < 30 && movie.rating >= 7.5) badges.push({ type: 'hidden', label: '💎 Hidden Gem', icon: Gem })
  if (movie.genres.includes('Animation') && movie.rating >= 8) badges.push({ type: 'animation', label: '✨ Animated Gem', icon: Film })
  return badges
}

function Badge({ type, label, icon: Icon }) {
  const styles = {
    trending: 'bg-pop-orange/20 text-pop-orange border-pop-orange/30',
    new: 'bg-brand-500/20 text-brand-400 border-brand-500/30',
    masterpiece: 'bg-pop-pink/20 text-pop-pink border-pop-pink/30',
    hidden: 'bg-pop-green/20 text-pop-green border-pop-green/30',
    animation: 'bg-pop-cyan/20 text-pop-cyan border-pop-cyan/30',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border ${styles[type] || styles.trending}`}>
      <Icon className="h-3 w-3" />
      <span>{label}</span>
    </span>
  )
}
export default function MovieCard({ movie, badge: propBadge, onQuickAction }) {
  const nav = useNavigate()
  const { has, toggle } = useWatchlist()
  const { feedbackFor, setFeedback } = useMovieFeedback()
  const { markWatched } = useWatchHistory()
  const toast = useToast()

  const saved = has(movie.id)
  const feedback = feedbackFor(movie.id)
  const badges = getBadges(movie)
  const customBadge = typeof propBadge === 'function' ? propBadge(movie) : propBadge
  const displayBadge = customBadge ? { type: 'custom', label: customBadge } : badges[0]

  // Swipe state
  const [swipeX, setSwipeX] = useState(0)
  const [swipeDir, setSwipeDir] = useState(null)
  const [showActions, setShowActions] = useState(false)
  const [trailerPlaying, setTrailerPlaying] = useState(false)
  const [trailerMedia, setTrailerMedia] = useState(null)
  const cardRef = useRef(null)
  const startXRef = useRef(0)

  // Touch handlers for swipe
  const handleTouchStart = useCallback((e) => {
    startXRef.current = e.touches[0].clientX
    setShowActions(false)
  }, [])

  const handleTouchMove = useCallback((e) => {
    const deltaX = e.touches[0].clientX - startXRef.current
    if (Math.abs(deltaX) > 10) {
      e.preventDefault()
      setSwipeX(deltaX)
      setSwipeDir(deltaX > 0 ? 'right' : 'left')
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    if (Math.abs(swipeX) > 100) {
      // Trigger action
      if (swipeDir === 'right') {
        // Swipe right = add to watchlist
        if (!saved) toggle(movie)
        // Haptic feedback simulation
        if (navigator.vibrate) navigator.vibrate(10)
      } else {
        // Swipe left = not interested
        setFeedback(movie, 'dislike')
        if (navigator.vibrate) navigator.vibrate([10, 5, 10])
      }
      setShowActions(true)
      setTimeout(() => setShowActions(false), 2000)
    }
    setSwipeX(0)
    setSwipeDir(null)
  }, [swipeX, swipeDir, saved, movie, toggle, setFeedback])

  // Mouse handlers for desktop drag preview
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return
    startXRef.current = e.clientX
    const handleMouseMove = (me) => {
      const deltaX = me.clientX - startXRef.current
      if (Math.abs(deltaX) > 20) {
        setSwipeX(Math.max(-80, Math.min(80, deltaX)))
        setSwipeDir(deltaX > 0 ? 'right' : 'left')
      }
    }
    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      if (Math.abs(swipeX) > 60) {
        if (swipeDir === 'right' && !saved) toggle(movie)
        else if (swipeDir === 'left') setFeedback(movie, 'dislike')
        setShowActions(true)
        setTimeout(() => setShowActions(false), 2000)
      }
      setSwipeX(0)
      setSwipeDir(null)
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
  }, [swipeX, swipeDir, saved, movie, toggle, setFeedback])

  const submitFeedback = useCallback((value) => {
    setFeedback(movie, value)
    if (value === 'watched') markWatched(movie, true)
  }, [movie, setFeedback, markWatched])

  const handleToggleWatchlist = useCallback(() => {
    if (onQuickAction) onQuickAction('watchlist', movie)
    else toggle(movie)
  }, [movie, onQuickAction, toggle])

  // Trailer preview (mock - would need actual trailer data)
  const handleTrailerClick = useCallback(async (e) => {
    e.stopPropagation()
    e.preventDefault()
    setTrailerPlaying(true)
    setTrailerMedia({ loading: true })
    try {
      setTrailerMedia(await getMedia(movie.id))
    } catch (error) {
      setTrailerMedia({ configured: true, error: error.message })
    }
  }, [movie])

  // Quick action menu
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleShare = useCallback(async () => {
    if (onQuickAction) {
      onQuickAction('share', movie)
      setShowMenu(false)
      return
    }
    try {
      if (navigator.share) {
        await navigator.share({
          title: movie.title,
          text: `Check out ${movie.title} (${movie.year}) on CineMatch AI`,
          url: window.location.origin + `/movie/${movie.id}`,
        })
        toast.success('Shared!', { description: `${movie.title} shared successfully` })
      } else {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.')
        await navigator.clipboard.writeText(`${movie.title} (${movie.year}) - ${window.location.origin}/movie/${movie.id}`)
        toast.success('Link copied', { description: `${movie.title} share link copied to clipboard` })
      }
    } catch (e) {
      if (e.name !== 'AbortError') toast.error('Could not share movie', { description: e.message })
    }
    setShowMenu(false)
  }, [movie, onQuickAction, toast])

  const cardStyle = {
    transform: `translateX(${swipeX}px) rotate(${swipeX * 0.02}deg)`,
    transition: swipeX !== 0 ? 'none' : 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
  }

  const swipeIndicatorStyle = (direction) => ({
    opacity: Math.min(1, Math.abs(swipeX) / 80),
    transform: `translateX(${direction === 'right' ? -20 : 20}px)`,
  })

  return (
    <>
    <motion.article
      ref={cardRef}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.03, y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      style={cardStyle}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseLeave={() => { setSwipeX(0); setSwipeDir(null) }}
      className="group relative aspect-[2/3] overflow-hidden rounded-2xl bg-surface-800 ring-1 ring-white/5 transition-all duration-300 hover:ring-brand-500/30 hover:shadow-[0_0_0_1px_var(--brand-500),0_20px_50px_-12px_rgba(124,64,255,0.3)] focus-within:ring-2 focus-within:ring-brand-500"
      role="article"
      aria-label={`${movie.title} (${movie.year}) - ${movie.rating} stars`}
    >
      {/* Swipe indicators */}
      <AnimatePresence>
        {swipeDir === 'right' && (
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-pop-green/20 text-pop-green text-xs font-bold border border-pop-green/30 backdrop-blur"
            style={swipeIndicatorStyle('right')}
          >
            <Bookmark className="h-3.5 w-3.5" /> Add to Watchlist
          </motion.div>
        )}
        {swipeDir === 'left' && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/30 backdrop-blur"
            style={swipeIndicatorStyle('left')}
          >
            Not Interested <X className="h-3.5 w-3.5" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Poster */}
      <div className="h-full w-full relative overflow-hidden">
        <Poster movie={movie} />
        {/* Trailer play button on hover */}
        <motion.button
          onClick={handleTrailerClick}
          className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-colors duration-300"
          aria-label={`Watch trailer for ${movie.title}`}
          whileTap={{ scale: 0.9 }}
        >
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25, delay: 0.1 }}
            className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center text-surface-900 shadow-xl group-hover:scale-110 transition-transform"
          >
            <Play className="h-7 w-7 ml-1" />
          </motion.div>
        </motion.button>

        {/* Badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1.5 z-10">
          {displayBadge && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              {displayBadge.type === 'custom' ? (
                <span className="rounded-full bg-brand-500/20 text-brand-400 px-2.5 py-1 text-xs font-bold border border-brand-500/30">
                  {displayBadge.label}
                </span>
              ) : (
                <Badge type={displayBadge.type} label={displayBadge.label} icon={displayBadge.icon} />
              )}
            </motion.span>
          )}
          {badges.slice(1, 2).map((b) => (
            <motion.span
              key={b.type}
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25, delay: 0.1 }}
            >
              <Badge type={b.type} label={b.label} icon={b.icon} />
            </motion.span>
          ))}
        </div>

        {/* Quick actions menu button */}
        <div className="absolute right-2 top-2 z-10">
          <motion.button
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu) }}
            className="grid h-9 w-9 place-items-center rounded-full bg-surface-900/80 backdrop-blur text-secondary hover:text-primary hover:bg-surface-900 transition-colors"
            aria-label="More options"
            whileTap={{ scale: 0.9 }}
          >
            <Film className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Watched indicator */}
        {feedback === 'watched' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute right-2 bottom-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-pop-green/20 text-pop-green border border-pop-green/30 backdrop-blur"
          >
            <CheckCircle2 className="h-4 w-4" />
          </motion.div>
        )}
      </div>

      {/* Quick Actions Menu */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            className="absolute right-2 top-10 z-20 w-48 rounded-2xl bg-surface-800 border border-white/10 shadow-xl overflow-hidden"
            role="menu"
          >
            <button
              onClick={() => { handleToggleWatchlist(); setShowMenu(false) }}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left text-primary hover:bg-white/5 transition-colors"
              role="menuitem"
            >
              {saved ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-pop-orange" />
                  <span>Remove from Watchlist</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  <span>Add to Watchlist</span>
                </>
              )}
            </button>
            <button
              onClick={handleShare}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left text-primary hover:bg-white/5 transition-colors"
              role="menuitem"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
            <button
              onClick={() => { nav(`/movie/${movie.id}`); setShowMenu(false) }}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left text-primary hover:bg-white/5 transition-colors"
              role="menuitem"
            >
              <Eye className="h-4 w-4" />
              <span>View Details</span>
            </button>
            <hr className="my-1 border-white/5" />
            <button
              onClick={() => { submitFeedback('like'); setShowMenu(false) }}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left ${feedback === 'like' ? 'text-pop-green' : 'text-primary hover:bg-white/5'}`}
              role="menuitem"
            >
              <ThumbsUp className="h-4 w-4" />
              <span>Like</span>
            </button>
            <button
              onClick={() => { submitFeedback('dislike'); setShowMenu(false) }}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left ${feedback === 'dislike' ? 'text-red-400' : 'text-primary hover:bg-white/5'}`}
              role="menuitem"
            >
              <ThumbsDown className="h-4 w-4" />
              <span>Not Interested</span>
            </button>
            <button
              onClick={() => { submitFeedback('watched'); setShowMenu(false) }}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-sm text-left ${feedback === 'watched' ? 'text-pop-green' : 'text-primary hover:bg-white/5'}`}
              role="menuitem"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark as Watched</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content Overlay */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-surface-900 via-surface-900/90 to-transparent p-3 pt-20">
        <Link to={`/movie/${movie.id}`} className="absolute inset-0 -z-10 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:rounded-2xl" aria-label={`${movie.title} details`} />

        <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-primary group-hover:text-brand-400 transition-colors">{movie.title}</h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-secondary">
          <span className="font-mono">{movie.year ?? '—'}</span>
          <span className="flex items-center gap-1" style={{ color: 'var(--pop-orange)' }}>
            <Star className="h-3 w-3 fill-current" />{movie.rating}
          </span>
          {movie.runtime && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5">
              <span className="text-[10px]">{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
            </span>
          )}
          <span className="truncate max-w-[80px]">{movie.genres[0]}</span>
        </div>

        {/* Quick actions bar - expanded on hover/focus */}
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, height: 0, y: 10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="grid max-h-0 gap-2 overflow-hidden opacity-0 transition-all duration-300 group-hover:mt-3 group-hover:max-h-96 group-hover:opacity-100 group-focus-within:mt-3 group-focus-within:max-h-96 group-focus-within:opacity-100"
          >
            <p className="line-clamp-3 text-xs text-secondary/80">{movie.overview || 'No overview available.'}</p>

            <Link to={`/movie/${movie.id}`} className="btn btn-primary !min-h-[36px] !py-1.5 text-xs justify-center">
              <Eye className="h-3.5 w-3.5" /> View Details
            </Link>

            <button
              onClick={handleToggleWatchlist}
              className="btn btn-secondary !min-h-[36px] !py-1.5 text-xs justify-center"
            >
              {saved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5 text-pop-orange" />
                  In Watchlist
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  Add to Watchlist
                </>
              )}
            </button>

            <div className="grid grid-cols-3 gap-1">
              <button
                title="Like this movie"
                aria-pressed={feedback === 'like'}
                onClick={() => submitFeedback('like')}
                className={`btn !min-h-[34px] !rounded-lg !px-2 !py-1 text-[10px] font-medium transition-all ${
                  feedback === 'like'
                    ? 'bg-pop-green/20 text-pop-green border border-pop-green/30'
                    : 'btn-ghost'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
              </button>
              <button
                title="Not interested"
                aria-pressed={feedback === 'dislike'}
                onClick={() => submitFeedback('dislike')}
                className={`btn !min-h-[34px] !rounded-lg !px-2 !py-1 text-[10px] font-medium transition-all ${
                  feedback === 'dislike'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'btn-ghost'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
              </button>
              <button
                title="Mark as already watched"
                aria-pressed={feedback === 'watched'}
                onClick={() => submitFeedback('watched')}
                className={`btn !min-h-[34px] !rounded-lg !px-2 !py-1 text-[10px] font-medium transition-all ${
                  feedback === 'watched'
                    ? 'bg-pop-green/20 text-pop-green border border-pop-green/30'
                    : 'btn-ghost'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

    </motion.article>
    <TrailerModal
      open={trailerPlaying}
      onClose={() => setTrailerPlaying(false)}
      youtubeKey={trailerMedia?.trailer}
      title={movie.title}
      configured={trailerMedia?.configured}
      loading={trailerMedia?.loading}
      error={trailerMedia?.error}
    />
    </>
  )
}
