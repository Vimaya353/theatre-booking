import "dotenv/config";
import express from "express";
import cors from "cors";
import moviesRouter from "./routes/movies.js";
import showtimesRouter from "./routes/showtimes.js";
import bookingsRouter from "./routes/bookings.js";

const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
  })
);
app.use(express.json());

app.get("/",(req,res) => {
    res.send("Theatre booking API is running");
});

app.use("/api/movies",moviesRouter);
app.use("/api/showtimes", showtimesRouter);
app.use("/api/bookings", bookingsRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT,() => {
    console.log(`Server running on http://localhost:${PORT}`);
});