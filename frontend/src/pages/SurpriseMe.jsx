import { useState } from 'react'
import { Dices, Sparkles, RefreshCw } from 'lucide-react'
import MovieCard from '../components/MovieCard'
import { ErrorBox, Spinner, Empty } from '../components/Loader'
import { api } from '../services/api'

export default function SurpriseMe() {
  const [movie, setMovie] = useState(null)
  const [genre, setGenre] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const pick = async () => {
    setLoading(true); setError(null)
    try { setMovie(await api.surprise(genre, 6)) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  return <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
    <div className="max-w-3xl"><span className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo/15 px-3 py-1.5 text-sm text-cyan"><Dices className="h-4 w-4"/>Serendipity mode</span><h1 className="font-display text-5xl sm:text-6xl">Surprise me.</h1><p className="mt-3 text-mist">Let CineMatch choose a movie from a live TMDB discovery pool. Add a genre if you want a little direction.</p></div>
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"><select className="field max-w-xs" value={genre} onChange={e=>setGenre(e.target.value)}><option value="">Any genre</option>{['Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Mystery','Romance','Science Fiction','Thriller','War','Western'].map(g=><option key={g}>{g}</option>)}</select><button className="btn btn-primary" onClick={pick} disabled={loading}><Sparkles className="h-4 w-4"/>{loading?'Finding a surprise…':'Pick a movie for me'}</button></div>
    <div className="mt-8">{loading&&<Spinner label="Shuffling live movie picks…"/>}{error&&<ErrorBox error={error} retry={pick} />}{movie&&!loading&&<div className="max-w-sm"><MovieCard movie={movie} /><p className="mt-3 text-sm text-mist">{movie.reason}</p><button className="btn btn-ghost mt-4" onClick={pick}><RefreshCw className="h-4 w-4"/>Try another</button></div>}{!movie&&!loading&&!error&&<Empty title="Your next favourite is one click away">Choose a genre or let the full catalogue surprise you.</Empty>}</div>
  </div>
}
