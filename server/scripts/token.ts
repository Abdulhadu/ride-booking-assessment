import jwt from "jsonwebtoken";
import { config } from "../src/config.js";

const userId = process.argv[2] ?? "1";
console.log(
  jwt.sign({ role: "rider" }, config.jwtSecret, { subject: userId, expiresIn: "8h" }),
);
