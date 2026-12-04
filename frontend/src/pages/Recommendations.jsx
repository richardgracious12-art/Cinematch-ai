import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Brain, Film, Zap, Heart, Loader2, ArrowRight, Share2, Star } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Poster from '../components/Poster'
import MovieCard from '../components/MovieCard'
import { Empty, ErrorBox, PageLoader } from '../components/Loader'
import { api } from '../services/api'
import { useMovieFeedback } from '../hooks/useMovieFeedback'
import { useToast } from '../components/Toast'
import { MovieShareCard, useShareCard } from '../components/ShareCard'
import { useWatchlist } from '../hooks/useWatchlist'

const STEPS = [
  { step: 1, title: 'Fetch Metadata', desc: 'Movie details & candidate titles from live TMDB catalog', icon: Film },
  { step: 2, title: 'Combine Features', desc: 'Genres, keywords, cast, director & overview → single text profile', icon: Brain },
  { step: 3, title: 'TF-IDF Vectors', desc: 'Rare, distinctive words get more weight than common ones', icon: Zap },
  { step: 4, title: 'Cosine Similarity', desc: 'Angle between vectors measures content similarity', icon: Heart },
  { step: 5, title: 'Rank & Return', desc: 'Closest matches by score = your personalized recommendations', icon: Sparkles },
]

