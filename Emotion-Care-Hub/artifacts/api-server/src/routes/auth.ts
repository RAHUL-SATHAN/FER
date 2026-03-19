import { Router } from "express";
import { db, usersTable, patientProfilesTable, doctorProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "salt_health_emotion").digest("hex");
}

function sanitizeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash, ...rest } = user;
  return {
    ...rest,
    createdAt: rest.createdAt.toISOString(),
  };
}

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const hash = hashPassword(password);
  if (hash !== user.passwordHash) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (!user.isActive) {
    res.status(403).json({ error: "Account is inactive" });
    return;
  }

  const token = Buffer.from(JSON.stringify({ id: user.id, role: user.role })).toString("base64");
  (req as any).session = { userId: user.id };
  res.cookie("auth_token", token, { httpOnly: false, maxAge: 86400000 });
  res.json({ user: sanitizeUser(user), token });
});

router.post("/logout", (_req, res) => {
  res.clearCookie("auth_token");
  res.json({ success: true });
});

router.get("/me", async (req, res) => {
  const token = req.cookies?.auth_token || req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString());
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, decoded.id));
    if (!user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    res.json(sanitizeUser(user));
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

export { hashPassword };
export default router;
