# 🎬 CinemaSeat

A full-stack movie seat booking app with an interactive curved seat map and
database-level protection against double booking.

**Live demo:** _(add link after deploying)_

## Features
- Browse movies and showtimes
- Interactive fan-shaped seat map with standard and premium seats
- Server-side price calculation and input validation
- Double-booking prevention using a database UNIQUE constraint inside a transaction

## Tech stack
React (Vite), React Router, Node.js, Express, PostgreSQL (Neon)

## How double booking is prevented
`booking_seats` has `UNIQUE (showtime_id, seat_id)`. If two people book the same
seat at once, the database accepts one insert and rejects the other. The server
rolls back the transaction and returns a friendly "seat just taken" message.

## Run locally
1. Create a Postgres database and run `server/src/db/schema.sql`
2. `server/.env`: `DATABASE_URL=...` and `PORT=5000`
3. `client/.env`: `VITE_API_URL=http://localhost:5000`
4. In `server`: `npm install && npm run dev`
5. In `client`: `npm install && npm run dev`