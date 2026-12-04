import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, WandSparkles, Dices, Gem, Scale, Sparkles, Search, Zap, Heart, Ghost, Brain, Gamepad2 } from 'lucide-react'
import Hero from '../components/Hero'
import MovieGrid from '../components/MovieGrid'
import { ErrorBox, PageLoader, MovieGridSkeleton, SectionSkeleton } from '../components/Loader'
import { api } from '../services/api'
import { useWatchHistory } from '../hooks/useWatchHistory'
import { getSavedMood } from '../components/MoodCheckIn'
import { useTheme } from '../hooks/useTheme'

// Gen Z style row titles
const ROW_CONFIGS = [
  { title: 'Trending Right Now 🔥', subtitle: 'Everyone\'s watching these', to: '/explore' },
  { title: 'Critically Acclaimed 🎬', subtitle: 'Masterpieces you can\'t miss', to: '/explore?sort=rating' },
  { title: 'Hidden Gems 💎', subtitle: 'Underrated bangers', to: '/hidden-gems' },
  { title: 'Fresh Drops 🆕', subtitle: 'Just hit the catalog', to: '/explore?sort=year' },
]

function Row({ title, subtitle, movies, to, badge }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h2 className="text-display text-display-sm text-primary">{title}</h2>
          {subtitle && <p className="mt-0.5 text-secondary text-sm">{subtitle}</p>}
        </div>
        <Link
          to={to}
          className="flex items-center gap-1 text-sm font-medium transition-colors"
          style={{ color: 'var(--brand-400)' }}
        >
          See all
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <MovieGrid movies={movies} stagger badge={badge} />
    </section>
  )
}

