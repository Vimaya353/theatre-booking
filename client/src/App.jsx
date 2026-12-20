import { Routes, Route, Link } from "react-router-dom";
import MoviesPage from "./pages/MoviesPage.jsx";
import MovieDetailPage from "./pages/MovieDetailPage.jsx";

export default function App() {
  return (
    <>
      <header className="site-header">
        <Link to="/" className="logo">
          🎬 CinemaSeat
        </Link>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<MoviesPage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
        </Routes>
      </main>
    </>
  );
}