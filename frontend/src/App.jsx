import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Home from './pages/Home'
import Explore from './pages/Explore'
import Recommendations from './pages/Recommendations'
import Watchlist from './pages/Watchlist'
import MovieDetails from './pages/MovieDetails'
import VibeSearch from './pages/VibeSearch'
import WatchHistory from './pages/WatchHistory'
import HiddenGems from './pages/HiddenGems'
import SurpriseMe from './pages/SurpriseMe'
import CompareMovies from './pages/CompareMovies'
import Login from './pages/Login'
import AccountSettings from './pages/AccountSettings'
import { Empty } from './components/Loader'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="vibe-search" element={<VibeSearch />} />
        <Route path="smart-search" element={<VibeSearch />} />
        <Route path="hidden-gems" element={<HiddenGems />} />
        <Route path="surprise" element={<SurpriseMe />} />
        <Route path="compare" element={<CompareMovies />} />
        <Route path="history" element={<WatchHistory />} />
        <Route path="recommendations" element={<Recommendations />} />
        <Route path="recommendations/:id" element={<Recommendations />} />
        <Route path="watchlist" element={<Watchlist />} />
        <Route path="movie/:id" element={<MovieDetails />} />
        <Route path="login" element={<Login />} />
        <Route path="settings" element={<AccountSettings />} />
        <Route path="*" element={<div className="pt-32"><Empty title="Scene not found">That page doesn't exist. Use the menu to get back on track.</Empty></div>} />
      </Route>
    </Routes>
  )
}