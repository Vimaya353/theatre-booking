import { useLocation, Link } from "react-router-dom";

export default function ConfirmationPage() {
  const { state } = useLocation();

  if (!state) {
    return (
      <div>
        <p>No booking to show.</p>
        <Link to="/" className="back">← Back to movies</Link>
      </div>
    );
  }

  const { booking, showtime, seatLabels } = state;

  return (
    <div className="detail">
      <h1>🎉 Booking confirmed!</h1>
      <div className="ticket">
        <p className="meta">Booking #{booking.bookingId}</p>
        <h2>{showtime.title}</h2>
        <p>{showtime.theatre_name} · {showtime.screen_name}</p>
        <p>
          {new Date(showtime.starts_at).toLocaleString([], {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        <p>Seats: <strong>{seatLabels.join(", ")}</strong></p>
        <p>Total paid: <strong>Rs. {booking.total}</strong></p>
      </div>
      <Link to="/" className="back">← Book another movie</Link>
    </div>
  );
}