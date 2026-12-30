import express from "express";
import { errorHandler } from "./errors.js";
import { router as bookingsRouter } from "./routes/bookings.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json());
  app.use("/api", bookingsRouter);
  app.use(errorHandler);
  return app;
}
