import { StaggerContainer, StaggerItem } from './PageTransition'
import MovieCard from './MovieCard'

export default function MovieGrid({ movies, stagger = false, badge }) {
  return (
    <StaggerContainer delay={stagger ? 0.06 : 0}>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {movies.map((m, i) => (
          <StaggerItem key={m.id}>
            <MovieCard movie={m} badge={badge?.(m)} />
          </StaggerItem>
        ))}
      </div>
    </StaggerContainer>
  )
}