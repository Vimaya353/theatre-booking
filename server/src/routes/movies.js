import { Router } from "express";
import { pool } from "../db/client.js";

const router = Router();

// Get all movies
router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM movies ORDER BY title");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Get one movie by id
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM movies WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Movie not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Get upcoming showtimes for one movie
router.get("/:id/showtimes", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT st.id, st.starts_at, st.price,
              sc.name AS screen_name,
              t.name AS theatre_name,
              t.location
       FROM showtimes st
       JOIN screens sc ON sc.id = st.screen_id
       JOIN theatres t ON t.id = sc.theatre_id
       WHERE st.movie_id = $1 AND st.starts_at > NOW()
       ORDER BY st.starts_at`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;