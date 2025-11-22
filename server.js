import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import helmet from "helmet";
import authRoute from "./route/auth.route.js";
import { db } from "./config/db.js";
import "dotenv/config.js";
import { limiter } from "./utils/rateLimiter.js";
import "./model/associations.js";
import noteRoute from "./route/note.route.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(morgan("dev"));
app.use(
  cors({
    origin: "http://localhost:3000", // Adjust as needed
    credentials: true,
  })
);
app.use(express.json());
app.use(limiter);
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoute);
app.use("/api/notes", noteRoute);

// Synchronize Database and Start Server
db.sync()
  .then(() => {
    console.log("Database synchronized");
  })
  .catch((err) => {
    console.error("Error synchronizing database:", err);
  });

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
