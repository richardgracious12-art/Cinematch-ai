import { useEffect, useState } from 'react'
import { getMedia } from '../services/api'

export default function useMedia(id, initial = null) {
  const [media, setMedia] = useState(initial)
  useEffect(() => {
    let live = true
    if (initial && (initial.poster || initial.backdrop)) {
      setMedia(initial)
      return () => { live = false }
    }
    setMedia(null)
    if (id) getMedia(id).then((m) => live && setMedia(m))
    return () => { live = false }
  }, [id, initial?.poster, initial?.backdrop, initial?.trailer])
  return media
}
