import { useState } from 'react'
import { Film } from 'lucide-react'
import useMedia from '../hooks/useMedia'
import { optimizeTmdbImage } from '../utils/tmdbImages'

function hue(title = '') {
  let h = 0
  for (const c of title) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

export function FallbackPoster({ movie, className = '' }) {
  const h = hue(movie.title)
  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden p-4 text-center ${className}`}
      style={{ background: `linear-gradient(160deg, hsl(${h} 45% 22%), #0F172A 70%)` }} role="img" aria-label={`${movie.title} poster unavailable`}>
      <Film className="h-6 w-6 text-white/40" aria-hidden />
      <span className="font-display text-2xl leading-tight text-snow/90">{movie.title}</span>
      {movie.year && <span className="text-xs text-mist">{movie.year}</span>}
    </div>
  )
}

export default function Poster({ movie, className = '', loading = 'lazy' }) {
  const media = useMedia(movie.id, { poster: movie.poster_url || null, backdrop: movie.backdrop_url || null })
  const [imageState, setImageState] = useState({ src: null, status: 'pending' })
  const [failedState, setFailedState] = useState({ movieId: movie.id, sources: [] })
  const failedSources = failedState.movieId === movie.id ? failedState.sources : []
  const image = [media?.poster, media?.backdrop].find((source) => source && !failedSources.includes(source))
  const imageUrl = optimizeTmdbImage(image)
  const loaded = imageState.src === imageUrl && imageState.status === 'loaded'

  if (!image) return <FallbackPoster movie={movie} className={className} />
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {!loaded && <FallbackPoster movie={movie} />}
      <img
        src={imageUrl}
        alt={`${movie.title} ${image === media?.poster ? 'poster' : 'artwork'}`}
        loading={loading}
        decoding="async"
        onError={() => {
          setFailedState((current) => {
            const sources = current.movieId === movie.id ? current.sources : []
            return { movieId: movie.id, sources: sources.includes(image) ? sources : [...sources, image] }
          })
        }}
        onLoad={() => setImageState({ src: imageUrl, status: 'loaded' })}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
