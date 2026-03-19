import { Router } from "express";
import { db, usersTable, patientProfilesTable, doctorProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  const patients = await db
    .select({
      id: patientProfilesTable.id,
      userId: patientProfilesTable.userId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientProfilesTable.dateOfBirth,
      bloodType: patientProfilesTable.bloodType,
      allergies: patientProfilesTable.allergies,
      medicalHistory: patientProfilesTable.medicalHistory,
      assignedDoctorId: patientProfilesTable.assignedDoctorId,
      isActive: usersTable.isActive,
    })
    .from(patientProfilesTable)
    .innerJoin(usersTable, eq(patientProfilesTable.userId, usersTable.id))
    .where(eq(usersTable.role, "patient"));

  res.json(patients);
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [patient] = await db
    .select({
      id: patientProfilesTable.id,
      userId: patientProfilesTable.userId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientProfilesTable.dateOfBirth,
      bloodType: patientProfilesTable.bloodType,
      allergies: patientProfilesTable.allergies,
      medicalHistory: patientProfilesTable.medicalHistory,
      assignedDoctorId: patientProfilesTable.assignedDoctorId,
      isActive: usersTable.isActive,
    })
    .from(patientProfilesTable)
    .innerJoin(usersTable, eq(patientProfilesTable.userId, usersTable.id))
    .where(eq(usersTable.id, id));

  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }
  res.json(patient);
});

router.get("/:id/doctor", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [profile] = await db.select().from(patientProfilesTable).where(eq(patientProfilesTable.userId, id));
  if (!profile?.assignedDoctorId) { res.status(404).json({ error: "No doctor assigned" }); return; }

  const [doctor] = await db
    .select({
      id: doctorProfilesTable.id,
      userId: doctorProfilesTable.userId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      email: usersTable.email,
      phone: usersTable.phone,
      specialization: doctorProfilesTable.specialization,
      licenseNumber: doctorProfilesTable.licenseNumber,
      isActive: usersTable.isActive,
    })
    .from(doctorProfilesTable)
    .innerJoin(usersTable, eq(doctorProfilesTable.userId, usersTable.id))
    .where(eq(usersTable.id, profile.assignedDoctorId));

  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }
  res.json(doctor);
});

export default router;
