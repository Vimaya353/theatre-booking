import "dotenv/config";
import { pool } from "../src/db/client.js";

const TOKEN = process.env.TMDB_TOKEN;
if (!TOKEN) {
  console.error("Add TMDB_TOKEN to server/.env first");
  process.exit(1);
}

const IMG = "https://image.tmdb.org/t/p";

// The release year helps TMDB pick the right film
const YEARS = {
  Inception: 2010,
  "The Dark Knight": 2008,
  Interstellar: 2014,
  "Spider-Man: Into the Spider-Verse": 2018,
  "Spirited Away": 2001,
  Parasite: 2019,
};

const { rows } = await pool.query("SELECT id, title FROM movies ORDER BY id");

for (const movie of rows) {
  let url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(movie.title)}&include_adult=false`;
  if (YEARS[movie.title]) url += `&year=${YEARS[movie.title]}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${TOKEN}`, accept: "application/json" },
  });
  if (!res.ok) {
    console.log(`TMDB error for ${movie.title}: ${res.status}`);
    continue;
  }

  const hit = (await res.json()).results?.[0];
  if (!hit?.poster_path) {
    console.log(`No poster found for ${movie.title}`);
    continue;
  }

  await pool.query(
    "UPDATE movies SET poster_url = $1, backdrop_url = $2 WHERE id = $3",
    [
      `${IMG}/w780${hit.poster_path}`,
      hit.backdrop_path ? `${IMG}/w1280${hit.backdrop_path}` : null,
      movie.id,
    ]
  );
  console.log(`Updated ${movie.title}  ->  matched "${hit.title}" (${hit.release_date})`);
}

await pool.end();