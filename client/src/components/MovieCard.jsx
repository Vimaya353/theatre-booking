import { useRef, useState } from "react";
import { Link } from "react-router-dom";

export default function MovieCard({ movie, index = 0 }) {
  const ref = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);

  function handleMove(e) {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width; // 0 (left) to 1 (right)
    const y = (e.clientY - r.top) / r.height; // 0 (top) to 1 (bottom)
    el.style.setProperty("--px", ((x - 0.5) * 2).toFixed(3));
    el.style.setProperty("--py", ((y - 0.5) * 2).toFixed(3));
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  }

  function handleLeave() {
    const el = ref.current;
    if (!el) return;
    ["--px", "--py", "--mx", "--my"].forEach((p) => el.style.removeProperty(p));
  }

  const showImage = movie.poster_url && !imgFailed;

  return (
    <div className="card-wrap reveal" style={{ "--i": index }}>
      <Link
        ref={ref}
        to={`/movies/${movie.id}`}
        className="movie-card"
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
      >
        <div className="poster">
          {showImage ? (
            <img
              src={movie.poster_url}
              alt={`${movie.title} poster`}
              loading="lazy"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="poster-letter">{movie.title.charAt(0)}</span>
          )}
        </div>
        {movie.rating && <span className="badge">{movie.rating}</span>}
        <div className="movie-info">
          <h3>{movie.title}</h3>
          <p className="meta">
            {movie.genre} · {movie.duration_minutes} min
          </p>
        </div>
      </Link>
    </div>
  );
}