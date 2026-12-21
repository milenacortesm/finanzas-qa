import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib.js";
import { requireAuth } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const parsed = z.object({
    email: z.string().email(),
    password: z.string().min(8)
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Credenciales inválidas." });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ message: "Correo o contraseña incorrectos." });
  }

  const token = jwt.sign(
    { userId: user.id, householdId: user.householdId, email: user.email },
    process.env.JWT_SECRET!,
    { expiresIn: "12h" }
  );

  res.json({
    token,
    user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role }
  });
});

authRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, email: true, displayName: true, role: true, householdId: true }
  });
  res.json(user);
});
