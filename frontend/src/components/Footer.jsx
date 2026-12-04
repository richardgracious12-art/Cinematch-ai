import { Link } from 'react-router-dom'
import { Github, Twitter, Instagram, Heart, Film, Sparkles, Brain, Zap } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-20 relative overflow-hidden" style={{ background: 'var(--surface-900)' }}>
      {/* Top accent line */}
      <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, var(--brand-500)/30, transparent)' }} />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2 text-display text-2xl mb-4" aria-label="CineMatch AI Home">
              <Film className="h-6 w-6" style={{ color: 'var(--brand-500)' }} aria-hidden />
              <span className="text-primary">CineMatch</span><span className="text-gradient-brand">AI</span>
            </Link>
            <p className="text-secondary text-sm max-w-md mb-6">
              Your vibe-based movie matchmaker. No algorithms guessing what you like — just tell us the mood, we'll find the film.
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"><Brain className="h-3 w-3" /> TF-IDF + Cosine</span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"><Zap className="h-3 w-3" /> Live TMDB Data</span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"><Sparkles className="h-3 w-3" /> Deterministic AI</span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"><Heart className="h-3 w-3" style={{ color: 'var(--pop-pink)' }} /> Made by Students</span>
            </div>
          </div>

          {/* Quick Links */}
          <nav aria-label="Footer navigation">
            <h3 className="font-semibold text-primary mb-4">Explore</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/vibe-search" className="text-secondary hover:text-primary transition-colors flex items-center gap-2"><Sparkles className="h-4 w-4" /> Vibe Check</Link></li>
              <li><Link to="/explore" className="text-secondary hover:text-primary transition-colors flex items-center gap-2"><Film className="h-4 w-4" /> Browse Movies</Link></li>
              <li><Link to="/hidden-gems" className="text-secondary hover:text-primary transition-colors flex items-center gap-2"><Zap className="h-4 w-4" /> Hidden Gems</Link></li>
              <li><Link to="/surprise" className="text-secondary hover:text-primary transition-colors flex items-center gap-2"><Brain className="h-4 w-4" /> Surprise Me</Link></li>
              <li><Link to="/compare" className="text-secondary hover:text-primary transition-colors flex items-center gap-2"><Film className="h-4 w-4" /> Face-off</Link></li>
            </ul>
          </nav>

          {/* Social & Legal */}
          <div>
            <h3 className="font-semibold text-primary mb-4">Connect</h3>
            <div className="flex gap-3 mb-6">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors" aria-label="GitHub">
                <Github className="h-5 w-5 text-secondary hover:text-primary transition-colors" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors" aria-label="Twitter / X">
                <Twitter className="h-5 w-5 text-secondary hover:text-primary transition-colors" />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors" aria-label="Instagram">
                <Instagram className="h-5 w-5 text-secondary hover:text-primary transition-colors" />
              </a>
            </div>
            <p className="text-xs text-muted">
              Live movie metadata, posters &amp; trailers via{' '}
              <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:underline">TMDB API</a>.
              This product is not endorsed or certified by TMDB.
            </p>
            <p className="mt-2 text-xs text-muted">
              University AI micro-project • Content-based recommendations using TF-IDF &amp; cosine similarity
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted">© {new Date().getFullYear()} CineMatch AI. Built with React, Vite, Tailwind &amp; Framer Motion.</p>
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" style={{ color: 'var(--pop-pink)' }} /></span>
            <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" style={{ color: 'var(--brand-500)' }} /></span>
            <span className="flex items-center gap-1"><Film className="h-3 w-3" style={{ color: 'var(--pop-orange)' }} /></span>
          </div>
        </div>
      </div>
    </footer>
  )
}