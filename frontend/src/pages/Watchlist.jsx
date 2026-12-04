import { Link } from 'react-router-dom'
import { Trash2, Sparkles, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import MovieGrid from '../components/MovieGrid'
import { Empty } from '../components/Loader'
import { useWatchlist } from '../hooks/useWatchlist'

export default function Watchlist() {
  const { items, toggle } = useWatchlist()
  const [prompt, setPrompt] = useState('')
  const [prioritize, setPrioritize] = useState(false)
  const ranked = useMemo(() => {
    if (!prioritize || !prompt.trim()) return items
    const terms = prompt.toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2)
    const genreAliases = { funny: 'comedy', scary: 'horror', romantic: 'romance', space: 'science fiction', suspense: 'thriller' }
    const normalized = terms.map(t => genreAliases[t] || t)
    return [...items].map((m, i) => ({ m, i, score: normalized.reduce((n, t) => n + ((m.genres || []).some(g => g.toLowerCase().includes(t)) ? 4 : 0) + ((m.title || '').toLowerCase().includes(t) ? 2 : 0) + ((m.overview || '').toLowerCase().includes(t) ? 1 : 0), 0) })).sort((a,b)=>b.score-a.score || a.i-b.i).map(x=>x.m)
  }, [items, prompt, prioritize])
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <div><h1 className="font-display text-5xl">Watchlist</h1><p className="mt-1 text-mist">{items.length} saved on this device</p></div>
        {items.length > 0 && <button className="btn btn-ghost" onClick={() => items.forEach(toggle)}><Trash2 className="h-4 w-4" />Clear all</button>}
      </div>
      {items.length > 0 && <div className="mt-6 rounded-2xl bg-panel/70 p-4 ring-1 ring-white/10"><label className="mb-2 block text-sm font-semibold"><Sparkles className="mr-1 inline h-4 w-4 text-cyan"/>AI watchlist priority</label><p className="mb-3 text-xs text-mist">Describe tonight's vibe to rank saved movies using their available genres, titles and plot summaries.</p><form className="flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();setPrioritize(true)}}><input className="field flex-1" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="e.g. psychological thriller, mind-bending sci-fi"/><button className="btn btn-primary" type="submit" disabled={!prompt.trim()}><Search className="h-4 w-4"/>Prioritize</button><button className="btn btn-ghost" type="button" onClick={()=>{setPrompt('');setPrioritize(false)}}>Reset</button></form></div>}
      <div className="mt-8">
        {items.length === 0
          ? <Empty title="Your watchlist is waiting for its first movie.">Save movies from <Link to="/explore" className="text-cyan underline">Explore</Link> or from AI recommendations.</Empty>
          : <><p className="mb-4 text-xs text-mist">{prioritize ? `Ranked for: “${prompt}” · matching is based on available metadata.` : 'Saved movies appear in the order you added them.'}</p><MovieGrid movies={ranked} /></>}
      </div>
    </div>
  )
}
