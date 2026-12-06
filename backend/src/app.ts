import express from "express";
import { router } from "./routes.js";

export const app = express();
app.use(express.json());
app.use("/api", router);                      // local dev / direct
app.use("/.netlify/functions/api", router);   // path seen after Netlify rewrite