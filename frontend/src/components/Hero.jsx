import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Play, Sparkles, Star, Shuffle, Zap, Moon, Sun, Coffee, Film, Dices } from 'lucide-react'
import useMedia from '../hooks/useMedia'
import { api } from '../services/api'
import { optimizeTmdbImage } from '../utils/tmdbImages'

const TIME_GREETINGS = [
  { hours: [5, 12], label: 'Good morning', emoji: '☀️', vibe: 'Start your day with something great' },
  { hours: [12, 17], label: 'Good afternoon', emoji: '🌤️', vibe: 'Perfect time for a movie break' },
  { hours: [17, 22], label: 'Good evening', emoji: '🌆', vibe: 'Unwind with the perfect pick' },
  { hours: [22, 24], label: 'Late night scroll?', emoji: '🌙', vibe: 'Something cozy or thrilling?' },
  { hours: [0, 5], label: 'Burning the midnight oil?', emoji: '☕', vibe: 'Fuel your night with cinema' },
]

const FALLBACK_MOVIES = [
  { id: 550, title: 'Fight Club', year: 1999, rating: 8.8, genres: ['Drama', 'Thriller'], overview: 'An insomniac office worker and a soap maker form an underground fight club that evolves into something much, much more.', poster_url: '/pj1iv4ffnFl95dqyhvsrJAKMEBv.jpg', backdrop_url: '/hZkgoQYus5vegHoetLkCJzb17zJ.jpg' },
  { id: 155, title: 'The Dark Knight', year: 2008, rating: 9.0, genres: ['Action', 'Crime', 'Drama'], overview: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.', poster_url: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', backdrop_url: '/nMkZJlDwWZFJQNvzAVwWEc5k8rC.jpg' },
  { id: 27205, title: 'Inception', year: 2010, rating: 8.8, genres: ['Action', 'Sci-Fi', 'Thriller'], overview: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.', poster_url: '/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg', backdrop_url: '/s3TBrRGB1iAv7gF7Nx7jxkVfQ1h.jpg' },
  { id: 680, title: 'Pulp Fiction', year: 1994, rating: 8.9, genres: ['Crime', 'Drama'], overview: 'The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.', poster_url: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg', backdrop_url: '/4cDFJr4HnXN5A7pV2V1VwJvLQ7H.jpg' },
  { id: 13, title: 'Forrest Gump', year: 1994, rating: 8.8, genres: ['Drama', 'Romance'], overview: 'The presidencies of Kennedy and Johnson, the Vietnam War, the Watergate scandal and other historical events unfold from the perspective of an Alabama man with an IQ of 75.', poster_url: '/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg', backdrop_url: '/kGzFbGhp99zva6oZODW5atUtnqi.jpg' },
  { id: 19404, title: 'Dilwale Dulhania Le Jayenge', year: 1995, rating: 8.9, genres: ['Drama', 'Romance', 'Comedy'], overview: 'A young man and woman meet and fall in love while traveling in Europe, but their families have other plans.', poster_url: '/2CAL2433ZeIihfX1Hb2139CX0pW.jpg', backdrop_url: '/xJHSQdV5mKNUb8Tg8b0JLm1gYvQ.jpg' },
]

function getTimeGreeting() {
  const hour = new Date().getHours()
  for (const g of TIME_GREETINGS) {
    const [start, end] = g.hours
    if (hour >= start && hour < end) return g
  }
  return TIME_GREETINGS[0]
}

export default function Hero({ initialMovie, onSearch }) {
  const [movies, setMovies] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const rotationRef = useRef(null)
  const [backdropFailed, setBackdropFailed] = useState(false)
  const isMountedRef = useRef(true)
  const greeting = getTimeGreeting()

  // Load featured/popular movies for rotation
  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([
      api.featured().catch(() => null),
      api.movies({ sort: 'popularity', page_size: 12 }).catch(() => ({ items: [] })),
      api.movies({ sort: 'rating', min_rating: 8.0, page_size: 12 }).catch(() => ({ items: [] })),
    ]).then(([featured, popular, top]) => {
      if (!live) return
      const pool = [
        ...(featured ? [featured] : []),
        ...(popular?.items || []),
        ...(top?.items || []),
      ].filter((m) => m && m.backdrop_url)
      // Deduplicate by ID
      const seen = new Set()
      const unique = pool.filter((m) => {
        if (seen.has(m.id)) return false
        seen.add(m.id)
        return true
      })
      setMovies(unique.length ? unique : FALLBACK_MOVIES)
      if (initialMovie && !unique.some(m => m.id === initialMovie.id)) {
        setMovies(prev => [initialMovie, ...prev])
      }
      setLoading(false)
    })
    return () => { live = false }
  }, [initialMovie])

  // Auto-rotation
  useEffect(() => {
    if (movies.length <= 1) return
    rotationRef.current = window.setInterval(() => {
      if (!isMountedRef.current) return
      setCurrentIndex(i => (i + 1) % movies.length)
    }, 8000)
    return () => {
      if (rotationRef.current) clearInterval(rotationRef.current)
    }
  }, [movies.length])

  useEffect(() => {
    isMountedRef.current = true
    return () => { isMountedRef.current = false }
  }, [])

  const currentMovie = movies[currentIndex] || initialMovie
  const media = useMedia(currentMovie?.id, { poster: currentMovie?.poster_url || null, backdrop: currentMovie?.backdrop_url || null })
  const backdropUrl = optimizeTmdbImage(media?.backdrop, 'w1280')
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 600], [0, 120])

  useEffect(() => {
    setBackdropFailed(false)
  }, [currentMovie?.id, backdropUrl])

  const goToMovie = useCallback((index) => {
    setCurrentIndex(index)
    if (rotationRef.current) {
      clearInterval(rotationRef.current)
      rotationRef.current = window.setInterval(() => {
        if (!isMountedRef.current) return
        setCurrentIndex(i => (i + 1) % movies.length)
      }, 8000)
    }
  }, [movies.length])

  const handleSurprise = useCallback(() => {
    const randomIndex = Math.floor(Math.random() * movies.length)
    goToMovie(randomIndex)
  }, [movies.length, goToMovie])

  if (loading && !currentMovie) {
    return <HeroSkeleton />
  }

  return (
    <section className="relative isolate flex min-h-[88vh] items-end overflow-hidden">
      {/* Backdrop with parallax */}
      <motion.div
        style={{ y }}
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="absolute inset-0 -z-10"
        key={currentMovie.id}
      >
        {backdropUrl && !backdropFailed ? (
          <div
            className="h-full w-full"
            style={{ background: 'linear-gradient(125deg, rgba(55, 21, 120, 0.9), #0A0A0F 55%, rgba(255, 45, 149, 0.35))' }}
          >
            <img
              src={backdropUrl}
              alt=""
              className="h-full w-full object-cover transition-opacity duration-700"
              style={{ filter: 'brightness(0.4) saturate(1.2)' }}
              onError={() => setBackdropFailed(true)}
            />
          </div>
        ) : (
          <div
            className="h-full w-full"
            style={{ background: 'linear-gradient(125deg, rgba(55, 21, 120, 0.9), #0A0A0F 55%, rgba(255, 45, 149, 0.35))' }}
          />
        )}
        {/* Animated gradient overlay */}
        <motion.div
          className="absolute inset-0"
          animate={{
            background: [
              'radial-gradient(ellipse at 70% 20%, var(--brand-500)/20, transparent 60%)',
              'radial-gradient(ellipse at 30% 80%, var(--pop-pink)/15, transparent 55%)',
              'radial-gradient(ellipse at 70% 20%, var(--brand-500)/20, transparent 60%)',
            ],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
      </motion.div>

      {/* Gradient overlays */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-surface-900 via-surface-900/70 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-surface-900 via-transparent to-surface-900/60" />

      {/* Floating particles */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 200 + i * 40,
              height: 200 + i * 40,
              left: 10 + i * 20 + '%',
              top: 20 + i * 15 + '%',
              background: `radial-gradient(circle, var(--brand-500)/${0.03 + i * 0.01}, transparent 70%)`,
            }}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 15 + i * 3,
              repeat: Infinity,
              delay: i * 2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-32 sm:px-6 relative z-10">
        <div className="max-w-2xl">
          {/* Time-aware greeting */}
          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="mb-3 flex items-center gap-2 text-sm font-medium"
            style={{ color: 'var(--brand-400)' }}
          >
            <span className="text-base" role="img" aria-hidden>{greeting.emoji}</span>
            {greeting.label}
            <span className="text-muted">·</span>
            <span className="text-secondary">{greeting.vibe}</span>
          </motion.p>

          {/* Movie title */}
          <motion.h1
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-display text-display-xl leading-[0.95]"
          >
            {currentMovie?.title}
          </motion.h1>

          {/* Meta */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
            className="mt-5 flex flex-wrap items-center gap-3 text-sm"
          >
            <span className="text-secondary">{currentMovie?.year}</span>
            <span className="flex items-center gap-1" style={{ color: 'var(--pop-orange)' }}>
              <Star className="h-4 w-4 fill-current" />{currentMovie?.rating}
            </span>
            {currentMovie?.genres.map((g) => (
              <span key={g} className="chip chip-brand">{g}</span>
            ))}
          </motion.div>

          {/* Overview */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-5 line-clamp-4 max-w-xl text-base leading-relaxed text-secondary"
          >
            {currentMovie?.overview || 'No overview available.'}
          </motion.p>

          {/* Action buttons */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.85 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              to={`/movie/${currentMovie?.id}`}
              className="btn btn-primary group"
              aria-label={`Explore ${currentMovie?.title}`}
            >
              <Play className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              Explore Movie
            </Link>
            <Link
              to={`/recommendations/${currentMovie?.id}`}
              className="btn btn-secondary group"
              aria-label={`Find movies similar to ${currentMovie?.title}`}
            >
              <Sparkles className="h-4 w-4 transition-transform group-hover:rotate-12" style={{ color: 'var(--brand-400)' }} />
              Find Similar
            </Link>
            <button
              onClick={handleSurprise}
              className="btn btn-ghost group"
              aria-label="Surprise me with a random pick"
            >
              <Dices className="h-4 w-4 transition-transform group-hover:rotate-180" style={{ color: 'var(--pop-pink)' }} />
              Feeling Lucky
            </button>
          </motion.div>

          {/* Rotation indicators */}
          {movies.length > 1 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mt-10 flex items-center justify-center gap-2"
              role="tablist"
              aria-label="Featured movies"
            >
              {movies.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => goToMovie(i)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${i === currentIndex ? 'w-8' : ''}`}
                  style={{
                    background: i === currentIndex ? 'var(--brand-500)' : 'rgba(255,255,255,0.3)',
                    boxShadow: i === currentIndex ? '0 0 12px var(--brand-500)' : 'none',
                  }}
                  role="tab"
                  aria-selected={i === currentIndex}
                  aria-label={`${m.title} ${m.year}`}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

/* Skeleton component imported from Loader */
import { HeroSkeleton } from './Loader'