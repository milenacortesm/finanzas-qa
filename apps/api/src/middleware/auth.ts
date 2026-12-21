import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import type { AuthRequest, JwtPayload } from "../types.js";

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Autenticación requerida." });
  }

  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    next();
  } catch {
    return res.status(401).json({ message: "Sesión inválida o vencida." });
  }
}
