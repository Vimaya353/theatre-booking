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

export async function getShowtime(id) {
  const res = await fetch(`${API_URL}/api/showtimes/${id}`);
  if (!res.ok) throw new Error("Showtime not found");
  return res.json();
}

// A random ID for this browser tab, so the server knows which holds are mine
function makeToken() {
  try {
    let token = sessionStorage.getItem("seatToken");
    if (!token) {
      token = crypto.randomUUID();
      sessionStorage.setItem("seatToken", token);
    }
    return token;
  } catch {
    return crypto.randomUUID();
  }
}
export const seatToken = makeToken();

export async function getSeats(showtimeId) {
  const res = await fetch(
    `${API_URL}/api/showtimes/${showtimeId}/seats?token=${seatToken}`
  );
  if (!res.ok) throw new Error("Could not load seats");
  return res.json();
}

export async function holdSeat(showtimeId, seatId) {
  const res = await fetch(`${API_URL}/api/showtimes/${showtimeId}/holds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seatId, token: seatToken }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Could not hold that seat");
  return body;
}

export async function releaseSeat(showtimeId, seatId) {
  const res = await fetch(`${API_URL}/api/showtimes/${showtimeId}/holds/release`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seatId, token: seatToken }),
  });
  if (!res.ok) throw new Error("Could not release the seat");
}

export async function createBooking(data) {
  const res = await fetch(`${API_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, token: seatToken }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Booking failed");
  return body;
}