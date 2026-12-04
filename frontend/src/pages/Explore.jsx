import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Filter, X, Loader2, Film, Star, Calendar, Sparkles, Search } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import MovieGrid from '../components/MovieGrid'
import { Empty, ErrorBox, MovieGridSkeleton, SectionSkeleton } from '../components/Loader'
import useDebounce from '../hooks/useDebounce'
import { api } from '../services/api'
import { useToast } from '../components/Toast'

export default function Explore() {
  const [sp, setSp] = useSearchParams()
  const [genres, setGenres] = useState([])
  const [res, setRes] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [title, setTitle] = useState(sp.get('q') || '')
  const [showFilters, setShowFilters] = useState(false)
  const dTitle = useDebounce(title, 300)
  const toast = useToast()

  const f = {
    q: sp.get('q') || '',
    genre: sp.get('genre') || '',
    year_from: sp.get('year_from') || '',
    year_to: sp.get('year_to') || '',
    min_rating: sp.get('min_rating') || '',
    sort: sp.get('sort') || 'popularity',
    page: Number(sp.get('page')) || 1,
  }

  const set = (patch) => setSp((cur) => {
    const n = new URLSearchParams(cur)
    Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v === '' || v == null ? n.delete(k) : n.set(k, v)))
    return n
  }, { replace: true })

  const clearFilters = () => {
    set({ q: '', genre: '', year_from: '', year_to: '', min_rating: '', sort: 'popularity' })
    setTitle('')
    toast.info('Filters cleared', { description: 'Showing all movies' })
  }

  const hasActiveFilters = useMemo(() =>
    f.q || f.genre || f.year_from || f.year_to || f.min_rating || f.sort !== 'popularity', [f])

  useEffect(() => { api.genres().then(setGenres).catch(() => {}) }, [])

  useEffect(() => {
    if (dTitle !== (sp.get('q') || '')) set({ q: dTitle })
  }, [dTitle, sp]) // eslint-disable-line

  const key = JSON.stringify(f)
  useEffect(() => {
    let live = true
    setLoading(true)
    setError(null)
    api.movies({ ...f, page_size: 24 })
      .then((r) => live && setRes(r))
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false))
    return () => { live = false }
  }, [key]) // eslint-disable-line

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: currentYear - 1874 + 1 }, (_, i) => currentYear - i)

  const sortOptions = [
    { value: 'popularity', label: 'Most Popular', icon: Film },
    { value: 'rating', label: 'Highest Rated', icon: Star },
    { value: 'year', label: 'Newest First', icon: Sparkles },
    { value: 'oldest', label: 'Oldest First', icon: Calendar },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-500/15 px-3 py-1.5 text-sm font-medium border border-brand-500/30" style={{ color: 'var(--brand-400)' }}>
          <Film className="h-4 w-4" /> Explore the Catalog
        </div>
        <h1 className="text-display text-display-xl text-primary">Explore</h1>
        <p className="mt-2 text-secondary">
          {res ? `${res.total.toLocaleString()} movies` : 'Browse the live TMDB catalog'}
        </p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="mt-6"
      >
        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters || !hasActiveFilters}
          className={`btn btn-secondary w-full justify-center gap-2 ${showFilters ? 'bg-brand-500/10' : ''}`}
        >
          <Filter className="h-4 w-4" /> Filters {hasActiveFilters && <span className="text-pop-orange">({Object.values(f).filter(v => v).length})</span>}
        </button>

        {/* Filter bar */}
        <AnimatePresence>
          {(showFilters || !hasActiveFilters) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:!block"
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                {/* Search */}
                <div className="lg:col-span-2 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" aria-hidden />
                  <input
                    className="field pl-10 lg:col-span-2"
                    placeholder="Search by title…"
                    aria-label="Search by title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                {/* Genre */}
                <select
                  className="field"
                  aria-label="Genre"
                  value={f.genre}
                  onChange={(e) => set({ genre: e.target.value })}
                >
                  <option value="">All Genres</option>
                  {genres.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>

                {/* Min Rating */}
                <select
                  className="field"
                  aria-label="Minimum rating"
                  value={f.min_rating}
                  onChange={(e) => set({ min_rating: e.target.value })}
                >
                  <option value="">Any Rating</option>
                  {[5, 6, 7, 8].map((r) => <option key={r} value={r}>{r}+ Stars</option>)}
                </select>

                {/* Year Range */}
                <div className="grid grid-cols-2 gap-2">
                  <select className="field" aria-label="From year" value={f.year_from} onChange={(e) => set({ year_from: e.target.value })}>
                    <option value="">From Year</option>
                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <select className="field" aria-label="To year" value={f.year_to} onChange={(e) => set({ year_to: e.target.value })}>
                    <option value="">To Year</option>
                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>

                {/* Sort */}
                <select className="field" aria-label="Sort" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              {/* Active filters chips */}
              {hasActiveFilters && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex flex-wrap gap-2"
                >
                  {f.q && (
                    <span className="chip chip-brand flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> "{f.q}"
                      <button onClick={() => set({ q: '' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Remove search"><X className="h-3 w-3" /></button>
                    </span>
                  )}
                  {f.genre && (
                    <span className="chip flex items-center gap-1">{f.genre} <button onClick={() => set({ genre: '' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Remove genre"><X className="h-3 w-3" /></button></span>
                  )}
                  {f.min_rating && (
                    <span className="chip flex items-center gap-1" style={{ color: 'var(--pop-orange)' }}>
                      <Star className="h-3 w-3 fill-current" /> {f.min_rating}+
                      <button onClick={() => set({ min_rating: '' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Remove rating"><X className="h-3 w-3" /></button>
                    </span>
                  )}
                  {f.year_from && (
                    <span className="chip flex items-center gap-1">From {f.year_from} <button onClick={() => set({ year_from: '' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Remove year"><X className="h-3 w-3" /></button></span>
                  )}
                  {f.year_to && (
                    <span className="chip flex items-center gap-1">To {f.year_to} <button onClick={() => set({ year_to: '' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Remove year"><X className="h-3 w-3" /></button></span>
                  )}
                  {f.sort !== 'popularity' && (
                    <span className="chip chip-brand flex items-center gap-1">
                      <Filter className="h-3 w-3" />
                      {sortOptions.find(o => o.value === f.sort)?.label}
                      <button onClick={() => set({ sort: 'popularity' })} className="ml-1 p-0.5 hover:bg-white/10 rounded" aria-label="Reset sort"><X className="h-3 w-3" /></button>
                    </span>
                  )}
                  <button onClick={clearFilters} className="btn btn-ghost text-xs">Clear all</button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Results */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mt-8"
      >
        {error && (
          <ErrorBox error={error} retry={() => set({})} title="Couldn't load movies" />
        )}

        {!error && loading && !res && (
          <MovieGridSkeleton count={12} />
        )}

        {!error && !loading && res?.items.length === 0 && (
          <Empty
            title="Nothing matches those filters"
            icon={Film}
            action={<button className="btn btn-primary" onClick={clearFilters}>Clear filters</button>}
          >
            Try a wider year range, a lower rating, or clear the genre. TMDB availability varies by title and region.
          </Empty>
        )}

        {res && (
          <>
            {/* Results header */}
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="text-sm text-secondary">
                  Showing <strong className="text-primary">{res.items.length}</strong> of <strong className="text-primary">{res.total.toLocaleString()}</strong> movies
                </p>
              </div>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="btn btn-ghost text-sm">
                  <X className="h-3.5 w-3.5" /> Clear filters
                </button>
              )}
            </div>

            <div className={loading ? 'opacity-50 transition' : 'transition'}>
              <MovieGrid movies={res.items} stagger />
            </div>

            {/* Pagination */}
            {res.pages > 1 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-10 flex items-center justify-center gap-4"
              >
                <motion.button
                  className="btn btn-secondary"
                  disabled={f.page <= 1}
                  onClick={() => set({ page: f.page - 1 })}
                  aria-label="Previous page"
                  whileTap={{ scale: 0.98 }}
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </motion.button>
                <span className="text-sm text-secondary px-4">
                  Page {res.page} of {res.pages}
                </span>
                <motion.button
                  className="btn btn-secondary"
                  disabled={f.page >= res.pages}
                  onClick={() => set({ page: f.page + 1 })}
                  aria-label="Next page"
                  whileTap={{ scale: 0.98 }}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </motion.button>
              </motion.div>
            )}
          </>
        )}
      </motion.div>
    </div>
  )
}