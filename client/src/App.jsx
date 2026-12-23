import { Routes, Route, Link } from "react-router-dom";
import Curtain from "./components/Curtain.jsx";
import MoviesPage from "./pages/MoviesPage.jsx";
import MovieDetailPage from "./pages/MovieDetailPage.jsx";
import SeatSelectionPage from "./pages/SeatSelectionPage.jsx";
import ConfirmationPage from "./pages/ConfirmationPage.jsx";

export default function App() {
  return (
    <>
      <Curtain />

      <div className="spotlights" aria-hidden="true">
        <i />
        <i />
      </div>

      <header className="site-header">
        <Link to="/" className="logo">
          🎬 CinemaSeat
        </Link>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<MoviesPage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
          <Route path="/showtimes/:id" element={<SeatSelectionPage />} />
          <Route path="/confirmation" element={<ConfirmationPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <img
          src="/tmdb-logo.svg"
          alt="TMDB"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </>
  );
}