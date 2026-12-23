import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getMovie, getShowtimes } from "../api.js";

function groupByDate(showtimes) {
  const groups = {};
  for (const s of showtimes) {
    const label = new Date(s.starts_at).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    if (!groups[label]) groups[label] = [];
    groups[label].push(s);
  }
  return groups;
}

export default function MovieDetailPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMovie(id), getShowtimes(id)])
      .then(([movieData, showtimeData]) => {
        setMovie(movieData);
        setShowtimes(showtimeData);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!movie) return <p className="loading">🎞 Loading…</p>;

  const groups = groupByDate(showtimes);

  return (
    <div className="movie-page">
      {movie.backdrop_url && (
        <div
          className="hero-bg"
          style={{ backgroundImage: `url(${movie.backdrop_url})` }}
        />
      )}

      <div className="hero-content">
        <Link to="/" className="back">← Back to movies</Link>

        <div className="hero-grid">
          <div className="hero-poster reveal">
            <div className="hero-poster-inner">
              {movie.poster_url ? (
                <img src={movie.poster_url} alt={`${movie.title} poster`} />
              ) : (
                <span className="poster-letter">{movie.title.charAt(0)}</span>
              )}
            </div>
          </div>

          <div className="reveal" style={{ "--i": 1 }}>
            <h1 className="hero-title">{movie.title}</h1>
            <div className="chips">
              {movie.genre && <span className="chip">{movie.genre}</span>}
              <span className="chip">{movie.duration_minutes} min</span>
              {movie.rating && <span className="chip">{movie.rating}</span>}
            </div>
            <p className="hero-desc">{movie.description}</p>
          </div>
        </div>

        <h2 className="reveal" style={{ "--i": 2 }}>Choose a showtime</h2>
        {showtimes.length === 0 && <p>No upcoming showtimes.</p>}

        {Object.entries(groups).map(([date, items], gi) => (
          <div key={date} className="day-group reveal" style={{ "--i": 3 + gi }}>
            <h3>{date}</h3>
            <p className="meta">
              {items[0].theatre_name} · {items[0].screen_name}
            </p>
            <div className="time-list">
              {items.map((s) => (
                <Link key={s.id} to={`/showtimes/${s.id}`} className="time-chip">
                  <strong>
                    {new Date(s.starts_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </strong>
                  <span>Rs. {Number(s.price).toFixed(0)}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}