// Quick action cards
function QuickAction({ icon: Icon, title, description, to, gradient, iconColor }) {
  return (
    <Link
      to={to}
      className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:scale-[1.02]"
      style={{
        background: `linear-gradient(135deg, ${gradient.from}, ${gradient.to})`,
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative flex items-start gap-4">
        <span className="shrink-0 grid h-12 w-12 place-items-center rounded-xl bg-white/10 backdrop-blur">
          <Icon className="h-6 w-6" style={{ color: iconColor }} />
        </span>
        <div className="flex-1 min-w-0">
          <strong className="block text-primary group-hover:translate-x-1 transition-transform">{title}</strong>
          <span className="mt-1 block text-xs text-white/70">{description}</span>
        </div>
        <ArrowRight className="mt-1 h-5 w-5 text-white/60 group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  )
}

// Vibe Search Card
function VibeSearchCard({ onNavigate }) {
  const examples = [
    'Sad but funny aliens 🛸',
    'Cozy mystery for rainy nights ☔',
    'Mind-bending sci-fi that hurts my brain 🧠',
    'Comfort rewatch energy 🛌',
    'Date night but make it chaotic 💀',
    'Underrated 2010s indie gems ✨',
  ]

  return (
    <Link
      to="/smart-search"
      className="group relative overflow-hidden rounded-3xl p-6 sm:p-8 transition-all duration-300 hover:scale-[1.01]"
      style={{
        background: 'linear-gradient(135deg, var(--brand-900)/50, var(--surface-800), var(--pop-pink)/10)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-brand-500/10 via-transparent to-pop-pink/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="relative z-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-500/20 px-3 py-1.5 text-sm font-medium" style={{ color: 'var(--brand-400)', borderColor: 'var(--brand-500)/30' }}>
            <Sparkles className="h-4 w-4" /> Vibe Check — Natural Language Search
          </div>
          <h2 className="text-display text-display-md text-primary max-w-xl">"Describe your perfect night in your own words"</h2>
          <p className="mt-3 text-secondary text-sm max-w-lg">No keywords. No filters. Just tell us the mood: <span className="text-primary font-medium">"crying at 2am but make it funny"</span></p>
          <div className="mt-4 flex flex-wrap gap-2" role="list" aria-label="Example searches">
            {examples.slice(0, 3).map((ex, i) => (
              <button
                key={ex}
                onClick={(e) => { e.preventDefault(); onNavigate(`/smart-search?q=${encodeURIComponent(ex)}`) }}
                className="chip chip-brand group-hover:chip-pink transition-all"
                role="listitem"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
        <div className="relative z-10 shrink-0">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-brand-500 to-pop-pink flex items-center justify-center animate-float">
            <Search className="h-12 w-12 sm:h-14 sm:w-14 text-primary" />
          </div>
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()
  const { items: history } = useWatchHistory()
  const [mood, setMood] = useState(getSavedMood)
  const [moodMovies, setMoodMovies] = useState([])
  const [historyMovies, setHistoryMovies] = useState([])
  const { theme } = useTheme()
  const navigateWithSearch = useCallback((path) => {
    nav(path)
  }, [nav])

  const load = useCallback(() => {
    setError(null)
    setLoading(true)
    Promise.all([
      api.featured(),
      api.movies({ sort: 'popularity', page_size: 12 }),
      api.movies({ sort: 'rating', min_rating: 8.0, page_size: 12 }),
      api.movies({ sort: 'year', page_size: 12 }),
    ])
      .then(([featured, popular, top, recent]) => {
        setData({
          featured,
          popular: popular.items,
          top: top.items,
          recent: recent.items,
          hidden: popular.items.filter(m => m.popularity && m.popularity < 50 && m.rating >= 7.5).slice(0, 12),
        })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  // Mood-based recommendations
  useEffect(() => {
    const update = (event) => setMood(event.detail || getSavedMood())
    window.addEventListener('cinematch:mood-updated', update)
    return () => window.removeEventListener('cinematch:mood-updated', update)
  }, [])

  useEffect(() => {
    if (!mood?.query) { setMoodMovies([]); return }
    let live = true
    api.smartSearch(mood.query, 12).then((r) => live && setMoodMovies(r.items || [])).catch(() => live && setMoodMovies([]))
    return () => { live = false }
  }, [mood])

  // History-based recommendations
  useEffect(() => {
    if (!history.length) { setHistoryMovies([]); return }
    let live = true
    const watchedIds = new Set(history.map((m) => Number(m.id)))
    Promise.all(history.slice(0, 3).map((m) => api.recommend(m.id, 8).catch(() => ({ recommendations: [] }))))
      .then((responses) => {
        if (!live) return
        const scores = new Map()
        responses.forEach((response) => (response.recommendations || []).forEach((m) => {
          if (!m?.id || watchedIds.has(Number(m.id))) return
          const old = scores.get(m.id) || { movie: m, score: 0, count: 0 }
          old.score += Number(m.similarity || 0); old.count += 1; scores.set(m.id, old)
        }))
        setHistoryMovies([...scores.values()].sort((a, b) => (b.score / b.count) - (a.score / a.count) + (b.count - a.count) * 0.1).slice(0, 12).map((x) => ({ ...x.movie, similarity: Math.round(x.score / x.count) })))
      })
    return () => { live = false }
  }, [history])

  if (error) return <div className="px-4 pt-32"><ErrorBox error={error} retry={load} /></div>
  if (loading) return <div className="pt-32"><PageLoader /></div>
  if (!data) return <div className="pt-32"><PageLoader /></div>

  return (
    <>
      {/* Hero with rotating featured movies */}
      <Hero initialMovie={data.featured} onSearch={navigateWithSearch} />

      {/* Quick Actions Grid */}
      <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6" aria-label="Quick actions">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction
            icon={Dices}
            title="Surprise Me"
            description="Random hidden gem"
            to="/surprise"
            gradient={{ from: 'var(--brand-600)', to: 'var(--pop-pink)' }}
            iconColor="var(--brand-300)"
          />
          <QuickAction
            icon={Gem}
            title="Hidden Gems"
            description="Underrated bangers"
            to="/hidden-gems"
            gradient={{ from: 'var(--pop-orange)', to: 'var(--pop-pink)' }}
            iconColor="var(--pop-orange)"
          />
          <QuickAction
            icon={Scale}
            title="Movie Face-off"
            description="Compare two titles"
            to="/compare"
            gradient={{ from: 'var(--pop-cyan)', to: 'var(--brand-500)' }}
            iconColor="var(--pop-cyan)"
          />
          <QuickAction
            icon={Brain}
            title="Because You Watched"
            description="AI picks from your history"
            to="/recommendations"
            gradient={{ from: 'var(--pop-green)', to: 'var(--pop-cyan)' }}
            iconColor="var(--pop-green)"
          />
        </div>
      </section>

      {/* Vibe Search Card */}
      <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6">
        <VibeSearchCard onNavigate={navigateWithSearch} />
      </section>

      {/* Mood-based row */}
      {moodMovies.length > 0 && (
        <Row
          title={`For Your Mood: ${mood?.label || 'Current Vibes'} 🎭`}
          subtitle={`Based on "${mood?.label}" — ${moodMovies.length} matches`}
          movies={moodMovies.slice(0, 10)}
          to="/smart-search"
          badge={(m) => m.similarity ? `${m.similarity}% match` : undefined}
        />
      )}

      {/* History-based row */}
      {historyMovies.length > 0 && (
        <Row
          title="Because You Watched These 🧠"
          subtitle="AI recommendations from your watch history"
          movies={historyMovies}
          to="/history"
          badge={(m) => `${m.similarity}% match`}
        />
      )}

      {/* Standard rows */}
      <Row {...ROW_CONFIGS[0]} movies={data.popular} badge={(m) => m.popularity > 100 ? '🔥 Trending' : undefined} />
      <Row {...ROW_CONFIGS[1]} movies={data.top} />
      {data.hidden.length > 0 && <Row {...ROW_CONFIGS[2]} movies={data.hidden} />}
      <Row {...ROW_CONFIGS[3]} movies={data.recent} badge={(m) => m.year === new Date().getFullYear() ? '🆕 New' : undefined} />
    </>
  )
}