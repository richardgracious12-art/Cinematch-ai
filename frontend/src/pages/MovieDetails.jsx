import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bookmark, BookmarkCheck, Clock, PlayCircle, Sparkles, Star, Eye, EyeOff,
  CheckCircle2, Share2, Heart, Brain, Zap, Film, Download, Loader2
} from 'lucide-react'
import Poster from '../components/Poster'
import MovieGrid from '../components/MovieGrid'
import TrailerModal from '../components/TrailerModal'
import WhereToWatch from '../components/WhereToWatch'
import { ErrorBox, PageLoader } from '../components/Loader'
import useMedia from '../hooks/useMedia'
import { useWatchlist } from '../hooks/useWatchlist'
import { useWatchHistory } from '../hooks/useWatchHistory'
import { api } from '../services/api'
import { MovieShareCard, useShareCard } from '../components/ShareCard'
import { useToast } from '../components/Toast'
import { useTheme } from '../hooks/useTheme'
import { optimizeTmdbImage } from '../utils/tmdbImages'

const MotionLink = motion(Link)

export default function MovieDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const [movie, setMovie] = useState(null)
  const [similar, setSimilar] = useState([])
  const [error, setError] = useState(null)
  const [trailer, setTrailer] = useState(false)
  const [showShareCard, setShowShareCard] = useState(false)
  const media = useMedia(Number(id))
  const { has, toggle } = useWatchlist()
  const { answerFor, markWatched, hasWatched } = useWatchHistory()
  const { showMovieCard, hideCard } = useShareCard()
  const toast = useToast()
  const { theme } = useTheme()

  useEffect(() => {
    setMovie(null)
    setError(null)
    setSimilar([])
    api.movie(id).then(setMovie).catch((e) => setError(e.message))
    api.recommend(id, 6).then((r) => setSimilar(r.recommendations)).catch(() => {})
  }, [id])

  const saved = movie ? has(movie.id) : false
  const watchedAnswer = movie ? answerFor(movie.id) : null
  const watched = movie ? hasWatched(movie.id) : false

  const handleToggleWatchlist = () => {
    if (!movie) return
    toggle(movie)
    toast.success(saved ? 'Removed from watchlist' : 'Added to watchlist!', {
      description: saved ? `${movie.title} removed from your watchlist` : `${movie.title} saved for later`,
      action: () => toggle(movie),
      actionLabel: 'Undo',
    })
  }

  const handleMarkWatched = (value) => {
    if (!movie) return
    markWatched(movie, value)
    if (value) {
      toast.success('Marked as watched!', {
        description: `${movie.title} added to your watch history`,
        action: () => markWatched(movie, false),
        actionLabel: 'Undo',
      })
    } else {
      toast.info('Removed from history', {
        description: `${movie.title} removed from your watch history`,
      })
    }
  }

  const handleShare = () => {
    if (!movie) return
    showMovieCard(movie, {
      onClose: () => setShowShareCard(false),
      onShare: () => toast.success('Shared!', { description: 'Movie card shared successfully' }),
    })
    setShowShareCard(true)
  }

  if (error) return <div className="px-4 pt-32"><ErrorBox error={error} /></div>
  if (!movie) return <div className="pt-32"><PageLoader /></div>

  return (
    <>
      {/* Hero Section */}
      <div className="relative isolate">
        <div className="absolute inset-0 -z-10 h-[75vh] overflow-hidden bg-gradient-to-r from-brand-900/30 via-surface-900 to-pop-pink/10">
          {media?.backdrop && (
            <img
              src={optimizeTmdbImage(media.backdrop, 'w1280')}
              alt=""
              className="h-full w-full object-cover opacity-60 transition-opacity duration-700"
              style={{ filter: 'brightness(0.4) saturate(1.2)' }}
              onError={(event) => { event.currentTarget.style.display = 'none' }}
              decoding="async"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-surface-900 via-surface-900/70 to-surface-900/30" />
        </div>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-12 pt-32 sm:px-6 md:grid-cols-[280px_1fr]">
          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto aspect-[2/3] w-56 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10 md:w-full"
          >
            <Poster movie={movie} loading="eager" />
          </motion.div>

          {/* Details */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            {/* Badges row */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-3 flex flex-wrap gap-2"
            >
              {movie.year === new Date().getFullYear() && (
                <span className="chip chip-warning"><Zap className="h-3 w-3" /> New Release</span>
              )}
              {movie.rating >= 8.5 && movie.votes > 10000 && (
                <span className="chip chip-pink"><Brain className="h-3 w-3" /> Masterpiece</span>
              )}
              {movie.popularity && movie.popularity > 200 && (
                <span className="chip" style={{ background: 'var(--pop-orange)/20', color: 'var(--pop-orange)', borderColor: 'var(--pop-orange)/30' }}>
                  <Film className="h-3 w-3" /> Trending
                </span>
              )}
              {movie.genres.includes('Animation') && movie.rating >= 8 && (
                <span className="chip chip-pink"><Film className="h-3 w-3" /> Animated Gem</span>
              )}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-display text-display-xl leading-none"
            >
              {movie.title}
            </motion.h1>

            {movie.tagline && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mt-2 italic text-secondary text-lg"
              >
                "{movie.tagline}"
              </motion.p>
            )}

            {/* Meta */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-4 flex flex-wrap items-center gap-4 text-sm text-secondary"
            >
              <span className="font-mono">{movie.year ?? 'Year unknown'}</span>
              <span className="flex items-center gap-1" style={{ color: 'var(--pop-orange)' }}>
                <Star className="h-4 w-4 fill-current" />{movie.rating}
                <span className="text-muted">({movie.votes.toLocaleString()} votes)</span>
              </span>
              {movie.runtime && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5">
                  <Clock className="h-3.5 w-3.5" />{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                </span>
              )}
            </motion.div>

            {/* Genres */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="mt-3 flex flex-wrap gap-2"
            >
              {movie.genres.map((g) => (
                <span key={g} className="chip chip-brand">{g}</span>
              ))}
            </motion.div>

            {/* Overview */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-6 max-w-3xl leading-relaxed text-primary/90"
            >
              {movie.overview || 'No overview available.'}
            </motion.p>

            {/* Credits */}
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="mt-6 grid max-w-3xl gap-4 text-sm sm:grid-cols-2"
            >
              <div>
                <dt className="text-secondary">Director</dt>
                <dd className="mt-0.5 text-primary">{movie.director || 'Not listed'}</dd>
              </div>
              <div>
                <dt className="text-secondary">Cast</dt>
                <dd className="mt-0.5 text-primary line-clamp-2">{movie.cast.length ? movie.cast.join(', ') : 'Not listed'}</dd>
              </div>
            </motion.dl>

            {/* Watch History Section */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-7 max-w-3xl rounded-2xl p-4 sm:p-5 ring-1 ring-white/10"
              style={{ background: 'var(--surface-800/50)' }}
              aria-label="Watch history"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-primary">Have you watched this movie?</h2>
                  <p className="mt-1 text-sm text-secondary">Your answer builds your watch history and helps personalize recommendations on this device.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <motion.button
                    onClick={() => handleMarkWatched(true)}
                    aria-pressed={watchedAnswer === true}
                    className={`btn ${watchedAnswer === true ? 'btn-primary' : 'btn-secondary'}`}
                    whileTap={{ scale: 0.98 }}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Yes, watched
                  </motion.button>
                  <motion.button
                    onClick={() => handleMarkWatched(false)}
                    aria-pressed={watchedAnswer === false}
                    className={`btn ${watchedAnswer === false ? 'btn-primary' : 'btn-secondary'}`}
                    whileTap={{ scale: 0.98 }}
                  >
                    <EyeOff className="h-4 w-4" /> Not yet
                  </motion.button>
                </div>
              </div>
              {watched && (
                <motion.p
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-3 flex items-center gap-2 text-sm"
                  style={{ color: 'var(--pop-green)' }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Added to your watch history.
                </motion.p>
              )}
            </motion.section>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <MotionLink
                to={`/recommendations/${movie.id}`}
                className="btn btn-primary group"
                whileTap={{ scale: 0.98 }}
              >
                <Sparkles className="h-4 w-4 transition-transform group-hover:rotate-12" />
                Find Similar Movies
              </MotionLink>
              <motion.button
                onClick={handleToggleWatchlist}
                className={`btn ${saved ? 'btn-secondary' : 'btn-primary'} group`}
                whileTap={{ scale: 0.98 }}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-pop-orange transition-transform group-hover:rotate-12" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4 transition-transform group-hover:rotate-12" />
                    Add to Watchlist
                  </>
                )}
              </motion.button>
              <motion.button
                onClick={() => setTrailer(true)}
                className="btn btn-secondary group"
                whileTap={{ scale: 0.98 }}
              >
                <PlayCircle className="h-4 w-4 transition-transform group-hover:scale-110" style={{ color: 'var(--pop-cyan)' }} />
                Watch Trailer
              </motion.button>
              <motion.button
                onClick={handleShare}
                className="btn btn-secondary group"
                whileTap={{ scale: 0.98 }}
              >
                <Share2 className="h-4 w-4 transition-transform group-hover:rotate-12" />
                Share
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Where to Watch */}
      <WhereToWatch movieId={movie.id} />

      {/* Similar Movies */}
      {similar.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6"
        >
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-display text-display-sm text-primary">More Like This</h2>
            <Link
              to={`/recommendations/${movie.id}`}
              className="flex items-center gap-1 text-sm font-medium"
              style={{ color: 'var(--brand-400)' }}
            >
              View all <Sparkles className="h-4 w-4" />
            </Link>
          </div>
          <MovieGrid movies={similar} stagger badge={(m) => `${m.similarity}% match`} />
        </motion.section>
      )}

      {/* Trailer Modal */}
      <TrailerModal open={trailer} onClose={() => setTrailer(false)} youtubeKey={media?.trailer} title={movie.title} configured={media?.configured} />

      {/* Share Card Modal */}
      <AnimatePresence>
        {showShareCard && movie && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => { setShowShareCard(false); hideCard() }}
            role="dialog"
            aria-modal="true"
            aria-label="Share movie card"
          >
            <motion.div
              onClick={e => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              <MovieShareCard
                movie={movie}
                onClose={() => { setShowShareCard(false); hideCard() }}
                onShare={() => toast.success('Shared!', { description: 'Movie card shared successfully' })}
                onDownload={() => toast.success('Downloaded!', { description: 'Movie card saved as an image' })}
                onError={(e) => toast.error('Could not create movie card', { description: e.message })}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}