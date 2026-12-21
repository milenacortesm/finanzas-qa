import { EntryOwner } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib.js";
import { requireAuth } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";

export const monthsRouter = Router();
monthsRouter.use(requireAuth);

monthsRouter.get("/", async (req: AuthRequest, res) => {
  const months = await prisma.financeMonth.findMany({
    where: { householdId: req.auth!.householdId },
    orderBy: [{ year: "asc" }, { monthNumber: "asc" }, { createdAt: "asc" }]
  });
  res.json(months);
});

monthsRouter.post("/", async (req: AuthRequest, res) => {
  const parsed = z.object({
    name: z.string().min(2),
    year: z.number().int().optional(),
    monthNumber: z.number().int().min(1).max(12).optional(),
    copyFromMonthId: z.string().optional()
  }).safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ message: "Datos del mes inválidos." });

  const created = await prisma.$transaction(async tx => {
    const month = await tx.financeMonth.create({
      data: {
        name: parsed.data.name,
        year: parsed.data.year,
        monthNumber: parsed.data.monthNumber,
        householdId: req.auth!.householdId
      }
    });

    if (parsed.data.copyFromMonthId) {
      const source = await tx.financeMonth.findFirst({
        where: {
          id: parsed.data.copyFromMonthId,
          householdId: req.auth!.householdId
        },
        include: { entries: true }
      });

      if (source?.entries.length) {
        await tx.financeEntry.createMany({
          data: source.entries.map(entry => ({
            monthId: month.id,
            owner: entry.owner,
            section: entry.section,
            label: entry.label,
            amount: entry.amount,
            currency: entry.currency,
            notes: entry.notes,
            sortOrder: entry.sortOrder
          }))
        });
      }
    }

    return month;
  });

  res.status(201).json(created);
});

monthsRouter.get("/:monthId", async (req: AuthRequest, res) => {
  const month = await prisma.financeMonth.findFirst({
    where: { id: String(req.params.monthId), householdId: req.auth!.householdId },
    include: { entries: { orderBy: { sortOrder: "asc" } } }
  });

  if (!month) return res.status(404).json({ message: "Mes no encontrado." });
  res.json(month);
});

monthsRouter.post("/:monthId/entries", async (req: AuthRequest, res) => {
  const parsed = z.object({
    owner: z.nativeEnum(EntryOwner),
    section: z.string().min(1),
    label: z.string().min(1),
    amount: z.number().nullable().optional(),
    currency: z.string().default("EUR"),
    notes: z.string().nullable().optional(),
    sortOrder: z.number().int().default(0)
  }).safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ message: "Registro inválido." });

  const month = await prisma.financeMonth.findFirst({
    where: { id: String(req.params.monthId), householdId: req.auth!.householdId }
  });
  if (!month) return res.status(404).json({ message: "Mes no encontrado." });

  const entry = await prisma.financeEntry.create({
    data: { ...parsed.data, monthId: month.id }
  });
  res.status(201).json(entry);
});

monthsRouter.patch("/:monthId/entries/:entryId", async (req: AuthRequest, res) => {
  const parsed = z.object({
    owner: z.nativeEnum(EntryOwner).optional(),
    section: z.string().min(1).optional(),
    label: z.string().min(1).optional(),
    amount: z.number().nullable().optional(),
    currency: z.string().optional(),
    notes: z.string().nullable().optional(),
    sortOrder: z.number().int().optional()
  }).safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ message: "Cambios inválidos." });

  const entry = await prisma.financeEntry.findFirst({
    where: {
      id: String(req.params.entryId),
      monthId: String(req.params.monthId),
      month: { householdId: req.auth!.householdId }
    }
  });
  if (!entry) return res.status(404).json({ message: "Registro no encontrado." });

  const updated = await prisma.financeEntry.update({
    where: { id: entry.id },
    data: parsed.data
  });
  res.json(updated);
});

monthsRouter.delete("/:monthId/entries/:entryId", async (req: AuthRequest, res) => {
  const entry = await prisma.financeEntry.findFirst({
    where: {
      id: String(req.params.entryId),
      monthId: String(req.params.monthId),
      month: { householdId: req.auth!.householdId }
    }
  });
  if (!entry) return res.status(404).json({ message: "Registro no encontrado." });

  await prisma.financeEntry.delete({ where: { id: entry.id } });
  res.status(204).send();
});
