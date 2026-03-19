import { Router } from "express";
import { db, medicationsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

function formatMed(med: any, doctorName?: string) {
  return {
    ...med,
    takenAt: med.takenAt ? med.takenAt.toISOString() : null,
    createdAt: med.createdAt.toISOString(),
    doctorName: doctorName || null,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const user = (req as any).currentUser;
  const meds = await db.select().from(medicationsTable)
    .where(and(eq(medicationsTable.patientId, user.id), eq(medicationsTable.isActive, true)));
  res.json(meds.map(m => formatMed(m)));
});

router.get("/patient/:patientId", requireAuth, async (req, res) => {
  const patientId = parseInt(req.params.patientId);
  const meds = await db
    .select({
      id: medicationsTable.id,
      patientId: medicationsTable.patientId,
      name: medicationsTable.name,
      dosage: medicationsTable.dosage,
      frequency: medicationsTable.frequency,
      scheduledTime: medicationsTable.scheduledTime,
      instructions: medicationsTable.instructions,
      prescribedBy: medicationsTable.prescribedBy,
      doctorName: usersTable.firstName,
      isTaken: medicationsTable.isTaken,
      takenAt: medicationsTable.takenAt,
      isActive: medicationsTable.isActive,
      createdAt: medicationsTable.createdAt,
    })
    .from(medicationsTable)
    .leftJoin(usersTable, eq(medicationsTable.prescribedBy, usersTable.id))
    .where(and(eq(medicationsTable.patientId, patientId), eq(medicationsTable.isActive, true)));

  res.json(meds.map(m => ({
    ...m,
    takenAt: m.takenAt ? m.takenAt.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
  })));
});

router.post("/", requireAuth, requireRole(["doctor", "admin"]), async (req, res) => {
  const user = (req as any).currentUser;
  const { patientId, name, dosage, frequency, scheduledTime, instructions } = req.body;
  if (!patientId || !name || !dosage || !frequency || !scheduledTime) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [med] = await db.insert(medicationsTable).values({
    patientId, name, dosage, frequency, scheduledTime, instructions,
    prescribedBy: user.id, isTaken: false, isActive: true,
  }).returning();

  res.status(201).json(formatMed(med));
});

router.put("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, dosage, frequency, scheduledTime, instructions, isActive } = req.body;
  const updates: any = {};
  if (name !== undefined) updates.name = name;
  if (dosage !== undefined) updates.dosage = dosage;
  if (frequency !== undefined) updates.frequency = frequency;
  if (scheduledTime !== undefined) updates.scheduledTime = scheduledTime;
  if (instructions !== undefined) updates.instructions = instructions;
  if (isActive !== undefined) updates.isActive = isActive;

  const [updated] = await db.update(medicationsTable).set(updates).where(eq(medicationsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Medication not found" }); return; }
  res.json(formatMed(updated));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.update(medicationsTable).set({ isActive: false }).where(eq(medicationsTable.id, id));
  res.json({ success: true });
});

router.post("/:id/taken", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [updated] = await db.update(medicationsTable)
    .set({ isTaken: true, takenAt: new Date() })
    .where(eq(medicationsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Medication not found" }); return; }
  res.json({ success: true });
});

export default router;
