import { Router } from "express";
import { pool } from "../db/client.js";
import { PREMIUM_EXTRA } from "../config.js";

const router = Router();

router.post("/", async (req, res) => {
  const { showtimeId, seatIds, name, email } = req.body;

  // 1. Check the input is sensible (never trust what the browser sends)
  const validSeats =
    Array.isArray(seatIds) &&
    seatIds.length >= 1 &&
    seatIds.length <= 8 &&
    seatIds.every(Number.isInteger) &&
    new Set(seatIds).size === seatIds.length;

  if (!Number.isInteger(showtimeId) || !validSeats) {
    return res.status(400).json({ error: "Please choose between 1 and 8 seats." });
  }
  if (!name?.trim() || !email?.includes("@")) {
    return res.status(400).json({ error: "Please enter your name and a valid email." });
  }

  const client = await pool.connect();
  try {
    // A transaction means: everything succeeds, or nothing is saved
    await client.query("BEGIN");

    const showtime = await client.query(
      "SELECT id, screen_id, price FROM showtimes WHERE id = $1 AND starts_at > NOW()",
      [showtimeId]
    );
    if (showtime.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "This showtime is not available." });
    }

    // Make sure all seats really belong to this showtime's screen
    const seats = await client.query(
      "SELECT id, seat_type FROM seats WHERE id = ANY($1) AND screen_id = $2",
      [seatIds, showtime.rows[0].screen_id]
    );
    if (seats.rows.length !== seatIds.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Some seats are invalid." });
    }

    // The SERVER works out the price, not the browser
    const basePrice = Number(showtime.rows[0].price);
    const total = seats.rows.reduce(
      (sum, seat) =>
        sum + basePrice + (seat.seat_type === "premium" ? PREMIUM_EXTRA : 0),
      0
    );

    const booking = await client.query(
      `INSERT INTO bookings (showtime_id, customer_name, customer_email, total)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [showtimeId, name.trim(), email.trim(), total]
    );
    const bookingId = booking.rows[0].id;

    // If any seat is already booked, this insert fails with error code 23505
    for (const seat of seats.rows) {
      await client.query(
        `INSERT INTO booking_seats (booking_id, showtime_id, seat_id)
         VALUES ($1, $2, $3)`,
        [bookingId, showtimeId, seat.id]
      );
    }

    await client.query("COMMIT");
    res.status(201).json({ bookingId, total });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23505") {
      return res.status(409).json({
        error: "Sorry, one of those seats was just taken. Please pick different seats.",
      });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  } finally {
    client.release();
  }
});

export default router;