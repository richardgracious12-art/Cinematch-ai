import { useState, useRef, useEffect, useCallback } from 'react'
import { Search, Sparkles, WandSparkles, Mic, MicOff, X, Copy, Share2, Heart, Brain, Zap, Film, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import MovieGrid from '../components/MovieGrid'
import { Empty, ErrorBox, MovieGridSkeleton, SkeletonTitle } from '../components/Loader'
import { useToast } from '../components/Toast'
import { api } from '../services/api'
import { useTheme } from '../hooks/useTheme'

// Gen Z style examples with emojis
const VIBE_EXAMPLES = [
  { text: 'Sad but funny aliens 🛸', tags: ['sci-fi', 'comedy', 'emotional'] },
  { text: 'Cozy mystery for rainy nights ☔', tags: ['mystery', 'cozy', 'atmospheric'] },
  { text: 'Mind-bending sci-fi that hurts my brain 🧠', tags: ['sci-fi', 'thriller', 'complex'] },
  { text: 'Comfort rewatch energy 🛌', tags: ['comfort', 'feel-good', 'nostalgic'] },
  { text: 'Date night but make it chaotic 💀', tags: ['romance', 'comedy', 'chaos'] },
  { text: 'Underrated 2010s indie gems ✨', tags: ['indie', '2010s', 'hidden-gems'] },
  { text: 'Horror that\'s actually scary 👻', tags: ['horror', 'scary', 'psychological'] },
  { text: 'Action with actual stakes 💥', tags: ['action', 'thriller', 'high-stakes'] },
  { text: 'Animated but for adults 🎨', tags: ['animation', 'adult', 'mature'] },
  { text: 'Non-English masterpieces 🌍', tags: ['international', 'critically-acclaimed', 'subtitled'] },
]

const MOOD_PRESETS = [
  { id: 'late-night', label: 'Late Night Scroll', emoji: '🌙', query: 'atmospheric slow-burn movies for 2am' },
  { id: 'comfort', label: 'Comfort Rewatch', emoji: '🛌', query: 'feel-good cozy movies I can watch again' },
  { id: 'brain-hurt', label: 'Brain Melt', emoji: '🧠', query: 'mind-bending plot twists non-linear narrative' },
  { id: 'date-night', label: 'Date Night', emoji: '💑', query: 'romantic comedy chemistry banter' },
  { id: 'adrenaline', label: 'Adrenaline Rush', emoji: '💥', query: 'high-octane action practical effects' },
  { id: 'hidden', label: 'Hidden Gems', emoji: '💎', query: 'underrated hidden gems cult classics' },
]

export default function VibeSearch() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showExamples, setShowExamples] = useState(true)
  const [voiceActive, setVoiceActive] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const [recognizedText, setRecognizedText] = useState('')
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState(false)
  const { theme } = useTheme()
  const toast = useToast()

  const textareaRef = useRef(null)
  const recognitionRef = useRef(null)

  // Check voice support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    setVoiceSupported(!!SpeechRecognition)
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = true
      recognitionRef.current.interimResults = true
      recognitionRef.current.lang = 'en-US'

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = ''
        let interimTranscript = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }
        setRecognizedText(finalTranscript + interimTranscript)
      }

      recognitionRef.current.onerror = (event) => {
        console.warn('Speech recognition error:', event.error)
        setVoiceActive(false)
      }

      recognitionRef.current.onend = () => {
        setVoiceActive(false)
      }
    }
  }, [])

  // Handle URL query param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    if (q) {
      setQuery(q)
      handleSearch(q)
    }
  }, [])

  const handleSearch = useCallback(async (value) => {
    const q = value.trim()
    if (q.length < 2) return

    setQuery(q)
    setShowExamples(false)
    setLoading(true)
    setError(null)
    setResult(null)

    // Update URL without reload
    const url = new URL(window.location.href)
    url.searchParams.set('q', q)
    window.history.replaceState({}, '', url)

    try {
      const res = await api.smartSearch(q, 24)
      setResult(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const startVoice = useCallback(() => {
    if (!recognitionRef.current || voiceActive) return
    setRecognizedText('')
    setVoiceActive(true)
    try {
      recognitionRef.current.start()
    } catch (e) {
      console.warn('Could not start recognition:', e)
      setVoiceActive(false)
    }
  }, [voiceActive])

  const stopVoice = useCallback(() => {
    if (recognitionRef.current && voiceActive) {
      recognitionRef.current.stop()
    }
  }, [voiceActive])

  const handleVoiceResult = useCallback(() => {
    if (recognizedText.trim()) {
      handleSearch(recognizedText)
    }
    stopVoice()
  }, [recognizedText, handleSearch, stopVoice])

  const copyResults = useCallback(async () => {
    if (!result) return
    const text = `🎬 My Vibe Search: "${query}"\n\nTop matches:\n${result.items.slice(0, 5).map((m, i) => `${i + 1}. ${m.title} (${m.year}) — ★ ${m.rating} — ${m.genres.join(', ')}`).join('\n')}\n\nFound via CineMatch AI`
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.')
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      toast.error('Could not copy search results', { description: e.message })
    }
  }, [query, result, toast])

  const shareResults = useCallback(async () => {
    if (!result || !navigator.share) return
    try {
      await navigator.share({
        title: `CineMatch: "${query}"`,
        text: `Found ${result.items.length} movies matching "${query}"`,
        url: window.location.href,
      })
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    } catch (e) {
      if (e.name !== 'AbortError') toast.error('Could not share search results', { description: e.message })
    }
  }, [query, result, toast])

  const handleExampleClick = useCallback((example) => {
    handleSearch(example)
  }, [handleSearch])

  const handleMoodPreset = useCallback((preset) => {
    handleSearch(preset.query)
  }, [handleSearch])

  const clearSearch = useCallback(() => {
    setQuery('')
    setResult(null)
    setError(null)
    setShowExamples(true)
    const url = new URL(window.location.href)
    url.searchParams.delete('q')
    window.history.replaceState({}, '', url)
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-3xl mb-8"
      >
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-500/15 px-3 py-1.5 text-sm font-medium border border-brand-500/30" style={{ color: 'var(--brand-400)' }}>
          <WandSparkles className="h-4 w-4" /> Vibe Check — Natural Language Movie Finder
        </div>
        <h1 className="text-display text-display-xl text-primary">Describe your perfect night.</h1>
        <p className="mt-3 text-secondary text-base max-w-xl">
          No keywords. No filters. Just vibes: <span className="text-primary font-medium">"crying at 2am but make it funny"</span>
        </p>
      </motion.div>

      {/* Mood Presets */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="mb-6"
      >
        <div className="flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />
          <span className="text-sm font-medium text-secondary">Quick moods</span>
        </div>
        <div className="flex flex-wrap gap-2" role="list" aria-label="Mood presets">
          {MOOD_PRESETS.map((preset, i) => (
            <motion.button
              key={preset.id}
              onClick={() => handleMoodPreset(preset)}
              className="chip chip-brand group-hover:chip-pink transition-all"
              role="listitem"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
            >
              <span role="img" aria-hidden>{preset.emoji}</span>
              {preset.label}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Search Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="mb-6"
      >
        <form onSubmit={(e) => { e.preventDefault(); handleSearch(query) }}>
          <label htmlFor="vibe-input" className="sr-only">Describe your movie vibe</label>
          <div className="relative">
            <div className="relative rounded-2xl bg-surface-800/50 p-1.5 ring-1 ring-white/10 focus-within:ring-brand-500 focus-within:ring-2 transition-all duration-200">
              <div className="relative flex items-center gap-3 rounded-xl bg-surface-900/50 px-4 py-3">
                <Search className="h-5 w-5 text-muted shrink-0" aria-hidden />
                <textarea
                  ref={textareaRef}
                  id="vibe-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSearch(query) }}}
                  placeholder="e.g. a funny horror movie with a mystery plot"
                  maxLength={300}
                  rows={1}
                  className="flex-1 bg-transparent text-base text-primary placeholder:text-muted/60 focus:outline-none resize-none min-h-[20px] max-h-40"
                  style={{ lineHeight: '1.5' }}
                  aria-label="Describe your movie vibe"
                />
                <div className="flex items-center gap-1 shrink-0">
                  {voiceSupported && (
                    <button
                      type="button"
                      onClick={voiceActive ? stopVoice : startVoice}
                      onMouseUp={voiceActive ? handleVoiceResult : undefined}
                      className="p-2 rounded-xl transition-colors"
                      style={{ color: voiceActive ? 'var(--pop-pink)' : 'var(--text-muted)' }}
                      aria-label={voiceActive ? 'Stop voice input' : 'Start voice input'}
                      aria-pressed={voiceActive}
                    >
                      {voiceActive ? <Mic className="h-5 w-5 animate-pulse" /> : <MicOff className="h-5 w-5" />}
                    </button>
                  )}
                  {query && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="p-2 rounded-xl hover:bg-white/5 transition-colors text-muted hover:text-secondary"
                      aria-label="Clear search"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading || query.trim().length < 2}
                    className="btn btn-primary shrink-0 ml-1"
                    aria-label="Search movies"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" /> Find Movies
                      </>
                    )}
                  </button>
                </div>
              </div>
              {voiceActive && recognizedText && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="absolute bottom-full left-0 right-0 mb-2 px-4 py-2 text-xs text-brand-400 bg-surface-800/90 rounded-xl ring-1 ring-brand-500/30 shadow-lg"
                >
                  Listening: <span className="font-mono">"{recognizedText}"</span>
                </motion.div>
              )}
            </div>
          </div>
        </form>

        {/* Character count */}
        <div className="mt-2 flex items-center justify-between">
          <div className="text-xs text-muted">
            {query.length}/300
          </div>
          <div className="flex items-center gap-4 text-xs text-muted">
            <span>Powered by deterministic intent extraction</span>
            <Brain className="h-3 w-3" />
          </div>
        </div>
      </motion.div>

      {/* Example Chips */}
      <AnimatePresence mode="wait">
        {showExamples && !loading && !result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="mb-8"
          >
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--brand-400)' }} />
              <span className="text-sm font-medium text-secondary">Try these vibes</span>
            </div>
            <div className="flex flex-wrap gap-2" role="list" aria-label="Example searches">
              {VIBE_EXAMPLES.map((example, i) => (
                <motion.button
                  key={example.text}
                  onClick={() => handleExampleClick(example.text)}
                  className="chip group-hover:chip-pink transition-all"
                  role="listitem"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 + i * 0.03 }}
                >
                  {example.text}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence mode="wait">
        {loading && !result && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="py-16"
          >
            <MovieGridSkeleton count={8} />
          </motion.div>
        )}

        {error && !loading && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10"
          >
            <ErrorBox error={error} retry={() => handleSearch(query)} title="Vibe check failed" />
          </motion.div>
        )}

        {result && !loading && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mt-10"
          >
            {/* Interpretation Card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-6 rounded-2xl p-5 ring-1 ring-white/10"
              style={{ background: 'linear-gradient(135deg, var(--surface-800), var(--brand-900/30))' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/20">
                    <Sparkles className="h-5 w-5" style={{ color: 'var(--brand-400)' }} />
                  </div>
                  <div>
                    <p className="font-semibold text-primary">I understood your vibe as</p>
                    <p className="text-sm text-secondary">"{result.query}"</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {(result.interpreted_genres || []).map((genre) => (
                    <span key={genre} className="chip chip-brand">{genre}</span>
                  ))}
                  {Object.entries(result.filters || {}).map(([key, value]) => (
                    <span key={key} className="chip chip-brand">
                      {key.replaceAll('_', ' ')}: {Array.isArray(value) ? value.join(', ') : value}
                    </span>
                  ))}
                  {!(result.interpreted_genres || []).length && !Object.keys(result.filters || {}).length && (
                    <span className="chip chip-brand">Keyword relevance</span>
                  )}
                </div>
              </div>
              <p className="mt-4 text-xs text-muted">
                Smart filters detect genres, years, language, rating &amp; runtime. Results from live TMDB catalog.
                <span className="ml-2" role="img" aria-hidden>✨</span>
              </p>
            </motion.div>

            {/* Action Bar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mb-6 flex flex-wrap items-center gap-3"
            >
              <span className="text-sm font-medium text-secondary">
                Found <strong className="text-primary">{result.items?.length || 0}</strong> matches
              </span>
              {result.items && result.items.length > 0 && (
                <>
                  <button onClick={copyResults} className="btn btn-ghost text-xs" aria-label="Copy results">
                    <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button onClick={shareResults} disabled={!navigator.share} className="btn btn-ghost text-xs" aria-label="Share results">
                    <Share2 className="h-3.5 w-3.5" /> {shared ? 'Shared!' : 'Share'}
                  </button>
                </>
              )}
            </motion.div>

            {/* Movie Grid */}
            {result.items?.length ? (
              <>
                <MovieGrid movies={result.items} stagger badge={(m) => m.similarity ? `${m.similarity}% match` : undefined} />
                {/* Reasons */}
                {result.items.slice(0, 8).filter(m => m.reason).length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {result.items.slice(0, 8).filter(m => m.reason).map((m) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 }}
                        className="rounded-xl p-3 ring-1 ring-white/5 transition-hover:bg-white/5"
                        style={{ background: 'var(--surface-800/50)' }}
                      >
                        <strong className="text-primary block mb-1 line-clamp-1">{m.title}</strong>
                        <p className="text-xs text-secondary">{m.reason}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </>
            ) : (
              <Empty
                title="No close matches yet 🤷"
                icon={Film}
                action={<button className="btn btn-primary" onClick={() => setShowExamples(true)}>Show example vibes</button>}
              >
                Try naming a genre, mood, theme, or combo like <strong className="text-primary">"Tamil thrillers after 2020 under 120 min"</strong>
              </Empty>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tech explanation */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-20 rounded-3xl p-6 ring-1 ring-white/10"
        style={{ background: 'var(--surface-800/50)' }}
      >
        <h2 className="text-display text-display-sm text-primary">How Vibe Check works</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-700/50)' }}>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/20 mb-3">
              <Brain className="h-5 w-5" style={{ color: 'var(--brand-400)' }} />
            </div>
            <h3 className="font-semibold text-primary">Intent Extraction</h3>
            <p className="mt-1 text-xs text-secondary">Deterministic parser extracts genres, moods, constraints — no LLM hallucinations.</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-700/50)' }}>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-pop-orange/20 mb-3">
              <Zap className="h-5 w-5" style={{ color: 'var(--pop-orange)' }} />
            </div>
            <h3 className="font-semibold text-primary">TF-IDF + Cosine</h3>
            <p className="mt-1 text-xs text-secondary">Movie metadata vectorized; similarity measured by vector angle, not keywords.</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-700/50)' }}>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-pop-green/20 mb-3">
              <Film className="h-5 w-5" style={{ color: 'var(--pop-green)' }} />
            </div>
            <h3 className="font-semibold text-primary">Live TMDB Data</h3>
            <p className="mt-1 text-xs text-secondary">Always current catalog, real posters, trailers &amp; where-to-watch links.</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-700/50)' }}>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-pop-pink/20 mb-3">
              <Heart className="h-5 w-5" style={{ color: 'var(--pop-pink)' }} />
            </div>
            <h3 className="font-semibold text-primary">Privacy First</h3>
            <p className="mt-1 text-xs text-secondary">No account needed. History stored locally. Your vibes stay yours.</p>
          </div>
        </div>
      </motion.section>
    </div>
  )
}