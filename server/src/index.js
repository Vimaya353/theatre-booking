import "dotenv/config";
import express from "express";
import cors from "cors";
import moviesRouter from "./routes/movies.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/",(req,res) => {
    res.send("Theatre booking API is running");
});

app.use("/api/movies",moviesRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT,() => {
    console.log(`Server running on http://localhost:${PORT}`);
});