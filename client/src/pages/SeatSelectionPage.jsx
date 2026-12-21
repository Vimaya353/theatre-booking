import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getShowtime, getSeats, createBooking } from "../api.js";

const MAX_SEATS = 8;

export default function SeatSelectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]); // list of seat ids
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([getShowtime(id), getSeats(id)])
      .then(([showtimeData, seatList]) => {
        setShowtime(showtimeData);
        setSeats(seatList);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (!showtime) {
    return error ? <p className="error">{error}</p> : <p>Loading...</p>;
  }

  const seatLabel = (seat) => `${seat.row_label}${seat.seat_number}`;

  const seatPrice = (seat) =>
    Number(showtime.price) +
    (seat.seat_type === "premium" ? Number(showtime.premium_extra) : 0);

  const selectedSeats = seats.filter((s) => selected.includes(s.id));
  const total = selectedSeats.reduce((sum, s) => sum + seatPrice(s), 0);

  // Group seats by row: { A: [...], B: [...] }
  const rows = {};
  for (const seat of seats) {
    if (!rows[seat.row_label]) rows[seat.row_label] = [];
    rows[seat.row_label].push(seat);
  }

  function toggleSeat(seat) {
    if (seat.booked) return;
    setError("");
    setSelected((prev) => {
      if (prev.includes(seat.id)) return prev.filter((x) => x !== seat.id);
      if (prev.length >= MAX_SEATS) return prev;
      return [...prev, seat.id];
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const booking = await createBooking({
        showtimeId: showtime.id,
        seatIds: selected,
        name,
        email,
      });
      navigate("/confirmation", {
        state: { booking, showtime, seatLabels: selectedSeats.map(seatLabel) },
      });
    } catch (err) {
      setError(err.message);
      setSelected([]);
      // Reload seats so the ones that were just taken show as booked
      getSeats(id).then(setSeats).catch(() => {});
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

      <div className="screen-bar">SCREEN</div>

      <div className="seat-map">
        {Object.entries(rows).map(([rowLabel, rowSeats]) => (
          <div key={rowLabel} className="seat-row">
            <span className="row-label">{rowLabel}</span>
            {rowSeats.map((seat) => {
              const isSelected = selected.includes(seat.id);
              const classes = [
                "seat",
                seat.seat_type === "premium" ? "premium" : "",
                seat.booked ? "booked" : "",
                isSelected ? "selected" : "",
              ].join(" ");
              return (
                <button
                  key={seat.id}
                  type="button"
                  className={classes}
                  disabled={seat.booked}
                  onClick={() => toggleSeat(seat)}
                  title={`${seatLabel(seat)} · Rs. ${seatPrice(seat)}`}
                >
                  {seat.seat_number}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="legend">
        <span><i className="seat-sample" /> Available</span>
        <span><i className="seat-sample premium" /> Premium (+Rs. {showtime.premium_extra})</span>
        <span><i className="seat-sample selected" /> Selected</span>
        <span><i className="seat-sample booked" /> Booked</span>
      </div>

      <div className="summary">
        <h2>Your booking</h2>
        {selectedSeats.length === 0 ? (
          <p className="meta">Click seats to select them (up to {MAX_SEATS}).</p>
        ) : (
          <>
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