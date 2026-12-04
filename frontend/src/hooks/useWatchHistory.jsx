import { useCallback } from 'react'
import { useAccountData } from './useAccountData'

export function useWatchHistory() {
  const { data, updateData } = useAccountData()
  const items = data.history
  const answers = data.answers
  const hasWatched = useCallback((id) => items.some((movie) => Number(movie.id) === Number(id)), [items])
  const answerFor = useCallback((id) => answers[String(id)] ?? null, [answers])
  const markWatched = useCallback((movie, watched) => {
    const id = Number(movie.id)
    updateData('answers', (current) => ({ ...current, [String(id)]: Boolean(watched) }))
    updateData('history', (current) => {
      if (!watched) return current.filter((item) => Number(item.id) !== id)
      const item = {
        id,
        title: movie.title,
        year: movie.year ?? null,
        rating: movie.rating ?? 0,
        genres: movie.genres || [],
        overview: movie.overview || '',
        poster_url: movie.poster_url || null,
        backdrop_url: movie.backdrop_url || null,
        watchedAt: new Date().toISOString(),
      }
      return [item, ...current.filter((entry) => Number(entry.id) !== id)]
    })
  }, [updateData])
  const remove = useCallback((id) => {
    updateData('history', (current) => current.filter((movie) => Number(movie.id) !== Number(id)))
  }, [updateData])
  const clear = useCallback(() => updateData('history', []), [updateData])

  return { items, answers, hasWatched, answerFor, markWatched, remove, clear }
}
