import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../services/api.js'

const Ctx = createContext(null)
export const useWatchlist = () => useContext(Ctx)

export function WatchlistProvider({ children }) {
  const [ids, setIds] = useState([])

  useEffect(() => {
    api.watchlist().then((d) => setIds(d.ids)).catch(() => {})
  }, [])

  const toggle = useCallback(async (id) => {
    const has = ids.includes(id)
    setIds((cur) => (has ? cur.filter((x) => x !== id) : [id, ...cur])) // optimistic
    try {
      const d = has ? await api.removeWatch(id) : await api.addWatch(id)
      setIds(d.ids)
    } catch {
      setIds((cur) => (has ? [id, ...cur] : cur.filter((x) => x !== id))) // roll back
    }
  }, [ids])

  return <Ctx.Provider value={{ ids, toggle, has: (id) => ids.includes(id) }}>{children}</Ctx.Provider>
}
