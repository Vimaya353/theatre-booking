import { useEffect, useState } from "react";
import { getMovies } from "../api.js";
import MovieCard from "../components/MovieCard.jsx";

const PHRASES = [
  "Now Showing",
  "Book Your Seat",
  "Lights · Camera · Action",
  "Pick Your Perfect Seat",
];

export default function MoviesPage() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMovies()
      .then(setMovies)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="marquee reveal" aria-hidden="true">
        <div className="marquee-track">
          {[...PHRASES, ...PHRASES, ...PHRASES, ...PHRASES].map((p, i) => (
            <span key={i}>{p} ✦</span>
          ))}
        </div>
      </div>

      <h1 className="page-title reveal">Now Showing</h1>
      <p className="page-sub reveal" style={{ "--i": 1 }}>
        Pick a film, pick your seat, enjoy the show.
      </p>

      {loading && <p className="loading">🎞 Warming up the projector…</p>}
      {error && <p className="error">{error}</p>}

      <div className="movie-grid">
        {movies.map((movie, i) => (
          <MovieCard key={movie.id} movie={movie} index={i + 2} />
        ))}
      </div>
    </>
  );
}