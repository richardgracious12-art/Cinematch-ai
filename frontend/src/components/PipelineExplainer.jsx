import { motion } from 'framer-motion'
import { Database, Eraser, Layers, Binary, Ruler, ListOrdered } from 'lucide-react'

const steps = [
  { icon: Database, t: 'Fetch live metadata', d: 'Retrieve movie details and candidate titles from TMDB on demand.' },
  { icon: Eraser, t: 'Normalize fields', d: 'Prepare available genres, plot text, cast and crew metadata.' },
  { icon: Layers, t: 'Combine features', d: 'Genres + keywords + cast + director + overview.' },
  { icon: Binary, t: 'TF-IDF vectors', d: 'Each movie becomes a weighted word vector.' },
  { icon: Ruler, t: 'Cosine similarity', d: 'Angle between vectors = how alike two movies are.' },
  { icon: ListOrdered, t: 'Rank top-N', d: 'Highest similarity scores are recommended.' },
]

export default function PipelineExplainer() {
  return (
    <section className="rounded-3xl border border-white/5 bg-gradient-to-br from-navy to-card p-6 sm:p-8">
      <h2 className="font-display text-2xl font-bold">How the AI works</h2>
      <p className="mt-1 text-sm text-muted">A content-based recommender: it compares movie <em>metadata</em>, not user behaviour.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s, i) => (
          <motion.div key={s.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
            className="flex gap-3 rounded-2xl border border-white/5 bg-ink/50 p-4">
            <s.icon className="h-5 w-5 shrink-0 text-cyan" />
            <div><p className="text-sm font-semibold">{i + 1}. {s.t}</p><p className="text-xs text-muted">{s.d}</p></div>
          </motion.div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Similarity % shows how close the metadata is — it is not a guarantee that you will enjoy a movie.</p>
    </section>
  )
}
