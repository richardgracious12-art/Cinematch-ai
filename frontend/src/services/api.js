const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

async function get(path, params = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()
  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ''}`, { credentials: 'include' })
  if (!res.ok) {
    throw new Error(await errorMessage(res))
  }
  return res.json()
}

async function send(path, body, method = 'POST') {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.json()
}

async function errorMessage(res) {
  let message = res.status === 404 ? 'Not found' : `Server error (${res.status})`
  try {
    const body = await res.json()
    if (typeof body?.detail === 'string') message = body.detail
    else if (Array.isArray(body?.detail)) message = body.detail.map((item) => item.msg).join(' ')
  } catch {}
  return message
}

export const api = {
  health: () => get('/health'),
  genres: () => get('/genres'),
  featured: () => get('/featured'),
  search: (q) => get('/search', { q }),
  smartSearch: (q, limit = 24) => get('/smart-search', { q, limit }),
  hiddenGems: (genre = '', limit = 24) => get('/hidden-gems', { genre, limit }),
  surprise: (genre = '', min_rating = 6) => get('/surprise', { genre, min_rating }),
  movies: (params) => get('/movies', params),
  movie: (id) => get(`/movies/${id}`),
  media: (id) => get(`/movies/${id}/media`),
  watchProviders: (id, region = 'IN') => get(`/movies/${id}/watch-providers`, { region }),
  recommend: (id, top_n = 10) => get(`/recommendations/${id}`, { top_n }),
}

export const authApi = {
  me: () => get('/auth/me'),
  register: (details) => send('/auth/register', details),
  login: (credentials) => send('/auth/login', credentials),
  googleLogin: (credential) => send('/auth/google', { credential }),
  logout: () => send('/auth/logout', {}),
  data: () => get('/auth/data'),
  saveData: (data) => send('/auth/data', data, 'PUT'),
  updateProfile: (name) => send('/auth/profile', { name }, 'PATCH'),
  changePassword: (passwords) => send('/auth/password', passwords),
}

const mediaCache = new Map()
let tmdbOff = false
export function getMedia(id) {
  if (tmdbOff) return Promise.resolve({ poster: null, backdrop: null, trailer: null, configured: false })
  if (!mediaCache.has(id)) {
    mediaCache.set(id, api.media(id).then((m) => {
      if (!m.configured) tmdbOff = true
      if (m.error) mediaCache.delete(id)
      return m
    })
      .catch((error) => {
        mediaCache.delete(id)
        return { poster: null, backdrop: null, trailer: null, configured: true, error: error.message }
      }))
  }
  return mediaCache.get(id)
}
