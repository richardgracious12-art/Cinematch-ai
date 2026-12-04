import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, X } from 'lucide-react'

export default function TrailerModal({ open, onClose, youtubeKey, title, configured, loading = false, error }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[600] grid place-items-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={`${title} trailer`}>
          <motion.div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-panel ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}>
            <div className="flex items-center justify-between px-5 py-3">
              <h2 className="truncate font-semibold">{title} — Trailer</h2>
              <button onClick={onClose} aria-label="Close trailer" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            {loading ? (
              <div className="flex aspect-video items-center justify-center gap-3 text-secondary">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading trailer…
              </div>
            ) : error ? (
              <div className="px-6 py-14 text-center text-secondary">{error}</div>
            ) : youtubeKey ? (
              <div className="aspect-video">
                <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`} title={`${title} trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            ) : (
              <div className="px-6 py-14 text-center text-mist">
                {configured
                  ? 'No official trailer is available for this movie.'
                  : 'Trailers need a free TMDB API key. Add TMDB_API_KEY to backend/.env and restart the backend.'}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
