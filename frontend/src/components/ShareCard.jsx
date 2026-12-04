import { useRef, useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Film, Star, Calendar, MapPin, Share2, Download, X, Heart, Brain, Zap, Gem, Clock, CheckCircle2 } from 'lucide-react'
import Poster from './Poster'

// Share card types
export const SHARE_CARD_TYPES = {
  MOVIE: 'movie',
  MOOD: 'mood',
  WATCHLIST: 'watchlist',
  TASTE_PROFILE: 'taste-profile',
}

function getGenreColor(genre) {
  const colors = {
    Action: 'pop-orange',
    Adventure: 'pop-orange',
    Animation: 'pop-pink',
    Comedy: 'pop-orange',
    Crime: 'brand',
    Documentary: 'pop-cyan',
    Drama: 'brand',
    Family: 'pop-pink',
    Fantasy: 'pop-pink',
    History: 'pop-orange',
    Horror: 'pop-pink',
    Music: 'pop-pink',
    Mystery: 'brand',
    Romance: 'pop-pink',
    'Science Fiction': 'pop-cyan',
    'TV Movie': 'pop-cyan',
    Thriller: 'brand',
    War: 'pop-orange',
    Western: 'pop-orange',
  }
  return colors[genre] || 'brand'
}

export function MovieShareCard({ movie, onClose, onShare, onDownload, onError, className = '' }) {
  const cardRef = useRef(null)

  const handleShare = useCallback(async () => {
    if (!cardRef.current) return
    try {
      const canvas = await generateCardCanvas(cardRef.current)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Could not render the movie card.')
      const file = new File([blob], `cinematch-${movie.title.replace(/\s+/g, '-')}.png`, { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: movie.title, text: `Check out ${movie.title} on CineMatch AI` })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      onShare?.()
    } catch (e) {
      console.warn('Share failed:', e)
      onError?.(e)
    }
  }, [movie, onError, onShare])

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return
    try {
      const canvas = await generateCardCanvas(cardRef.current)
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `cinematch-${movie.title.replace(/\s+/g, '-')}.png`
      a.click()
      onDownload?.()
    } catch (e) {
      console.warn('Download failed:', e)
      onError?.(e)
    }
  }, [movie, onDownload, onError])

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -20 }}
      className={`relative rounded-3xl overflow-hidden ${className}`}
      style={{
        background: 'linear-gradient(135deg, var(--brand-900), var(--surface-800), var(--pop-pink)/20)',
        width: 'min(100%, calc((100dvh - 2rem) * 9 / 16))',
        maxWidth: 400,
        aspectRatio: '9 / 16',
      }}
      role="img"
      aria-label={`${movie.title} share card`}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-3 right-3 z-10 p-1.5 rounded-xl bg-surface-900/80 backdrop-blur text-secondary hover:text-primary hover:bg-surface-900 transition-colors"
        aria-label="Close share card"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Main content */}
      <div className="relative h-full w-full flex flex-col p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5" style={{ color: 'var(--brand-500)' }} />
            <span className="font-semibold text-primary">CineMatch AI</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 text-xs font-medium border border-brand-500/30">
            <Brain className="h-3 w-3" /> AI Pick
          </div>
        </div>

        {/* Poster & Title */}
        <div className="flex flex-col items-center text-center flex-1">
          <div className="mb-4 relative w-full max-w-[220px]">
            <Poster movie={movie} className="aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl" />
            {/* Rating badge */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-900/95 backdrop-blur shadow-lg border border-white/10"
            >
              <Star className="h-4 w-4 fill-current" style={{ color: 'var(--pop-orange)' }} />
              <span className="font-bold text-primary">{movie.rating}</span>
              <span className="text-xs text-secondary">/10</span>
            </motion.div>
          </div>

          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-display text-display-sm text-primary text-center px-2 line-clamp-2"
          >
            {movie.title}
          </motion.h2>

          {movie.tagline && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-2 italic text-secondary text-sm text-center line-clamp-1 px-2"
            >
              "{movie.tagline}"
            </motion.p>
          )}

          {/* Meta */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-secondary"
          >
            {movie.year && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {movie.year}
              </span>
            )}
            {movie.runtime && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
              </span>
            )}
            {movie.genres[0] && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5">
                {movie.genres[0]}
              </span>
            )}
          </motion.div>

          {/* Genres */}
          {movie.genres.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mt-3 flex flex-wrap items-center justify-center gap-1.5"
            >
              {movie.genres.slice(0, 5).map((genre) => (
                <span
                  key={genre}
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium border"
                  style={{
                    background: `var(--${getGenreColor(genre)}-500)/15`,
                    color: `var(--${getGenreColor(genre)}-400)`,
                    borderColor: `var(--${getGenreColor(genre)}-500)/30`,
                  }}
                >
                  {genre}
                </span>
              ))}
            </motion.div>
          )}

          {/* Overview snippet */}
          {movie.overview && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-4 text-xs text-secondary/80 text-center line-clamp-3 px-2"
            >
              {movie.overview.slice(0, 150)}{movie.overview.length > 150 ? '...' : ''}
            </motion.p>
          )}
        </div>

        {/* Footer actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-auto pt-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <span>Made with</span>
            <Heart className="h-3 w-3" style={{ color: 'var(--pop-pink)' }} />
            <span>CineMatch AI</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-secondary hover:text-primary"
              aria-label="Share"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              onClick={handleDownload}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-secondary hover:text-primary"
              aria-label="Download"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Decorative elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 80 + i * 40,
              height: 80 + i * 40,
              left: i * 10 + '%',
              top: i * 15 + '%',
              background: `radial-gradient(circle, var(--brand-500)/0.05, transparent 70%)`,
            }}
          />
        ))}
      </div>
    </motion.div>
  )
}

export function MoodShareCard({ mood, streak, onClose, onShare, onDownload, className = '' }) {
  const cardRef = useRef(null)

  const handleShare = useCallback(async () => {
    if (!cardRef.current) return
    try {
      const canvas = await generateCardCanvas(cardRef.current)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Could not render the mood card.')
      const file = new File([blob], `cinematch-mood-${mood.id}.png`, { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `My CineMatch Mood: ${mood.label}`, text: `My current movie mood: ${mood.label} ${mood.emoji}` })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      onShare?.()
    } catch (e) {
      console.warn('Share failed:', e)
    }
  }, [mood, onShare])

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return
    try {
      const canvas = await generateCardCanvas(cardRef.current)
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `cinematch-mood-${mood.id}.png`
      a.click()
      onDownload?.()
    } catch (e) {
      console.warn('Download failed:', e)
    }
  }, [mood, onDownload])

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -20 }}
      className={`relative rounded-3xl overflow-hidden ${className}`}
      style={{
        background: 'linear-gradient(135deg, var(--brand-900), var(--surface-800), var(--pop-pink)/20)',
        width: 'min(100%, calc((100dvh - 2rem) * 9 / 16))',
        maxWidth: 400,
        aspectRatio: '9 / 16',
      }}
      role="img"
      aria-label={`${mood.label} mood share card`}
    >
      <button
        onClick={onClose}
        className="absolute top-3 right-3 z-10 p-1.5 rounded-xl bg-surface-900/80 backdrop-blur text-secondary hover:text-primary hover:bg-surface-900 transition-colors"
        aria-label="Close share card"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="relative h-full w-full flex flex-col items-center justify-center p-6 text-center">
        {/* Header */}
        <div className="flex items-center justify-between w-full mb-6">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5" style={{ color: 'var(--brand-500)' }} />
            <span className="font-semibold text-primary">CineMatch AI</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-pop-orange/20 text-pop-orange text-xs font-medium border border-pop-orange/30">
            <Zap className="h-3 w-3" /> Vibe Check
          </div>
        </div>

        {/* Mood icon */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="mb-4 grid h-20 w-20 place-items-center rounded-2xl"
          style={{ background: 'linear-gradient(135deg, var(--brand-500)/20, var(--pop-pink)/20)' }}
        >
          <mood.icon className="h-10 w-10" style={{ color: 'var(--brand-400)' }} />
        </motion.div>

        {/* Emoji */}
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
          className="mb-3 text-6xl"
          role="img"
          aria-hidden
        >
          {mood.emoji}
        </motion.span>

        {/* Title */}
        <motion.h3
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-display text-display-sm text-primary mb-1"
        >
          {mood.label}
        </motion.h3>

        {/* Detail */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-secondary text-sm max-w-xs mb-6"
        >
          {mood.detail}
        </motion.p>

        {/* Streak */}
        {streak > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pop-orange/15 border border-pop-orange/30"
          >
            <Zap className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />
            <span className="font-semibold" style={{ color: 'var(--pop-orange)' }}>{streak} day streak</span>
            {streak >= 7 && <Gem className="h-4 w-4" style={{ color: 'var(--pop-pink)' }} />}
          </motion.div>
        )}

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-auto flex items-center justify-between w-full"
        >
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <span>Made with</span>
            <Heart className="h-3 w-3" style={{ color: 'var(--pop-pink)' }} />
            <span>CineMatch AI</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-secondary hover:text-primary"
              aria-label="Share"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              onClick={handleDownload}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-secondary hover:text-primary"
              aria-label="Download"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Decorative */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 80 + i * 40,
              height: 80 + i * 40,
              left: i * 10 + '%',
              top: i * 15 + '%',
              background: `radial-gradient(circle, var(--brand-500)/0.05, transparent 70%)`,
            }}
          />
        ))}
      </div>
    </motion.div>
  )
}

async function generateCardCanvas(element) {
  const { default: html2canvas } = await import('html2canvas')
  return html2canvas(element, {
    backgroundColor: '#0A0A0F',
    scale: 2,
    useCORS: true,
    imageTimeout: 4000,
    ignoreElements: (candidate) => candidate.tagName === 'IMG' && (!candidate.complete || candidate.naturalWidth === 0),
    logging: false,
  })
}

// Hook for using share cards in any component
export function useShareCard() {
  const [shareCard, setShareCard] = useState(null)

  const showMovieCard = useCallback((movie, options = {}) => {
    setShareCard({
      type: SHARE_CARD_TYPES.MOVIE,
      data: movie,
      options,
    })
  }, [])

  const showMoodCard = useCallback((mood, streak, options = {}) => {
    setShareCard({
      type: SHARE_CARD_TYPES.MOOD,
      data: { mood, streak },
      options,
    })
  }, [])

  const hideCard = useCallback(() => {
    setShareCard(null)
  }, [])

  return { shareCard, showMovieCard, showMoodCard, hideCard }
}