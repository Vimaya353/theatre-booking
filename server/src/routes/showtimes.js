import { Router } from "express";
import { pool } from "../db/client.js";
import { PREMIUM_EXTRA, HOLD_SECONDS } from "../config.js";

const router = Router();
const MAX_HELD_SEATS = 8;

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function validToken(token) {
  return typeof token === "string" && token.length >= 16 && token.length <= 100;
}

// Details of one showtime
router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid showtime id" });

  try {
    const result = await pool.query(
      `SELECT st.id, st.starts_at, st.price,
              m.id AS movie_id, m.title,
              sc.name AS screen_name,
              t.name AS theatre_name
       FROM showtimes st
       JOIN movies m ON m.id = st.movie_id
       JOIN screens sc ON sc.id = st.screen_id
       JOIN theatres t ON t.id = sc.theatre_id
       WHERE st.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Showtime not found" });
    }
    res.json({ ...result.rows[0], premium_extra: PREMIUM_EXTRA });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// All seats for a showtime: booked, held by someone else, or held by me
router.get("/:id/seats", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid showtime id" });
  const token = typeof req.query.token === "string" ? req.query.token : "";

  try {
    const result = await pool.query(
      `SELECT s.id, s.row_label, s.seat_number, s.seat_type,
              (bs.id IS NOT NULL) AS booked,
              (h.id IS NOT NULL AND h.hold_token <> $2::text) AS held_by_other,
              (h.id IS NOT NULL AND h.hold_token = $2::text) AS held_by_me,
              CASE WHEN h.hold_token = $2::text
                   THEN EXTRACT(EPOCH FROM (h.expires_at - NOW()))::float
              END AS my_seconds_left
       FROM showtimes st
       JOIN seats s ON s.screen_id = st.screen_id
       LEFT JOIN booking_seats bs
              ON bs.seat_id = s.id AND bs.showtime_id = st.id
       LEFT JOIN seat_holds h
              ON h.seat_id = s.id AND h.showtime_id = st.id
             AND h.expires_at > NOW()
       WHERE st.id = $1
       ORDER BY s.row_label, s.seat_number`,
      [id, token]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Hold one seat for this browser tab
router.post("/:id/holds", async (req, res) => {
  const id = parseId(req.params.id);
  const { seatId, token } = req.body;
  if (!id || !Number.isInteger(seatId) || !validToken(token)) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const showtime = await client.query(
      "SELECT screen_id FROM showtimes WHERE id = $1 AND starts_at > NOW()",
      [id]
    );
    if (showtime.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "This showtime is not available." });
    }

    const seat = await client.query(
      "SELECT id FROM seats WHERE id = $1 AND screen_id = $2",
      [seatId, showtime.rows[0].screen_id]
    );
    if (seat.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Invalid seat." });
    }

    const booked = await client.query(
      "SELECT 1 FROM booking_seats WHERE showtime_id = $1 AND seat_id = $2",
      [id, seatId]
    );
    if (booked.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "That seat is already booked." });
    }

    // Clean up old holds that ran out of time
    await client.query(
      "DELETE FROM seat_holds WHERE showtime_id = $1 AND expires_at <= NOW()",
      [id]
    );

    const mine = await client.query(
      `SELECT COUNT(*)::int AS count FROM seat_holds
       WHERE showtime_id = $1 AND hold_token = $2 AND seat_id <> $3`,
      [id, token, seatId]
    );
    if (mine.rows[0].count >= MAX_HELD_SEATS) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: `You can hold up to ${MAX_HELD_SEATS} seats.` });
    }

    // Insert the hold. If someone else already holds it, nothing is returned.
    const inserted = await client.query(
      `INSERT INTO seat_holds (showtime_id, seat_id, hold_token, expires_at)
       VALUES ($1, $2, $3, NOW() + make_interval(secs => $4))
       ON CONFLICT (showtime_id, seat_id)
       DO UPDATE SET expires_at = EXCLUDED.expires_at
       WHERE seat_holds.hold_token = EXCLUDED.hold_token
       RETURNING id`,
      [id, seatId, token, HOLD_SECONDS]
    );
    if (inserted.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Someone else is holding that seat." });
    }

    // Restart the timer for all of my seats in this showtime
    const updated = await client.query(
      `UPDATE seat_holds
       SET expires_at = NOW() + make_interval(secs => $3)
       WHERE showtime_id = $1 AND hold_token = $2
       RETURNING EXTRACT(EPOCH FROM (expires_at - NOW()))::float AS seconds_left`,
      [id, token, HOLD_SECONDS]
    );

    await client.query("COMMIT");
    res.json({ secondsLeft: updated.rows[0].seconds_left });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  } finally {
    client.release();
  }
});

// Let go of a seat I was holding
router.post("/:id/holds/release", async (req, res) => {
  const id = parseId(req.params.id);
  const { seatId, token } = req.body;
  if (!id || !Number.isInteger(seatId) || !validToken(token)) {
    return res.status(400).json({ error: "Invalid request" });
  }

  try {
    await pool.query(
      "DELETE FROM seat_holds WHERE showtime_id = $1 AND seat_id = $2 AND hold_token = $3",
      [id, seatId, token]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;