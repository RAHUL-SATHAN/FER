import { Router } from "express";
import { db, emotionRecordsTable, notificationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function formatEmotion(e: any) {
  return {
    ...e,
    timestamp: e.timestamp.toISOString(),
  };
}

router.get("/my", requireAuth, async (req, res) => {
  const user = (req as any).currentUser;
  const limit = parseInt((req.query.limit as string) || "50");
  const records = await db.select().from(emotionRecordsTable)
    .where(eq(emotionRecordsTable.patientId, user.id))
    .orderBy(desc(emotionRecordsTable.timestamp))
    .limit(limit);
  res.json(records.map(formatEmotion));
});

router.get("/patient/:patientId", requireAuth, async (req, res) => {
  const patientId = parseInt(req.params.patientId);
  const limit = parseInt((req.query.limit as string) || "50");
  const records = await db.select().from(emotionRecordsTable)
    .where(eq(emotionRecordsTable.patientId, patientId))
    .orderBy(desc(emotionRecordsTable.timestamp))
    .limit(limit);
  res.json(records.map(formatEmotion));
});

router.post("/", requireAuth, async (req, res) => {
  const user = (req as any).currentUser;
  const { emotion, confidence, eci, rawData } = req.body;
  if (!emotion || confidence === undefined || eci === undefined) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [record] = await db.insert(emotionRecordsTable).values({
    patientId: user.id,
    emotion,
    confidence,
    eci,
    rawData,
    timestamp: new Date(),
  }).returning();

  const highStressEmotions = ["stressed", "anxious", "angry", "fearful"];
  if (highStressEmotions.includes(emotion) && eci > 0.75) {
    await db.insert(notificationsTable).values({
      userId: user.id,
      type: "emotion_alert",
      title: "Emotion Alert",
      message: `High-confidence ${emotion} emotion detected (ECI: ${(eci * 100).toFixed(0)}%). Consider contacting your healthcare provider.`,
      isRead: false,
    });
  }

  res.status(201).json(formatEmotion(record));
});

export default router;
