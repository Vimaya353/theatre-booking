import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getShowtime,
  getSeats,
  holdSeat,
  releaseSeat,
  createBooking,
} from "../api.js";
import SeatMap from "../components/SeatMap.jsx";

const MAX_SEATS = 8;

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function SeatSelectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const hadHolds = useRef(false);

  // Ask the server for the latest seats (and how long my holds have left)
  const loadSeats = useCallback(async () => {
    try {
      const list = await getSeats(id);
      setSeats(list);
      const mine = list.filter((s) => s.held_by_me);
      if (mine.length > 0) {
        hadHolds.current = true;
        setSecondsLeft(
          Math.floor(Math.max(...mine.map((s) => Number(s.my_seconds_left))))
        );
      } else {
        if (hadHolds.current) {
          setError("Your seat hold expired. Please choose your seats again.");
          hadHolds.current = false;
        }
        setSecondsLeft(0);
      }
    } catch {
      // ignore network hiccups; the next refresh will try again
    }
  }, [id]);

  // First load
  useEffect(() => {
    getShowtime(id)
      .then(setShowtime)
      .catch((err) => setError(err.message));
    loadSeats();
  }, [id, loadSeats]);

  // Refresh seats every 5 seconds to see other people's holds
  useEffect(() => {
    const timer = setInterval(loadSeats, 5000);
    return () => clearInterval(timer);
  }, [loadSeats]);

  // Countdown every second
  useEffect(() => {
    const timer = setInterval(
      () => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)),
      1000
    );
    return () => clearInterval(timer);
  }, []);

  // When the countdown reaches zero, check with the server
  useEffect(() => {
    if (secondsLeft === 0 && hadHolds.current) loadSeats();
  }, [secondsLeft, loadSeats]);

  if (!showtime) {
    return error ? <p className="error">{error}</p> : <p>Loading...</p>;
  }

  const seatLabel = (seat) => `${seat.row_label}${seat.seat_number}`;
  const seatPrice = (seat) =>
    Number(showtime.price) +
    (seat.seat_type === "premium" ? Number(showtime.premium_extra) : 0);

  const selectedSeats = seats.filter((s) => s.held_by_me);
  const selectedIds = selectedSeats.map((s) => s.id);
  const total = selectedSeats.reduce((sum, s) => sum + seatPrice(s), 0);

  async function toggleSeat(seat) {
    if (seat.booked || seat.held_by_other) return;
    setError("");
    try {
      if (seat.held_by_me) {
        if (selectedSeats.length === 1) hadHolds.current = false;
        await releaseSeat(showtime.id, seat.id);
      } else {
        if (selectedSeats.length >= MAX_SEATS) {
          setError(`You can choose up to ${MAX_SEATS} seats.`);
          return;
        }
        await holdSeat(showtime.id, seat.id);
      }
    } catch (err) {
      setError(err.message);
    }
    loadSeats();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const booking = await createBooking({
        showtimeId: showtime.id,
        seatIds: selectedIds,
        name,
        email,
      });
      hadHolds.current = false;
      navigate("/confirmation", {
        state: { booking, showtime, seatLabels: selectedSeats.map(seatLabel) },
      });
    } catch (err) {
      setError(err.message);
      loadSeats();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="seat-page">
      <Link to={`/movies/${showtime.movie_id}`} className="back">
        ← Back to showtimes
      </Link>
      <h1>{showtime.title}</h1>
      <p className="meta">
        {showtime.theatre_name} · {showtime.screen_name} ·{" "}
        {new Date(showtime.starts_at).toLocaleString([], {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>

      <SeatMap
        seats={seats}
        selected={selectedIds}
        onToggle={toggleSeat}
        seatLabel={seatLabel}
        seatPrice={seatPrice}
      />

      <div className="legend">
        <span><i className="seat-sample" /> Available</span>
        <span><i className="seat-sample premium" /> Premium (+Rs. {showtime.premium_extra})</span>
        <span><i className="seat-sample selected" /> Yours</span>
        <span><i className="seat-sample held" /> Held by someone</span>
        <span><i className="seat-sample booked" /> Booked</span>
      </div>

      <div className="summary">
        <h2>Your booking</h2>
        {selectedSeats.length === 0 ? (
          <p className="meta">Click seats to select them (up to {MAX_SEATS}).</p>
        ) : (
          <>
            <p className="hold-timer">
              ⏱ Seats held for you: <strong>{formatTime(secondsLeft)}</strong>
            </p>
            <p>Seats: <strong>{selectedSeats.map(seatLabel).join(", ")}</strong></p>
            <p>Total: <strong>Rs. {total}</strong></p>
            <div className="booking-form">
              <input
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Booking..." : "Confirm booking"}
              </button>
            </div>
          </>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}