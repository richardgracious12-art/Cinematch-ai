import { useEffect, useState } from 'react'
import { Gem, RefreshCw } from 'lucide-react'
import MovieGrid from '../components/MovieGrid'
import { Empty, ErrorBox, Spinner } from '../components/Loader'
import { api } from '../services/api'

export default function HiddenGems() {
  const [genre,setGenre]=useState(''); const [result,setResult]=useState(null); const [loading,setLoading]=useState(true); const [error,setError]=useState(null)
  const load=()=>{setLoading(true);setError(null);api.hiddenGems(genre,24).then(setResult).catch(e=>setError(e.message)).finally(()=>setLoading(false))}
  useEffect(()=>{load()},[genre]) // eslint-disable-line
  return <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6"><div className="max-w-3xl"><span className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber/10 px-3 py-1.5 text-sm text-amber"><Gem className="h-4 w-4"/>Beyond the blockbusters</span><h1 className="font-display text-5xl sm:text-6xl">Hidden gems.</h1><p className="mt-3 text-mist">Discover well-rated movies with comparatively modest popularity. These are candidates, not a guarantee of quality—ratings and vote counts vary.</p></div>
    <div className="mt-6 flex flex-wrap gap-3"><select className="field max-w-xs" value={genre} onChange={e=>setGenre(e.target.value)}><option value="">All genres</option>{['Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Mystery','Romance','Science Fiction','Thriller','War','Western'].map(g=><option key={g}>{g}</option>)}</select><button className="btn btn-ghost" onClick={load}><RefreshCw className="h-4 w-4"/>Refresh gems</button></div>
    <div className="mt-8">{loading?<Spinner label="Finding overlooked movies…"/>:error?<ErrorBox error={error} retry={load}/>:result?.items?.length?<><p className="mb-5 text-sm text-mist">{result.total?.toLocaleString?.()||result.items.length} catalogue matches · showing a curated page</p><MovieGrid movies={result.items} stagger/></>:<Empty title="No hidden gems found">Try another genre.</Empty>}</div>
  </div>
}
