import { useCallback } from 'react'
import { useAccountData } from './useAccountData'

export function useWatchlist() {
  const { data, updateData } = useAccountData()
  const items = data.watchlist
  const has = useCallback((id) => items.some((movie) => movie.id === id), [items])
  const toggle = useCallback((movie) => updateData('watchlist', (current) =>
    current.some((item) => item.id === movie.id)
      ? current.filter((item) => item.id !== movie.id)
      : [...current, {
        id: movie.id,
        title: movie.title,
        year: movie.year,
        rating: movie.rating,
        genres: movie.genres,
        overview: movie.overview,
      }]), [updateData])

  return { items, has, toggle }
}
