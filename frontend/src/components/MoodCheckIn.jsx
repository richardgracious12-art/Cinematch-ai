import { useEffect, useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useToast } from './Toast'
import {
  Heart, Moon, PartyPopper, Rocket, Search, Sparkles, WandSparkles, X,
  Share2, Download, Flame, Trophy, Users, Clock, Zap, Gem, Clapperboard
} from 'lucide-react'

export const MOODS = [
  { id: 'happy', label: 'Happy & Upbeat', detail: 'Feel-good, funny, uplifting', icon: PartyPopper, query: 'feel-good funny uplifting comedy', emoji: '😄', timeOfDay: ['morning', 'afternoon'] },
  { id: 'relaxed', label: 'Relaxed & Cozy', detail: 'Comforting, gentle, easy watch', icon: Moon, query: 'relaxing feel-good family comedy', emoji: '🛌', timeOfDay: ['evening', 'night'] },
  { id: 'adventurous', label: 'Ready for Adventure', detail: 'Action, quests, fantasy', icon: Rocket, query: 'adventure action fantasy', emoji: '🚀', timeOfDay: ['afternoon', 'evening'] },
  { id: 'romantic', label: 'Romantic Vibes', detail: 'Love stories and date-night picks', icon: Heart, query: 'romantic love story comedy drama', emoji: '💕', timeOfDay: ['evening'] },
  { id: 'thrilled', label: 'Thrilled & Curious', detail: 'Mystery, suspense, plot twists', icon: Search, query: 'mystery suspense psychological thriller', emoji: '🧠', timeOfDay: ['night'] },
  { id: 'scared', label: 'Want a Scare', detail: 'Horror, creepy, supernatural', icon: WandSparkles, query: 'scary creepy supernatural horror', emoji: '👻', timeOfDay: ['night'] },
]

const MOOD_KEY = 'cinematch.current-mood.v1'
const STREAK_KEY = 'cinematch.mood-streak.v1'
const HISTORY_KEY = 'cinematch.mood-history.v1'

export function getSavedMood() {
  try { return JSON.parse(localStorage.getItem(MOOD_KEY) || 'null') } catch { return null }
}

function getStreak() {
  try {
    const data = JSON.parse(localStorage.getItem(STREAK_KEY) || '{"count":0,"lastDate":null}')
    const today = new Date().toDateString()
    if (data.lastDate === today) return data.count
    const yesterday = new Date(Date.now() - 86400000).toDateString()
    if (data.lastDate === yesterday) return data.count
    return 0
  } catch { return 0 }
}

function saveStreak(count) {
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify({ count, lastDate: new Date().toDateString() }))
  } catch {}
}

function addToHistory(mood) {
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    history.unshift({ mood: mood.id, date: new Date().toISOString() })
    if (history.length > 30) history.pop()
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  } catch {}
}

function getMoodStats() {
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    const counts = {}
    history.forEach(h => { counts[h.mood] = (counts[h.mood] || 0) + 1 })
    return counts
  } catch { return {} }
}

function getTimeOfDay() {
  const hour = new Date().getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  if (hour < 22) return 'evening'
  return 'night'
}

function getSuggestedMoods() {
  const time = getTimeOfDay()
  return MOODS.filter(m => m.timeOfDay.includes(time))
}

