import { motion, AnimatePresence } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { useReducedMotion } from '../hooks/useReducedMotion'
import React from 'react'

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
}

const pageTransition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
}

export function PageTransition() {
  const location = useLocation()
  const reduced = useReducedMotion()

  const transition = reduced
    ? { duration: 0 }
    : pageTransition

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageVariants}
        transition={transition}
        className="flex-1"
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  )
}

// Shared layout transition for elements that should animate between pages
export function SharedLayout({ children, layoutId, ...props }) {
  const reduced = useReducedMotion()

  return (
    <motion.div
      layoutId={layoutId}
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

// Stagger container for lists
export function StaggerContainer({ children, delay = 0.1, ...props }) {
  const reduced = useReducedMotion()

  return (
    <motion.div
      {...props}
      initial="initial"
      animate="animate"
      variants={{
        initial: { opacity: 0 },
        animate: {
          opacity: 1,
          transition: {
            staggerChildren: reduced ? 0 : delay,
          },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

// Stagger item for list items
export function StaggerItem({ children, ...props }) {
  const reduced = useReducedMotion()

  return (
    <motion.div
      {...props}
      variants={{
        initial: { opacity: 0, y: 20 },
        animate: {
          opacity: 1,
          y: 0,
          transition: reduced ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 25 },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

// Scroll reveal component
export function ScrollReveal({ children, threshold = 0.1, rootMargin = '0px', ...props }) {
  const reduced = useReducedMotion()
  const ref = React.useRef(null)
  const [isVisible, setIsVisible] = React.useState(false)

  React.useEffect(() => {
    if (reduced) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target)
        }
      },
      { threshold, rootMargin }
    )

    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [threshold, rootMargin, reduced])

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 20, duration: 0.6 }}
      {...props}
    >
      {children}
    </motion.div>
  )
}