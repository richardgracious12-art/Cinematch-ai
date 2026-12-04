import { useCallback } from 'react'
import { useAccountData } from './useAccountData'

export function useMovieFeedback() {
  const { data, updateData } = useAccountData()
  const feedback = data.feedback
  const feedbackFor = useCallback((id) => feedback[String(id)]?.value || null, [feedback])
  const setFeedback = useCallback((movie, value) => updateData('feedback', (current) => {
    const next = { ...current }
    const key = String(movie.id)
    if (next[key]?.value === value) delete next[key]
    else {
      next[key] = {
        value,
        id: movie.id,
        title: movie.title,
        genres: movie.genres || [],
        overview: movie.overview || '',
        year: movie.year || null,
        rating: movie.rating || 0,
        poster_url: movie.poster_url || null,
        popularity: movie.popularity || 0,
        updatedAt: new Date().toISOString(),
      }
    }
    return next
  }), [updateData])
  const rankMovies = useCallback((movies) => {
    const liked = Object.values(feedback).filter((item) => item.value === 'like')
    const disliked = Object.values(feedback).filter((item) => item.value === 'dislike')
    const watched = new Set(Object.values(feedback).filter((item) => item.value === 'watched').map((item) => Number(item.id)))
    const weights = (items) => {
      const result = {}
      items.forEach((movie) => (movie.genres || []).forEach((genre) => {
        result[genre] = (result[genre] || 0) + 1
      }))
      return result
    }
    const good = weights(liked)
    const bad = weights(disliked)
    return [...movies].map((movie, index) => {
      const genres = movie.genres || []
      const boost = genres.reduce((score, genre) => score + (good[genre] || 0) * 0.12 - (bad[genre] || 0) * 0.22, 0)
      return {
        movie,
        index,
        score: Number(movie.similarity || 0) + boost * 100 - (watched.has(Number(movie.id)) ? 1000 : 0),
      }
    }).sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.movie)
  }, [feedback])

  return { feedback, feedbackFor, setFeedback, rankMovies }
}
