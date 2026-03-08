import { pgTable, text, serial, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  phoneNumber: text("phone_number").notNull(),
  content: text("content").notNull(),
  processed: boolean("processed").default(false),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const summaries = pgTable("summaries", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  content: text("content").notNull(),
  chatId: text("chat_id"),
  chatName: text("chat_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const markedChats = pgTable("marked_chats", {
  id: serial("id").primaryKey(),
  chatId: text("chat_id").notNull().unique(),
  chatName: text("chat_name").notNull(),
  isGroup: boolean("is_group").default(false),
  isMarked: boolean("is_marked").default(true),
  lastScanned: timestamp("last_scanned"),
  participantCount: text("participant_count"),
});

export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, timestamp: true, processed: true });
export const insertSummarySchema = createInsertSchema(summaries).omit({ id: true, createdAt: true });
export const insertMarkedChatSchema = createInsertSchema(markedChats).omit({ id: true, lastScanned: true });

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Summary = typeof summaries.$inferSelect;
export type InsertSummary = z.infer<typeof insertSummarySchema>;
export type MarkedChat = typeof markedChats.$inferSelect;
export type InsertMarkedChat = z.infer<typeof insertMarkedChatSchema>;
