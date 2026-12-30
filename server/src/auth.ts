import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "./config.js";
import { idSchema } from "./validation.js";

const BEARER_TOKEN = /^Bearer ([^\s]+)$/i;

const tokenPayload = z.object({
  sub: idSchema,
  role: z.string().min(1),
  exp: z.number(),
});

export type AuthenticatedUser = { id: number; role: string };

function verifyToken(token: string): AuthenticatedUser {
  const claims = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
  const { sub, role } = tokenPayload.parse(claims);
  return { id: sub, role };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = BEARER_TOKEN.exec(req.headers.authorization ?? "")?.[1] ?? "";
  try {
    req.user = verifyToken(token);
  } catch {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
