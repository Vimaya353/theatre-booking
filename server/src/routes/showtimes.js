import { Router } from "express";
import { pool } from "../db/client.js";
import { PREMIUM_EXTRA } from "../config.js";

const router = Router();

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Get details of one showtime (movie, theatre, screen, price)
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

// Get all seats for a showtime, and whether each one is already booked
router.get("/:id/seats", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid showtime id" });

  try {
    const result = await pool.query(
      `SELECT s.id, s.row_label, s.seat_number, s.seat_type,
              (bs.id IS NOT NULL) AS booked
       FROM showtimes st
       JOIN seats s ON s.screen_id = st.screen_id
       LEFT JOIN booking_seats bs
              ON bs.seat_id = s.id AND bs.showtime_id = st.id
       WHERE st.id = $1
       ORDER BY s.row_label, s.seat_number`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;