export default function MoodCheckIn() {
  const [open, setOpen] = useState(() => {
    try { return sessionStorage.getItem('cinematch.mood-asked') !== '1' } catch { return true }
  })
  const [selected, setSelected] = useState('')
  const [step, setStep] = useState('select') // 'select', 'result', 'share'
  const [resultMood, setResultMood] = useState(null)
  const [streak, setStreak] = useState(getStreak())
  const [showShareCard, setShowShareCard] = useState(false)
  const shareCardRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    const listener = () => { setSelected(getSavedMood()?.id || ''); setOpen(true); setStep('select') }
    window.addEventListener('cinematch:open-mood', listener)
    return () => window.removeEventListener('cinematch:open-mood', listener)
  }, [])

  const close = () => {
    try { sessionStorage.setItem('cinematch.mood-asked', '1') } catch {}
    setOpen(false)
    setStep('select')
  }

  const choose = () => {
    const mood = MOODS.find((m) => m.id === selected)
    if (!mood) return
    try {
      localStorage.setItem(MOOD_KEY, JSON.stringify(mood))
      sessionStorage.setItem('cinematch.mood-asked', '1')
    } catch {}
    addToHistory(mood)
    const newStreak = streak + 1
    saveStreak(newStreak)
    setStreak(newStreak)
    setResultMood(mood)
    setStep('result')
    window.dispatchEvent(new CustomEvent('cinematch:mood-updated', { detail: mood }))
  }

  const handleShare = async () => {
    if (!shareCardRef.current) return
    try {
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(shareCardRef.current, {
        backgroundColor: '#0A0A0F',
        scale: 2,
        useCORS: true,
        imageTimeout: 4000,
        ignoreElements: (candidate) => candidate.tagName === 'IMG' && (!candidate.complete || candidate.naturalWidth === 0),
        logging: false,
      })
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Could not render the mood card.')
      const file = new File([blob], `cinematch-mood-${resultMood.id}.png`, { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `My CineMatch Mood: ${resultMood.label}` })
      } else {
        // Fallback: download
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `cinematch-mood-${resultMood.id}.png`
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      toast.success('Mood card ready to share.')
    } catch (e) {
      toast.error('Could not share mood card', { description: e.message })
    }
  }

  const handleDownload = async () => {
    if (!shareCardRef.current) return
    try {
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(shareCardRef.current, {
        backgroundColor: '#0A0A0F',
        scale: 2,
        useCORS: true,
        imageTimeout: 4000,
        ignoreElements: (candidate) => candidate.tagName === 'IMG' && (!candidate.complete || candidate.naturalWidth === 0),
        logging: false,
      })
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `cinematch-mood-${resultMood.id}.png`
      a.click()
      toast.success('Mood card downloaded.')
    } catch (e) {
      toast.error('Could not download mood card', { description: e.message })
    }
  }

  const stats = getMoodStats()
  const totalVotes = Object.values(stats).reduce((a, b) => a + b, 0)
  const suggestedMoods = getSuggestedMoods()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[500] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            onClick={e => e.stopPropagation()}
            className="my-8 w-full max-w-lg rounded-3xl bg-surface-800/95 p-5 sm:p-7 shadow-2xl ring-1 ring-white/10 backdrop-blur-2xl"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
          >
            {/* Step 1: Mood Selection */}
            <AnimatePresence mode="wait">
              {step === 'select' && (
                <motion.div
                  key="select"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-500/15 px-3 py-1 text-sm font-medium border border-brand-500/30" style={{ color: 'var(--brand-400)' }}>
                        <Sparkles className="h-4 w-4" /> Your Daily Vibe Check
                      </div>
                      <h2 className="text-display text-display-sm text-primary">What's your mood right now?</h2>
                      <p className="mt-2 text-sm text-secondary">Pick one and we'll tune your movie picks to match the vibe.</p>

                      {/* Streak */}
                      {streak > 0 && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-pop-orange/15 border border-pop-orange/30"
                        >
                          <Flame className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />
                          <span className="text-sm font-semibold" style={{ color: 'var(--pop-orange)' }}>{streak} day streak</span>
                          {streak >= 7 && <Trophy className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />}
                          {streak >= 30 && <Gem className="h-4 w-4" style={{ color: 'var(--pop-pink)' }} />}
                        </motion.div>
                      )}

                      {/* Time-based suggestion */}
                      {suggestedMoods.length > 0 && (
                        <motion.p
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          className="mt-3 text-xs text-muted flex items-center gap-1"
                        >
                          <Clock className="h-3 w-3" /> Based on the time, you might like:{' '}
                          {suggestedMoods.slice(0, 2).map((m, i) => (
                            <span key={m.id} className="text-brand-400 font-medium">{m.emoji} {m.label}</span>
                          ))}
                        </motion.p>
                      )}
                    </div>
                    <button onClick={close} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-white/5 transition-colors" aria-label="Close mood check-in">
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Mood Grid */}
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {MOODS.map((mood, i) => {
                      const Icon = mood.icon
                      const count = stats[mood.id] || 0
                      const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
                      const isSuggested = suggestedMoods.some(m => m.id === mood.id)

                      return (
                        <motion.button
                          key={mood.id}
                          onClick={() => setSelected(mood.id)}
                          aria-pressed={selected === mood.id}
                          className={`relative flex min-h-22 items-center gap-4 rounded-2xl p-4 text-left ring-2 transition-all duration-200 ${
                            selected === mood.id
                              ? 'bg-brand-500/10 ring-brand-500/50'
                              : 'bg-surface-700/50 ring-white/5 hover:bg-surface-700 hover:ring-white/10'
                          }`}
                          initial={{ opacity: 0, y: 20, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ delay: 0.1 + i * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {/* Suggested badge */}
                          {isSuggested && (
                            <motion.span
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="absolute -top-2 -right-2 rounded-full bg-pop-orange px-1.5 py-0.5 text-[10px] font-bold"
                              style={{ color: 'var(--surface-900)' }}
                            >
                              <Zap className="h-3 w-3 inline mr-0.5" /> Suggested
                            </motion.span>
                          )}

                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: selected === mood.id ? 'var(--brand-500)/20' : 'rgba(255,255,255,0.05)' }}>
                            <Icon className="h-6 w-6" style={{ color: selected === mood.id ? 'var(--brand-400)' : 'var(--text-secondary)' }} />
                          </span>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="block font-semibold text-primary truncate">{mood.label}</span>
                              <span className="text-xl" role="img" aria-hidden>{mood.emoji}</span>
                            </div>
                            <p className="mt-1 text-xs text-secondary line-clamp-1">{mood.detail}</p>

                            {/* Social proof */}
                            {count > 0 && (
                              <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.2 }}
                                className="mt-2 flex items-center gap-1 text-[11px] text-muted"
                              >
                                <Users className="h-3 w-3" />
                                <span>{count.toLocaleString()} picked this {totalVotes > 0 ? `(${percentage}%)` : ''}</span>
                              </motion.div>
                            )}
                          </div>

                          {/* Selection ring */}
                          <motion.div
                            className="absolute inset-0 rounded-2xl ring-2"
                            style={{
                              borderColor: selected === mood.id ? 'var(--brand-500)' : 'transparent',
                              boxShadow: selected === mood.id ? '0 0 24px -4px var(--brand-500)' : 'none',
                            }}
                            animate={{ boxShadow: selected === mood.id ? ['0 0 24px -4px var(--brand-500)', '0 0 32px -2px var(--brand-500)'] : 'none' }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                          />
                        </motion.button>
                      )
                    })}
                  </div>

                  {/* Footer */}
                  <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button className="btn btn-secondary" onClick={close}>Maybe later</button>
                    <motion.button
                      className="btn btn-primary"
                      disabled={!selected}
                      onClick={choose}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 }}
                    >
                      <Sparkles className="h-4 w-4" /> Find My Mood Matches
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step 2: Result */}
            <AnimatePresence mode="wait">
              {step === 'result' && resultMood && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="relative rounded-2xl p-6" style={{ background: 'linear-gradient(135deg, var(--brand-900/50), var(--surface-800), var(--pop-pink)/10)' }}>
                    {/* Decorative elements */}
                    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
                      {[0, 1, 2].map(i => (
                        <div key={i} className="absolute rounded-full" style={{
                          width: 100 + i * 50,
                          height: 100 + i * 50,
                          left: i * 15 + '%',
                          top: i * 20 + '%',
                          background: `radial-gradient(circle, var(--brand-500)/0.05, transparent 70%)`,
                        }} />
                      ))}
                    </div>

                    <div className="relative flex flex-col items-center text-center">
                      {/* Mood icon */}
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                        className="mb-4 grid h-20 w-20 place-items-center rounded-2xl"
                        style={{ background: 'linear-gradient(135deg, var(--brand-500)/20, var(--pop-pink)/20)' }}
                      >
                        <resultMood.icon className="h-10 w-10" style={{ color: 'var(--brand-400)' }} />
                      </motion.div>

                      {/* Emoji */}
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.2 }}
                        className="mb-3 text-5xl"
                        role="img"
                        aria-hidden
                      >
                        {resultMood.emoji}
                      </motion.span>

                      {/* Title */}
                      <motion.h3
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-display text-display-sm text-primary"
                      >
                        {resultMood.label}
                      </motion.h3>

                      {/* Detail */}
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.35 }}
                        className="text-secondary text-sm max-w-xs"
                      >
                        {resultMood.detail}
                      </motion.p>

                      {/* Streak */}
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.4 }}
                        className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pop-orange/15 border border-pop-orange/30"
                      >
                        <Flame className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />
                        <span className="font-semibold" style={{ color: 'var(--pop-orange)' }}>{streak} day streak 🔥</span>
                        {streak >= 7 && <Trophy className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />}
                        {streak >= 30 && <Gem className="h-4 w-4" style={{ color: 'var(--pop-pink)' }} />}
                      </motion.div>

                      {/* Share card indicator */}
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="mt-6 text-xs text-muted flex items-center justify-center gap-1"
                      >
                        <Share2 className="h-3 w-3" /> Tap buttons below to share your vibe
                      </motion.p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-6 flex flex-col gap-3">
                    <motion.button
                      className="btn btn-primary"
                      onClick={() => { setStep('share'); setShowShareCard(true) }}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Share2 className="h-4 w-4" /> Share My Vibe Card
                    </motion.button>
                    <button className="btn btn-secondary" onClick={() => window.dispatchEvent(new CustomEvent('cinematch:open-mood'))}>
                      <Sparkles className="h-4 w-4" /> Change Mood
                    </button>
                    <button className="btn btn-ghost" onClick={close}>
                      <X className="h-4 w-4" /> Done
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step 3: Share Card */}
            <AnimatePresence mode="wait">
              {step === 'share' && resultMood && (
                <motion.div
                  key="share"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div
                    ref={shareCardRef}
                    className="relative rounded-2xl overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, var(--brand-900), var(--surface-800), var(--pop-pink)/20)' }}
                  >
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Clapperboard className="h-5 w-5" style={{ color: 'var(--brand-500)' }} />
                          <span className="font-semibold text-primary">CineMatch AI</span>
                        </div>
                        <button onClick={() => { setStep('result'); setShowShareCard(false) }} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="flex flex-col items-center text-center">
                        <div className="mb-3 grid h-16 w-16 place-items-center rounded-xl" style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--pop-pink))' }}>
                          <resultMood.icon className="h-8 w-8 text-primary" />
                        </div>
                        <span className="text-4xl mb-2" role="img" aria-hidden>{resultMood.emoji}</span>
                        <h3 className="text-display text-display-sm text-primary">{resultMood.label}</h3>
                        <p className="mt-1 text-secondary text-sm max-w-xs">{resultMood.detail}</p>

                        <div className="mt-4 flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-pop-orange/15 border border-pop-orange/30">
                          <Flame className="h-4 w-4" style={{ color: 'var(--pop-orange)' }} />
                          <span className="font-semibold" style={{ color: 'var(--pop-orange)' }}>{streak} day streak</span>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted">
                        <span>Made with CineMatch AI</span>
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3" style={{ color: 'var(--pop-pink)' }} /></span>
                        <span>Find your vibe</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-3">
                    <motion.button onClick={handleShare} className="btn btn-primary flex-1" whileTap={{ scale: 0.98 }}>
                      <Share2 className="h-4 w-4" /> Share
                    </motion.button>
                    <motion.button onClick={handleDownload} className="btn btn-secondary flex-1" whileTap={{ scale: 0.98 }}>
                      <Download className="h-4 w-4" /> Save Image
                    </motion.button>
                  </div>
                  <button className="btn btn-ghost w-full mt-2" onClick={() => { setStep('result'); setShowShareCard(false) }}>Back</button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
