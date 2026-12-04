const TMDB_IMAGE_PATTERN = /^https?:\/\/(?:image|media)\.tmdb\.org\/t\/p\/(w\d+|original)(\/.+)$/i

export function optimizeTmdbImage(source, size = 'w500') {
  if (!source) return null
  if (source.startsWith('/')) {
    const tmdbPath = `image.tmdb.org/t/p/${size}${source}`
    return `https://images.weserv.nl/?url=${encodeURIComponent(tmdbPath)}&output=webp`
  }
  const match = source.match(TMDB_IMAGE_PATTERN)
  if (!match) return source

  const tmdbPath = `image.tmdb.org/t/p/${match[1]}${match[2]}`
  return `https://images.weserv.nl/?url=${encodeURIComponent(tmdbPath)}&output=webp`
}

export function tmdbImageUrl(path, size = 'w500') {
  if (!path) return null
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return optimizeTmdbImage(`https://image.tmdb.org/t/p/${size}${normalizedPath}`)
}
