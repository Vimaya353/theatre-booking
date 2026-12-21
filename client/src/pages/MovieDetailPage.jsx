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
  if (!movie) return <p>Loading...</p>;

  const groups = groupByDate(showtimes);

  return (
    <div className="detail">
      <Link to="/" className="back">← Back to movies</Link>
      <h1>{movie.title}</h1>
      <p className="meta">
        {movie.genre} · {movie.duration_minutes} min · {movie.rating}
      </p>
      <p>{movie.description}</p>

      <h2>Choose a showtime</h2>
      {showtimes.length === 0 && <p>No upcoming showtimes.</p>}

      {Object.entries(groups).map(([date, items]) => (
        <div key={date} className="day-group">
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
  );
}