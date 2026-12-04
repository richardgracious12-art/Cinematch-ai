import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Film, Loader2, Search, Sparkles, X } from 'lucide-react'
import useDebounce from '../hooks/useDebounce'
import { api } from '../services/api'
import { optimizeTmdbImage } from '../utils/tmdbImages'

export default function SearchBar({ onSelect, placeholder = 'Search movies by title…', autoFocus = false, className = '' }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [error, setError] = useState(null)
  const dq = useDebounce(q)
  const box = useRef(null)

  useEffect(() => {
    if (dq.trim().length < 2) { setResults([]); setLoading(false); return }
    let live = true
    setLoading(true)
    setError(null)
    api.search(dq.trim()).then((r) => live && setResults(r)).catch((e) => live && setError(e.message)).finally(() => live && setLoading(false))
    return () => { live = false }
  }, [dq])

  useEffect(() => {
    const h = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const pick = (m) => { setOpen(false); setQ(''); setResults([]); onSelect(m) }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && results[active >= 0 ? active : 0]) pick(results[active >= 0 ? active : 0])
    else if (e.key === 'Escape') setOpen(false)
  }
  const show = open && q.trim().length >= 2

  return (
    <div ref={box} className={`relative ${className}`}>
      <div className="flex items-center gap-3 rounded-full bg-surface-800/50 px-5 py-3 ring-1 ring-white/10 backdrop-blur focus-within:ring-2 focus-within:ring-brand-500 transition-all duration-200">
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--brand-500)' }} />
        ) : (
          <Search className="h-5 w-5 text-muted" aria-hidden />
        )}
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={placeholder}
          aria-label="Search movies"
          role="combobox"
          aria-expanded={show}
          aria-autocomplete="list"
          className="w-full bg-transparent text-base text-primary placeholder:text-muted/60 focus:outline-none"
        />
        {q && (
          <button
            onClick={() => { setQ(''); setResults([]); setOpen(false) }}
            className="p-1 rounded-full hover:bg-white/5 transition-colors text-muted hover:text-secondary"
            aria-label="Clear search"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {show && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            role="listbox"
            className="absolute z-50 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl p-1.5 shadow-2xl ring-1 ring-white/10"
            style={{ background: 'var(--surface-800)' }}
          >
            {error && (
              <li className="px-4 py-3 text-sm" style={{ color: 'var(--pop-pink)' }}>
                Search failed: {error}
              </li>
            )}
            {!error && !loading && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-secondary text-center">
                No movies match &ldquo;{q.trim()}&rdquo;.
              </li>
            )}
            {results.map((m, i) => (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.025 }}
                role="option"
                aria-selected={i === active}
              >
                <button
                  onClick={() => pick(m)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition ${i === active ? 'bg-brand-500/15' : 'hover:bg-white/5'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="relative grid h-10 w-7 shrink-0 place-items-center overflow-hidden rounded bg-gradient-to-br from-brand-900 to-pop-pink/30 ring-1 ring-white/10" aria-hidden="true">
                      <Film className="h-4 w-4 text-white/50" />
                      {m.poster_url && (
                        <img
                          src={optimizeTmdbImage(m.poster_url)}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      )}
                    </span>
                    <span className="truncate font-medium text-primary">{m.title}</span>
                  </div>
                  <span className="shrink-0 text-xs text-secondary">{m.year ?? ''} &middot; &starf; {m.rating}</span>
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}