import { Router } from "express";
import { prisma } from "../lib.js";
import { requireAuth } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/:monthId", async (req: AuthRequest, res) => {
  const month = await prisma.financeMonth.findFirst({
    where: { id: String(req.params.monthId), householdId: req.auth!.householdId },
    include: { entries: true }
  });
  if (!month) return res.status(404).json({ message: "Mes no encontrado." });

  const value = (owner: "ANA" | "LEO" | "SHARED", label: string) =>
    month.entries.find(entry =>
      entry.owner === owner &&
      entry.label.trim().toLowerCase() === label.trim().toLowerCase()
    )?.amount ?? 0;

  const person = (owner: "ANA" | "LEO") => ({
    income: value(owner, "Ingreso después de impuestos"),
    taxes: value(owner, "Total impuestos y cuotas"),
    household: value(owner, "Gastos del hogar"),
    personal: value(owner, "Total gastos personales"),
    savings: value(owner, "Ahorros")
  });

  const ana = person("ANA");
  const leo = person("LEO");
  const sharedHousehold = value("SHARED", "Gastos del hogar");

  res.json({
    month: { id: month.id, name: month.name },
    family: {
      income: ana.income + leo.income,
      household: sharedHousehold || ana.household + leo.household,
      savings: ana.savings + leo.savings
    },
    ana,
    leo
  });
});
