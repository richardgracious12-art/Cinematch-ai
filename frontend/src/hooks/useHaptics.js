import { useCallback } from 'react'

// Haptic feedback hook for mobile devices
export function useHaptics() {
  const vibrate = useCallback((pattern) => {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern)
      } catch (e) {
        // Silently fail if vibration not supported
      }
    }
  }, [])

  const light = useCallback(() => vibrate(10), [vibrate])
  const medium = useCallback(() => vibrate(20), [vibrate])
  const heavy = useCallback(() => vibrate(30), [vibrate])
  const success = useCallback(() => vibrate([10, 5, 10]), [vibrate])
  const error = useCallback(() => vibrate([50, 30, 50]), [vibrate])
  const warning = useCallback(() => vibrate([20, 10, 20, 10, 20]), [vibrate])
  const selection = useCallback(() => vibrate(5), [vibrate])

  return { vibrate, light, medium, heavy, success, error, warning, selection }
}