import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import App from './App.jsx'
import { ThemeProvider } from './hooks/useTheme.jsx'
import { AuthProvider } from './hooks/useAuth.jsx'
import { AccountDataProvider } from './hooks/useAccountData.jsx'
import './styles/index.css'

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('SW registered:', registration.scope)
        })
        .catch((error) => {
          console.error('SW registration failed:', error)
        })
      })
  } else {
    const serviceWorkerUrl = new URL('/sw.js', window.location.origin).href
    const appCacheNames = [
      'cinematch-ai-v1',
      'cinematch-static-v1',
      'cinematch-dynamic-v1',
      'cinematch-images-v1',
    ]

    navigator.serviceWorker.getRegistrations()
      .then((registrations) => Promise.all(
        registrations
          .filter((registration) => [
            registration.active,
            registration.waiting,
            registration.installing,
          ].some((worker) => worker?.scriptURL === serviceWorkerUrl))
          .map((registration) => registration.unregister())
      ))
      .then(() => ('caches' in window ? caches.keys() : []))
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((name) => appCacheNames.includes(name))
          .map((name) => caches.delete(name))
      ))
      .catch((error) => {
        console.error('Service worker development cleanup failed:', error)
      })
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <AccountDataProvider>
            <ThemeProvider>
              <App />
            </ThemeProvider>
          </AccountDataProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
)