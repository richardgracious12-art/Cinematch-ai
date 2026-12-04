import { motion } from 'framer-motion'
import { Film, Search, Sparkles, Popcorn } from 'lucide-react'

export function Spinner({ label = 'Loading…', size = 'md' }) {
  const sizes = {
    sm: 'h-2 w-2',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
    xl: 'h-6 w-6',
  }
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-secondary" role="status">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={`${sizes[size]} rounded-full`}
            style={{ background: 'var(--brand-500)' }}
            animate={{ y: [0, -10, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}
          />
        ))}
      </div>
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 min-h-[60vh] px-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="relative"
      >
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-pop-pink animate-pulse-glow flex items-center justify-center">
          <Film className="h-10 w-10 text-primary" />
        </div>
        <motion.div
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
          style={{ background: 'var(--brand-500)' }}
          animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0.2, 0.6] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        />
      </motion.div>
      <div className="text-center">
        <p className="text-display text-display-sm text-gradient-brand">Finding your next obsession…</p>
        <p className="mt-2 text-secondary text-sm max-w-xs">
          Our AI is scanning the multiverse of cinema to match your vibe perfectly.
        </p>
      </div>
      <div className="flex gap-2" aria-hidden>
        {[Popcorn, Search, Sparkles].map((Icon, i) => (
          <motion.span
            key={i}
            className="h-5 w-5 text-muted/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 0.5, y: 0 }}
            transition={{ delay: 0.3 + i * 0.15, repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          >
            <Icon className="h-full w-full" />
          </motion.span>
        ))}
      </div>
    </div>
  )
}

export function Empty({ title, children, icon: Icon = Search, action }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center px-4">
      <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-surface-700/50 flex items-center justify-center">
        <Icon className="h-8 w-8 text-muted" />
      </div>
      <h3 className="text-display text-display-sm text-primary">{title}</h3>
      <p className="mt-2 text-secondary text-sm">{children}</p>
      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}
    </div>
  )
}

export function ErrorBox({ error, retry, title = 'Something went wrong' }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl p-6 text-center border border-red-400/30 bg-surface-800/50" role="alert">
      <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
        <Search className="h-6 w-6 text-red-400" />
      </div>
      <h3 className="text-heading-md text-primary">{title}</h3>
      <p className="mt-2 text-secondary text-sm">{error}</p>
      {retry && (
        <button className="btn btn-primary mt-4" onClick={retry}>
          <Search className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  )
}

/* Skeleton Loaders */
export function Skeleton({ className = '', style, ...props }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ ...style, backgroundSize: '200% 100%' }}
      {...props}
    />
  )
}

export function SkeletonText({ lines = 1, className = '' }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="skeleton-text h-4 rounded" style={{ width: i === lines - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  )
}

export function SkeletonTitle({ className = '' }) {
  return <Skeleton className={`skeleton-title h-6 rounded ${className}`} style={{ width: '50%' }} />
}

export function SkeletonCard({ className = '' }) {
  return <Skeleton className={`skeleton-card aspect-[2/3] rounded-2xl ${className}`} />
}

export function SkeletonAvatar({ size = 'md', className = '' }) {
  const sizes = { sm: 'h-8 w-8', md: 'h-12 w-12', lg: 'h-16 w-16', xl: 'h-24 w-24' }
  return <Skeleton className={`skeleton-avatar rounded-full ${sizes[size]} ${className}`} />
}

export function MovieCardSkeleton({ className = '' }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`group relative aspect-[2/3] overflow-hidden rounded-2xl ${className}`}
    >
      <SkeletonCard />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-surface-900 via-surface-900/80 to-transparent p-3 pt-16">
        <SkeletonTitle className="mb-2" style={{ width: '80%' }} />
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16 rounded skeleton-text" />
          <Skeleton className="h-3 w-12 rounded skeleton-text" />
        </div>
      </div>
    </motion.article>
  )
}

export function MovieGridSkeleton({ count = 6, className = '' }) {
  return (
    <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <MovieCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function HeroSkeleton() {
  return (
    <section className="relative isolate flex min-h-[88vh] items-end overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/30 via-surface-900 to-pop-pink/10 animate-pulse-glow" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-surface-900 via-transparent to-surface-900/60" />
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-32 sm:px-6">
        <div className="max-w-2xl">
          <Skeleton className="h-4 w-32 rounded-full skeleton-text mb-3" />
          <SkeletonTitle style={{ width: '90%' }} className="mb-4" />
          <SkeletonTitle style={{ width: '70%' }} className="mb-4" />
          <SkeletonText lines={3} className="mb-6" />
          <div className="flex gap-3">
            <Skeleton className="h-11 w-36 rounded-full skeleton-text" />
            <Skeleton className="h-11 w-40 rounded-full skeleton-text" />
          </div>
        </div>
      </div>
    </section>
  )
}

export function SectionSkeleton({ title = true, items = 4, className = '' }) {
  return (
    <section className={className}>
      {title && (
        <div className="mb-5 flex items-end justify-between">
          <SkeletonTitle style={{ width: '40%' }} />
          <Skeleton className="h-5 w-24 rounded-full skeleton-text" />
        </div>
      )}
      <MovieGridSkeleton count={items} />
    </section>
  )
}