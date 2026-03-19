import { Router } from "express";
import { db, usersTable, patientProfilesTable, doctorProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  const doctors = await db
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
    .where(eq(usersTable.role, "doctor"));

  res.json(doctors);
});

router.get("/:id/patients", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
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
    .where(eq(patientProfilesTable.assignedDoctorId, id));

  res.json(patients);
});

export default router;
