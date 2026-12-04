import { motion } from 'framer-motion'
import { Sparkles, AlertTriangle, SearchX } from 'lucide-react'
import { gridClass } from './MovieGrid.jsx'

export function SkeletonGrid({ count = 10 }) {
  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-2xl bg-card">
          <div className="aspect-[2/3] bg-navy" />
          <div className="space-y-2 p-3"><div className="h-3 w-3/4 rounded bg-navy" /><div className="h-3 w-1/2 rounded bg-navy" /></div>
        </div>
      ))}
    </div>
  )
}

export function AILoader({ text = 'AI is analysing movie features and finding similar movies...' }) {
  return (
    <div className="flex flex-col items-center gap-5 py-16 text-center" role="status">
      <div className="relative h-16 w-16">
        <motion.span className="absolute inset-0 rounded-full border-2 border-primary/40"
          animate={{ scale: [1, 1.8], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />
        <motion.span className="absolute inset-0 rounded-full border-2 border-t-cyan border-r-transparent border-b-primary border-l-transparent"
          animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }} />
        <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-amber" />
      </div>
      <p className="max-w-md px-4 text-sm text-muted">{text}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
      <AlertTriangle className="h-8 w-8 text-red-400" />
      <p className="text-sm text-red-200">{message}</p>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function EmptyState({ title, text, children }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <SearchX className="h-10 w-10 text-muted" />
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {text && <p className="text-sm text-muted">{text}</p>}
      {children}
    </div>
  )
}
