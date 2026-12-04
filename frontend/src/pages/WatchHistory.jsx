import { Clock3, Trash2 } from 'lucide-react'
import MovieGrid from '../components/MovieGrid'
import { Empty } from '../components/Loader'
import { useWatchHistory } from '../hooks/useWatchHistory'
import { Link } from 'react-router-dom'

export default function WatchHistory() {
  const { items, remove, clear } = useWatchHistory()
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><div className="mb-2 flex items-center gap-2 text-cyan"><Clock3 className="h-5 w-5" />Your viewing timeline</div><h1 className="font-display text-5xl">Watch History</h1><p className="mt-2 text-mist">{items.length} watched {items.length === 1 ? 'movie' : 'movies'} saved on this device.</p></div>
        {items.length > 0 && <button className="btn btn-ghost self-start sm:self-auto" onClick={() => { if (window.confirm('Clear your watch history?')) clear() }}><Trash2 className="h-4 w-4" />Clear history</button>}
      </div>
      <div className="mt-8">
        {items.length ? <div className="space-y-4">
          <div className="flex flex-wrap gap-2">{items.slice(0, 5).map((m) => <button key={m.id} onClick={() => remove(m.id)} title={`Remove ${m.title} from history`} className="chip hover:bg-white/10">{m.title} ×</button>)}</div>
          <MovieGrid movies={items} stagger />
        </div> : <Empty title="Your movie journey starts here">Open a movie and answer “Have you watched this movie?” to build your history. CineMatch uses it to suggest more relevant films. <Link to="/explore" className="text-cyan underline">Explore movies</Link>.</Empty>}
      </div>
    </div>
  )
}
