import { pgTable, serial, integer, text, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const patientProfilesTable = pgTable("patient_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  dateOfBirth: date("date_of_birth"),
  bloodType: text("blood_type"),
  allergies: text("allergies"),
  medicalHistory: text("medical_history"),
  assignedDoctorId: integer("assigned_doctor_id"),
});

export const insertPatientProfileSchema = createInsertSchema(patientProfilesTable).omit({ id: true });
export type InsertPatientProfile = z.infer<typeof insertPatientProfileSchema>;
export type PatientProfile = typeof patientProfilesTable.$inferSelect;
