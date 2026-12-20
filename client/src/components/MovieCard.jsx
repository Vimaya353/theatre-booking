import { Link } from "react-router-dom";

export default function MovieCard({ movie }) {
  return (
    <Link to={`/movies/${movie.id}`} className="movie-card">
      <div className="poster">{movie.title.charAt(0)}</div>
      <div className="movie-info">
        <h3>{movie.title}</h3>
        <p className="meta">
          {movie.genre} · {movie.duration_minutes} min · {movie.rating}
        </p>
      </div>
    </Link>
  );
}