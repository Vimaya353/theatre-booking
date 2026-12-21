const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function getMovies() {
    const res = await fetch(`${API_URL}/api/movies`);
    if(!res.ok) throw new Error("Could not load movies");
    return res.json();
}

export async function getMovie(id) {
    const res = await fetch(`${API_URL}/api/movies/${id}`);
    if(!res.ok) throw new Error("Movie not found");
    return res.json();
}

export async function getShowtimes(movieId) {
  const res = await fetch(`${API_URL}/api/movies/${movieId}/showtimes`);
  if (!res.ok) throw new Error("Could not load showtimes");
  return res.json();
}