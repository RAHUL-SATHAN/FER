import { Router } from "express";
import { db, appointmentsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function formatAppt(appt: any) {
  return {
    ...appt,
    scheduledAt: appt.scheduledAt instanceof Date ? appt.scheduledAt.toISOString() : appt.scheduledAt,
    createdAt: appt.createdAt instanceof Date ? appt.createdAt.toISOString() : appt.createdAt,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const user = (req as any).currentUser;
  let appointments: any[] = [];

  if (user.role === "admin") {
    appointments = await db
      .select({
        id: appointmentsTable.id,
        patientId: appointmentsTable.patientId,
        counsellorId: appointmentsTable.counsellorId,
        patientName: usersTable.firstName,
        scheduledAt: appointmentsTable.scheduledAt,
        duration: appointmentsTable.duration,
        notes: appointmentsTable.notes,
        status: appointmentsTable.status,
        meetingLink: appointmentsTable.meetingLink,
        createdAt: appointmentsTable.createdAt,
      })
      .from(appointmentsTable)
      .leftJoin(usersTable, eq(appointmentsTable.patientId, usersTable.id));
  } else if (user.role === "patient") {
    appointments = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, user.id));
  } else if (user.role === "counsellor") {
    appointments = await db.select().from(appointmentsTable).where(eq(appointmentsTable.counsellorId, user.id));
  } else {
    appointments = await db.select().from(appointmentsTable);
  }

  res.json(appointments.map(formatAppt));
});

router.post("/", requireAuth, async (req, res) => {
  const user = (req as any).currentUser;
  const { patientId, counsellorId, scheduledAt, duration, notes, meetingLink } = req.body;
  if (!patientId || !counsellorId || !scheduledAt) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [appt] = await db.insert(appointmentsTable).values({
    patientId,
    counsellorId,
    scheduledAt: new Date(scheduledAt),
    duration: duration || 30,
    notes,
    meetingLink,
    status: "scheduled",
  }).returning();

  await db.insert(notificationsTable).values({
    userId: patientId,
    type: "appointment_reminder",
    title: "New Appointment Scheduled",
    message: `Your counselling session has been scheduled for ${new Date(scheduledAt).toLocaleString()}.`,
    isRead: false,
  });

  res.status(201).json(formatAppt(appt));
});

router.put("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { scheduledAt, duration, notes, status, meetingLink } = req.body;
  const updates: any = {};
  if (scheduledAt !== undefined) updates.scheduledAt = new Date(scheduledAt);
  if (duration !== undefined) updates.duration = duration;
  if (notes !== undefined) updates.notes = notes;
  if (status !== undefined) updates.status = status;
  if (meetingLink !== undefined) updates.meetingLink = meetingLink;

  const [updated] = await db.update(appointmentsTable).set(updates).where(eq(appointmentsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Appointment not found" }); return; }
  res.json(formatAppt(updated));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id));
  res.json({ success: true });
});

export default router;
