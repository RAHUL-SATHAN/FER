import { Router } from "express";
import { db, patientProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

router.post("/", requireAuth, requireRole(["admin", "doctor"]), async (req, res) => {
  const { patientId, doctorId } = req.body;
  if (!patientId || !doctorId) {
    res.status(400).json({ error: "patientId and doctorId are required" });
    return;
  }

  await db.update(patientProfilesTable)
    .set({ assignedDoctorId: doctorId })
    .where(eq(patientProfilesTable.userId, patientId));

  res.json({ success: true });
});

export default router;