export default function Recommendations() {
  const { id } = useParams()
  const nav = useNavigate()
  const [movie, setMovie] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [topN, setTopN] = useState(10)
  const run = useRef(0)
  const { rankMovies } = useMovieFeedback()
  const { has, toggle } = useWatchlist()
  const toast = useToast()
  const { showMovieCard, hideCard } = useShareCard()
  const [showShareCard, setShowShareCard] = useState(false)
  const [shareMovie, setShareMovie] = useState(null)

  useEffect(() => {
    setResult(null)
    setError(null)
    if (id) api.movie(id).then(setMovie).catch((e) => setError(e.message))
  }, [id])

  const find = async () => {
    if (!movie) return
    const mine = ++run.current
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const [r] = await Promise.all([api.recommend(movie.id, topN), new Promise((ok) => setTimeout(ok, 900))])
      if (mine === run.current) setResult(r)
    } catch (e) {
      if (mine === run.current) setError(e.message)
    } finally {
      if (mine === run.current) setLoading(false)
    }
  }

  const handleShareMovie = (m) => {
    setShareMovie(m)
    showMovieCard(m, {
      onClose: () => { setShowShareCard(false); hideCard(); setShareMovie(null) },
      onShare: () => toast.success('Shared!', { description: 'Movie card shared successfully' }),
    })
    setShowShareCard(true)
  }

  const handleAddToWatchlist = (m) => {
    const alreadySaved = has(m.id)
    toggle(m)
    toast.success(alreadySaved ? 'Removed from watchlist' : 'Added to watchlist!', {
      description: `${m.title} ${alreadySaved ? 'removed from' : 'saved to'} your watchlist`,
    })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-500/15 px-3 py-1.5 text-sm font-medium border border-brand-500/30" style={{ color: 'var(--brand-400)' }}>
          <Sparkles className="h-4 w-4" /> AI-Powered Recommendations
        </div>
        <h1 className="text-display text-display-xl text-primary">Because you liked <span className="text-gradient-brand">that movie</span></h1>
        <p className="mt-3 text-secondary max-w-2xl">
          Pick a movie you love. Our content-based AI analyzes metadata — genres, cast, keywords, plot —
          and finds the closest matches using TF-IDF vectorization & cosine similarity.
        </p>
      </motion.div>

      {/* Search Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="mt-8 max-w-2xl"
      >
        <SearchBar
          onSelect={(m) => nav(`/recommendations/${m.id}`)}
          placeholder="Search for a movie you enjoyed…"
        />
      </motion.div>

      {/* Selected Movie Card */}
      {movie && (
        <motion.section
          key={movie.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 rounded-3xl p-5 ring-1 ring-white/10 sm:grid sm:grid-cols-[160px_1fr] sm:gap-6"
          style={{ background: 'var(--surface-800/50)' }}
        >
          <div className="mx-auto aspect-[2/3] w-40 overflow-hidden rounded-2xl ring-1 ring-white/10 sm:w-full sm:mx-0">
            <Poster movie={movie} />
          </div>
          <div>
            <h2 className="text-display text-display-md text-primary">{movie.title}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-secondary">
              <span>{movie.year}</span>
              <span className="flex items-center gap-1" style={{ color: 'var(--pop-orange)' }}>
                <Star className="h-4 w-4 fill-current" />{movie.rating}
              </span>
              <span>{movie.genres.join(' · ')}</span>
            </p>
            <p className="mt-3 line-clamp-3 max-w-2xl text-sm text-primary/80">{movie.overview}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <motion.button
                className="btn btn-primary group"
                onClick={find}
                disabled={loading}
                whileTap={{ scale: 0.98 }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Finding matches…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 transition-transform group-hover:rotate-12" />
                    Find Recommendations
                  </>
                )}
              </motion.button>
              <label className="flex items-center gap-2 text-sm text-secondary">
                Results
                <select
                  className="field !w-auto !py-2 text-sm"
                  value={topN}
                  onChange={(e) => setTopN(Number(e.target.value))}
                  disabled={loading}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={20}>20</option>
                </select>
              </label>
            </div>
          </div>
        </motion.section>
      )}

      {/* Loading State */}
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="load"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="py-16 text-center"
            role="status"
            aria-live="polite"
          >
            <div className="relative mx-auto h-16 w-16 mb-6">
              <motion.div
                className="absolute inset-0 rounded-full border-2"
                style={{ borderColor: 'var(--brand-500)' }}
                animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeOut' }}
              />
              <motion.div
                className="absolute inset-3 rounded-full"
                style={{ background: 'var(--pop-pink)' }}
                animate={{ scale: [1, 0.7, 1] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Brain className="h-8 w-8" style={{ color: 'var(--brand-500)' }} />
              </div>
            </div>
            <p className="text-primary text-lg">AI is analyzing movie features...</p>
            <p className="mt-2 text-secondary text-sm">Vectorizing metadata, computing cosine similarity, ranking matches</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8"
        >
          <ErrorBox error={error} retry={movie ? find : undefined} title="Couldn't find recommendations" />
        </motion.div>
      )}

      {/* Results */}
      {result && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mt-10"
          aria-live="polite"
        >
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-display text-display-sm text-primary">Because you liked <span className="text-gradient-brand">{result.movie.title}</span></h2>
              <p className="mt-1 text-sm text-secondary">Similarity = cosine score between metadata vectors. Content likeness, not a guarantee you'll enjoy it.</p>
            </div>
            <Link
              to={`/recommendations/${result.movie.id}`}
              className="flex items-center gap-1 text-sm font-medium"
              style={{ color: 'var(--brand-400)' }}
            >
              Refine search <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {rankMovies(result.recommendations).map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.45, type: 'spring', stiffness: 300, damping: 25 }}
              >
                <MovieCard
                  movie={m}
                  badge={`${m.similarity}% match`}
                  onQuickAction={(action, movie) => {
                    if (action === 'share') handleShareMovie(movie)
                    if (action === 'watchlist') handleAddToWatchlist(movie)
                  }}
                />
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 + 0.1 }}
                  className="mt-3 text-xs leading-relaxed text-secondary line-clamp-2"
                >
                  {m.reason}
                </motion.p>
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Empty State */}
      {!movie && !loading && !error && !result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-10"
        >
          <Empty
            title="Start with a movie you love"
            icon={Film}
            action={
              <button className="btn btn-primary" onClick={() => nav('/vibe-search')}>
                <Sparkles className="h-4 w-4" /> Try Vibe Check Instead
              </button>
            }
          >
            Search above and select a title to begin, or describe your mood in natural language.
          </Empty>
        </motion.div>
      )}

      {/* How It Works */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-20 rounded-3xl p-6 sm:p-8 ring-1 ring-white/10"
        style={{ background: 'var(--surface-800/50)' }}
      >
        <h2 className="text-display text-display-sm text-primary">How the Recommender Works</h2>
        <p className="mt-2 text-secondary text-sm max-w-2xl">
          No black box. No hallucinations. Just deterministic math on live movie metadata.
        </p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <motion.li
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.08 }}
              className="relative rounded-2xl p-5 ring-1 ring-white/5 hover:ring-white/10 transition-all"
              style={{ background: 'var(--surface-700/50)' }}
            >
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl" style={{ background: 'var(--brand-500)/15' }}>
                <s.icon className="h-5 w-5" style={{ color: 'var(--brand-400)' }} />
              </div>
              <span className="text-xs font-medium" style={{ color: 'var(--brand-400)' }}>Step {s.step}</span>
              <h3 className="mt-1 font-semibold text-primary">{s.title}</h3>
              <p className="mt-1 text-xs text-secondary">{s.desc}</p>
            </motion.li>
          ))}
        </ol>
      </motion.section>

      {/* Share Card Modal */}
      <AnimatePresence>
        {showShareCard && shareMovie && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => { setShowShareCard(false); hideCard(); setShareMovie(null) }}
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
                movie={shareMovie}
                onClose={() => { setShowShareCard(false); hideCard(); setShareMovie(null) }}
                onShare={() => toast.success('Shared!', { description: 'Movie card shared successfully' })}
                onDownload={() => toast.success('Downloaded!', { description: 'Movie card saved as an image' })}
                onError={(e) => toast.error('Could not create movie card', { description: e.message })}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}