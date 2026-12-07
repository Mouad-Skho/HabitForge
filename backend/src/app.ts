import express from "express";
import helmet from "helmet";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { router } from "./routes.js";

export const app = express();

app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.use("/.netlify/functions/api", router);
app.use("/api", router);

app.use(notFoundHandler);
app.use(errorHandler);
