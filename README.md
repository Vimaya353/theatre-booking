# 🎬 CinemaSeat

A full-stack movie seat booking app with an interactive curved seat map, timed seat holds, and **double booking prevented at the database level**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-ff2e4d?style=for-the-badge)](https://theatre-booking-kappa.vercel.app/)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

**🔗 Live demo: https://theatre-booking-kappa.vercel.app/**

> ⏳ The backend runs on a free hosting tier and sleeps when idle, so the **first load can take up to a minute**. After that it's fast.
> 🔒 This is a demo. Please use **fake names and emails** when testing a booking.

## Features

- 🎭 **Cinematic intro:** a curtain-opening animation when you first visit
- 🎞 **Movie browsing** with real posters and backdrops, and 3D tilt cards
- 🕒 **Showtimes** grouped by day, with theatre and screen details
- 💺 **Curved, fan-shaped seat map** (SVG) with an aisle, row labels, and standard and premium seats
- ⏱ **Seat holds:** clicking a seat reserves it for 5 minutes, with a live countdown. Other people see it as held, and it frees itself if you walk away
- ✅ **Booking and ticket confirmation** with the seats and total price
- 🛡 **Double-booking protection** enforced by the database (see below)
- 📱 Responsive layout, keyboard-accessible seats, and reduced-motion support

## How double booking is prevented

Checking "is this seat free?" and then booking it is a **race condition**: two people can both pass the check at the same moment. CinemaSeat doesn't rely on that check. It uses several layers:

1. **Seat holds:** `seat_holds` has `UNIQUE (showtime_id, seat_id)`, so only one person can hold a seat at a time.
2. **Hold validation:** the booking endpoint confirms every seat is still held by the same customer and hasn't expired.
3. **Database constraint:** `booking_seats` has `UNIQUE (showtime_id, seat_id)`, so even if the code had a bug, the database refuses a second booking of the same seat.
4. **Transactions:** the booking, its seats, and the hold cleanup run in one transaction. If anything fails, everything is rolled back, so there's never a half-finished booking.

```sql
CREATE TABLE booking_seats (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
  seat_id INTEGER NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  UNIQUE (showtime_id, seat_id)
);
```

**Test it yourself:** open the same showtime in two browsers, hold the same seat in both, and the second person is refused.

## Tech stack

| Layer    | Technology                                           |
| -------- | ---------------------------------------------------- |
| Frontend | React (Vite), React Router, SVG, CSS animations      |
| Backend  | Node.js, Express                                     |
| Database | PostgreSQL (Neon)                                    |
| Hosting  | Vercel (frontend), Render (backend), Neon (database) |
| Data     | TMDB API (movie posters and backdrops)               |

```
Browser (React on Vercel)  →  Express API (Render)  →  PostgreSQL (Neon)
```

## API endpoints

| Method | Endpoint                           | What it does                                      |
| ------ | ---------------------------------- | ------------------------------------------------- |
| GET    | `/api/movies`                      | List all movies                                   |
| GET    | `/api/movies/:id`                  | One movie                                         |
| GET    | `/api/movies/:id/showtimes`        | Upcoming showtimes for a movie                    |
| GET    | `/api/showtimes/:id`               | One showtime, with its movie, theatre, and prices |
| GET    | `/api/showtimes/:id/seats?token=`  | All seats with booked, held, and "mine" status    |
| POST   | `/api/showtimes/:id/holds`         | Hold a seat for 5 minutes                         |
| POST   | `/api/showtimes/:id/holds/release` | Release a held seat                               |
| POST   | `/api/bookings`                    | Confirm a booking                                 |

## Database

`movies` · `theatres` · `screens` · `seats` · `showtimes` · `seat_holds` · `bookings` · `booking_seats`

The full schema is in [`server/src/db/schema.sql`](server/src/db/schema.sql).

## Project structure

```
theatre-booking/
├── client/                  React app
│   └── src/
│       ├── components/      Curtain, MovieCard, SeatMap
│       ├── pages/           Movies, MovieDetail, SeatSelection, Confirmation
│       └── api.js           All calls to the backend
└── server/                  Express API
    ├── scripts/             fetch-posters.js (one-off TMDB script)
    └── src/
        ├── routes/          movies, showtimes, bookings
        ├── db/              client.js, schema.sql, seed.sql
        └── config.js        Prices and hold duration
```

## Run it locally

You need Node.js 18+ and a Postgres database (a free [Neon](https://neon.tech) project works).

```bash
git clone https://github.com/Vimaya353/theatre-booking.git
cd theatre-booking
```

**1. Database:** run `server/src/db/schema.sql`, then `server/src/db/seed.sql`, in your database's SQL editor. Run the seed only once, on an empty database.

**2. Backend:** create `server/.env`:

```
DATABASE_URL=postgresql://neondb_owner:npg_eubJUEty45Vp@ep-shy-feather-bnq2dmpz-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
PORT=5000
```

```bash
cd server
npm install
npm run dev
```

**3. Frontend:** create `client/.env`:

```
VITE_API_URL=http://localhost:5000
```

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173.

**Optional: posters.** Get a free TMDB API Read Access Token, add `TMDB_TOKEN=...` to `server/.env`, then run `node scripts/fetch-posters.js` from the `server` folder.

## Design decisions

- **The server decides prices and validity.** The browser only sends seat IDs, and the total is calculated on the server, so it can't be tampered with.
- **Input validation** on every endpoint, and **parameterised SQL queries** everywhere to prevent SQL injection.
- **Holds use a per-tab token** (stored in `sessionStorage`) instead of logins, which keeps guest checkout simple.
- **Seat availability refreshes every 5 seconds** by polling.

## Limitations and roadmap

This is a portfolio project, so some things are intentionally simple:

- Guest checkout only (name and email, no accounts yet)
- No payment processing, and no real tickets are issued
- Seat updates use polling rather than live push

Planned:

- [ ] Real-time seat updates with Socket.io
- [ ] User accounts, booking history, and cancellations
- [ ] Automated tests (including a concurrent-booking test) and CI

## Credits

Movie data and images are provided by [TMDB](https://www.themoviedb.org/). _This product uses the TMDB API but is not endorsed or certified by TMDB._ This project is non-commercial, and all booking data is for demonstration only.
