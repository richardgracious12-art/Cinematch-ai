import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle2, AlertCircle, Info, Loader2 } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random()
    const newToast = {
      id,
      type: 'info',
      duration: 4000,
      ...toast,
    }
    setToasts(prev => [...prev, newToast])
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Convenience methods
  const toast = {
    success: (message, options) => addToast({ type: 'success', message, ...options }),
    error: (message, options) => addToast({ type: 'error', message, ...options }),
    info: (message, options) => addToast({ type: 'info', message, ...options }),
    warning: (message, options) => addToast({ type: 'warning', message, ...options }),
    loading: (message, options) => addToast({ type: 'loading', message, duration: 0, ...options }),
    dismiss: removeToast,
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastsContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

function ToastsContainer({ toasts, onDismiss }) {
  return (
    <AnimatePresence>
      <div className="fixed bottom-6 right-6 z-[700] flex flex-col gap-2 pointer-events-none" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </div>
    </AnimatePresence>
  )
}

function ToastItem({ toast, onDismiss }) {
  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
    warning: AlertCircle,
    loading: Loader2,
  }

  const colors = {
    success: 'bg-pop-green/20 border-pop-green/30 text-pop-green',
    error: 'bg-red-500/20 border-red-500/30 text-red-400',
    info: 'bg-brand-500/20 border-brand-500/30 text-brand-400',
    warning: 'bg-pop-orange/20 border-pop-orange/30 text-pop-orange',
    loading: 'bg-brand-500/20 border-brand-500/30 text-brand-400',
  }

  const Icon = icons[toast.type] || Info

  return (
    <motion.div
      initial={{ opacity: 0, x: 100, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 shadow-xl border min-w-[280px] max-w-[420px] ${colors[toast.type]}`}
      style={{ background: 'var(--surface-800)' }}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0 mt-0.5">
        {toast.type === 'loading' ? (
          <Icon className="h-5 w-5 animate-spin" />
        ) : (
          <Icon className="h-5 w-5" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-primary">{toast.message}</p>
        {toast.description && (
          <p className="mt-1 text-xs text-secondary">{toast.description}</p>
        )}
        {toast.action && (
          <button
            onClick={() => { toast.action(); onDismiss(toast.id) }}
            className="mt-2 text-xs font-medium underline hover:no-underline"
            style={{ color: toast.type === 'error' ? 'var(--pop-pink)' : 'var(--brand-400)' }}
          >
            {toast.actionLabel || 'Action'}
          </button>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 p-1 rounded-lg hover:bg-white/5 transition-colors text-secondary hover:text-primary"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  )
}

// Hook for managing a single loading toast
export function useLoadingToast() {
  const toast = useToast()
  const loadingId = useRef(null)

  const showLoading = useCallback((message, description) => {
    if (loadingId.current) {
      // Update existing
      return
    }
    loadingId.current = toast.loading(message, { description })
    return loadingId.current
  }, [toast])

  const hideLoading = useCallback((successMessage, successDescription) => {
    if (loadingId.current) {
      toast.dismiss(loadingId.current)
      loadingId.current = null
    }
    if (successMessage) {
      toast.success(successMessage, { description: successDescription })
    }
  }, [toast])

  const updateLoading = useCallback((message, description) => {
    // Would need a more complex implementation to update existing toast
    // For now, just show new one
    if (loadingId.current) {
      toast.dismiss(loadingId.current)
    }
    loadingId.current = toast.loading(message, { description })
  }, [toast])

  return { showLoading, hideLoading, updateLoading }
}