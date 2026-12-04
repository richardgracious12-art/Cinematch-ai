import { useEffect, useState } from 'react'
import { ExternalLink, Tv, ShoppingBag, CircleDollarSign, Play, Info } from 'lucide-react'
import { api } from '../services/api'
import { tmdbImageUrl } from '../utils/tmdbImages'


const groups = [
  { key: 'stream', title: 'Stream', icon: Play },
  { key: 'rent', title: 'Rent', icon: CircleDollarSign },
  { key: 'buy', title: 'Buy', icon: ShoppingBag },
  { key: 'free', title: 'Free', icon: Tv },
  { key: 'ads', title: 'Free with ads', icon: Tv },
]

const providerIcons = [
  { pattern: /jio\s*hotstar/i, src: '/provider-icons/jiohotstar.svg' },
  { pattern: /youtube/i, src: '/provider-icons/youtube.svg' },
  { pattern: /amazon|prime\s*video/i, src: '/provider-icons/amazon-prime-video.svg' },
]

function ProviderLogo({ provider }) {
  const [imageFailed, setImageFailed] = useState(false)
  const localIcon = providerIcons.find(({ pattern }) => pattern.test(provider.provider_name))?.src
  const logo = localIcon || (!imageFailed && provider.logo_path
    ? tmdbImageUrl(provider.logo_path, 'w92')
    : null)

  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/10">
      {logo ? (
        <img
          src={logo}
          alt=""
          className="h-full w-full object-contain p-1"
          loading={localIcon ? 'eager' : 'lazy'}
          onError={() => setImageFailed(true)}
        />
      ) : <Tv className="h-5 w-5 text-cyan" aria-hidden="true" />}
    </span>
  )
}

export default function WhereToWatch({ movieId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [region, setRegion] = useState('IN')

  useEffect(() => {
    let active = true
    setLoading(true)
    setData(null)
    api.watchProviders(movieId, region)
      .then((result) => { if (active) setData(result) })
      .catch(() => { if (active) setData({ error: 'Could not load streaming availability.' }) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [movieId, region])

  const providerGroups = groups.filter(({ key }) => data?.[key]?.length)
  const hasProviders = providerGroups.length > 0


  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-labelledby="where-to-watch-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan">
            <Tv className="h-4 w-4" /> Streaming availability
          </p>
          <h2 id="where-to-watch-title" className="font-display text-3xl sm:text-4xl">Where to Watch</h2>
          <p className="mt-2 text-sm text-mist">Find platforms offering this movie in your region.</p>
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-mist">
          Region
          <select
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="bg-transparent font-semibold text-snow outline-none"
            aria-label="Streaming availability region"
          >
            <option value="IN" className="bg-ink">India</option>
            <option value="US" className="bg-ink">United States</option>
            <option value="GB" className="bg-ink">United Kingdom</option>
            <option value="CA" className="bg-ink">Canada</option>
            <option value="AU" className="bg-ink">Australia</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-mist">
          Checking available platforms…
        </div>
      ) : !data?.configured ? (
        <div className="mt-6 flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-mist">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan" />
          Streaming availability requires a TMDB API key configured in the backend.
        </div>
      ) : data?.error ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-mist">{data.error}</div>
      ) : !hasProviders ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-mist">
          No streaming providers were listed for this movie in {region}. Availability may change over time.
          {data?.link && <a href={data.link} target="_blank" rel="noreferrer" className="ml-1 text-cyan underline underline-offset-4">Check TMDB <ExternalLink className="inline h-3.5 w-3.5" /></a>}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {providerGroups.map(({ key, title, icon: Icon }) => (
            <div key={key}>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-mist"><Icon className="h-4 w-4 text-cyan" />{title}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {data[key].map((provider) => (
                  <a
                    key={`${key}-${provider.provider_id}`}
                    href={data.link || `https://www.themoviedb.org/movie/${movieId}/watch`}
                    target="_blank"
                    rel="noreferrer"
                    title={`View ${provider.provider_name} availability on TMDB`}
                    className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 transition hover:-translate-y-0.5 hover:border-cyan/40 hover:bg-white/[0.08]"
                  >
                    <ProviderLogo provider={provider} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-snow">{provider.provider_name}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-cyan">View options <ExternalLink className="h-3 w-3" /></span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ))}
          {data.link && <p className="text-xs text-mist">Availability is provided by TMDB / JustWatch and may change. <a href={data.link} target="_blank" rel="noreferrer" className="text-cyan underline underline-offset-4">View all options on TMDB</a>.</p>}
        </div>
      )}
    </section>
  )
}
