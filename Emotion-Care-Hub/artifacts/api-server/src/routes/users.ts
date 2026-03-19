import { Router } from "express";
import { db, usersTable, patientProfilesTable, doctorProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

function sanitizeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash, ...rest } = user;
  return {
    ...rest,
    createdAt: rest.createdAt.toISOString(),
  };
}

router.get("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const { role } = req.query;
  let query = db.select().from(usersTable);
  if (role) {
    const users = await db.select().from(usersTable).where(eq(usersTable.role, role as any));
    res.json(users.map(sanitizeUser));
    return;
  }
  const users = await query;
  res.json(users.map(sanitizeUser));
});

router.post("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const { username, email, password, role, firstName, lastName, phone } = req.body;
  if (!username || !email || !password || !role || !firstName || !lastName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const passwordHash = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    username, email, passwordHash, role, firstName, lastName, phone, isActive: true
  }).returning();

  if (role === "patient") {
    await db.insert(patientProfilesTable).values({ userId: user.id });
  } else if (role === "doctor") {
    await db.insert(doctorProfilesTable).values({ userId: user.id });
  }

  res.status(201).json(sanitizeUser(user));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(sanitizeUser(user));
});

router.put("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const currentUser = (req as any).currentUser;
  if (currentUser.role !== "admin" && currentUser.id !== id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { email, firstName, lastName, phone, isActive } = req.body;
  const updates: any = {};
  if (email !== undefined) updates.email = email;
  if (firstName !== undefined) updates.firstName = firstName;
  if (lastName !== undefined) updates.lastName = lastName;
  if (phone !== undefined) updates.phone = phone;
  if (isActive !== undefined && currentUser.role === "admin") updates.isActive = isActive;

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  res.json(sanitizeUser(updated));
});

router.delete("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ success: true });
});

export default router;
