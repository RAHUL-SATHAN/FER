import { pgTable, serial, integer, text, real, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const emotionEnum = pgEnum("emotion_type", [
  "happy", "sad", "angry", "fearful", "disgusted", "surprised", "neutral", "anxious", "stressed"
]);

export const emotionRecordsTable = pgTable("emotion_records", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  emotion: emotionEnum("emotion").notNull(),
  confidence: real("confidence").notNull(),
  eci: real("eci").notNull(),
  rawData: text("raw_data"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertEmotionRecordSchema = createInsertSchema(emotionRecordsTable).omit({ id: true });
export type InsertEmotionRecord = z.infer<typeof insertEmotionRecordSchema>;
export type EmotionRecord = typeof emotionRecordsTable.$inferSelect;
