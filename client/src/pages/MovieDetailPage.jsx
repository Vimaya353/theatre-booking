import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getMovie } from "../api.js";

export default function MovieDetailPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMovie(id)
      .then(setMovie)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!movie) return <p>Loading...</p>;

  return (
    <div className="detail">
      <Link to="/" className="back">← Back to movies</Link>
      <h1>{movie.title}</h1>
      <p className="meta">
        {movie.genre} · {movie.duration_minutes} min · {movie.rating}
      </p>
      <p>{movie.description}</p>
      <button disabled>Choose a showtime (coming next)</button>
    </div>
  );
}