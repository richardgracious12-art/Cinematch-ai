import { useState } from 'react'
import { Search, Sparkles, WandSparkles } from 'lucide-react'
import MovieGrid from '../components/MovieGrid'
import { Empty, ErrorBox, Spinner } from '../components/Loader'
import { api } from '../services/api'

const EXAMPLES = [
  'I want a horror movie that is funny too',
  'Feel-good romantic comedy for a date night',
  'Mind-bending science fiction thriller',
  'Animated adventure movie for the whole family',
  'A serious historical war drama',
]

export default function SmartSearch() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const search = async (value = query) => {
    const q = value.trim()
    if (q.length < 2) return
    setQuery(q); setLoading(true); setError(null); setResult(null)
    try { setResult(await api.smartSearch(q, 24)) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
      <div className="max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo/15 px-3 py-1.5 text-sm text-cyan ring-1 ring-indigo/30"><WandSparkles className="h-4 w-4" />Natural-language movie finder</div>
        <h1 className="font-display text-5xl sm:text-6xl">Describe the movie mood.</h1>
        <p className="mt-3 text-mist">Write what you want to watch in your own words. CineMatch extracts genres and keywords, then searches the live TMDB catalogue.</p>
      </div>
      <form className="mt-7 max-w-4xl" onSubmit={(e) => { e.preventDefault(); search() }}>
        <label htmlFor="movie-prompt" className="mb-2 block text-sm font-medium">What kind of movie are you looking for?</label>
        <div className="flex flex-col gap-3 rounded-2xl bg-panel p-3 ring-1 ring-white/10 sm:flex-row">
          <input id="movie-prompt" className="field min-h-12 flex-1 border-0 bg-transparent" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. a funny horror movie with a mystery plot" maxLength={250} />
          <button className="btn btn-primary shrink-0" type="submit" disabled={loading || query.trim().length < 2}>{loading ? 'Finding movies…' : <><Search className="h-4 w-4" />Find my movies</>}</button>
        </div>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">{EXAMPLES.map((example) => <button key={example} className="chip transition hover:bg-white/10" onClick={() => search(example)}>{example}</button>)}</div>
      <div className="mt-10">
        {loading && <Spinner label="Understanding your request and searching TMDB…" />}
        {error && <ErrorBox error={error} retry={() => search()} />}
        {result && !loading && <>
          <div className="mb-5 rounded-2xl bg-panel/60 p-4 ring-1 ring-white/10">
            <div className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-cyan" />I understood your request as</div>
            <p className="mt-1 text-sm text-mist">“{result.query}”</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(result.interpreted_genres || []).map((genre) => <span className="chip" key={genre}>{genre}</span>)}
              {Object.entries(result.filters || {}).map(([key, value]) => <span className="chip" key={key}>{key.replaceAll('_',' ')}: {Array.isArray(value) ? value.join(', ') : value}</span>)}
              {!(result.interpreted_genres || []).length && !Object.keys(result.filters || {}).length && <span className="chip">Keyword relevance</span>}
            </div>
            <p className="mt-3 text-xs text-mist">Smart filters detect supported genres, release years, language, minimum rating and runtime constraints. Results are retrieved live from TMDB; the parser uses deterministic intent extraction rather than a generative LLM.</p>
          </div>
          {result.items?.length ? <><MovieGrid movies={result.items} stagger /><div className="mt-6 grid gap-3 sm:grid-cols-2">{result.items.slice(0, 8).filter(m => m.reason).map(m => <div key={m.id} className="rounded-xl bg-panel/50 p-3 text-xs text-mist ring-1 ring-white/5"><strong className="text-snow">{m.title}:</strong> {m.reason}</div>)}</div></> : <Empty title="No close matches yet">Try naming a genre, mood, theme, or a combination such as “Tamil thrillers after 2020 under 120 minutes”.</Empty>}
        </>}
      </div>
    </div>
  )
}
