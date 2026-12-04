import { useEffect, useState } from 'react'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mediaQuery.matches)

    const handler = (e) => setReduced(e.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  return reduced
}

// Hook for conditional animations based on reduced motion
export function useAnimationConfig() {
  const reduced = useReducedMotion()

  return {
    reduced,
    transition: reduced
      ? { duration: 0 }
      : { type: 'spring', stiffness: 300, damping: 25 },
    duration: reduced ? 0 : 200,
    ease: reduced ? 'linear' : [0.25, 0.46, 0.45, 0.94],
  }
}