import "dotenv/config";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { monthsRouter } from "./routes/months.js";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET no está configurado.");

const app = express();
app.use(cors({ origin: process.env.WEB_ORIGIN?.split(",") ?? true }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/months", monthsRouter);
app.use("/api/dashboard", dashboardRouter);

app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));

const port = Number(process.env.PORT ?? 4088);
app.listen(port, "127.0.0.1", () => console.log(`API disponible en http://127.0.0.1:${port}`));
