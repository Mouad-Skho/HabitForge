import express from "express";
import helmet from "helmet";
import cors from "cors";
import { router } from "./routes.js";

const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((o) => o.trim()).filter(Boolean)
    : []),
];

export const app = express();
app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));
app.use("/api", router);                      // local dev / direct
app.use("/.netlify/functions/api", router);   // path seen after Netlify rewrite