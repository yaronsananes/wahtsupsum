import { db } from "./db";
import {
  messages, summaries, markedChats,
  type InsertMessage, type InsertSummary, type InsertMarkedChat,
  type Message, type Summary, type MarkedChat,
} from "@shared/schema";
import { eq, desc, inArray } from "drizzle-orm";

export interface IStorage {
  getMessages(): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessagesProcessed(ids: number[]): Promise<void>;

  getSummaries(): Promise<Summary[]>;
  getSummaryByDate(date: string): Promise<Summary | undefined>;
  createSummary(summary: InsertSummary): Promise<Summary>;

  getMarkedChats(): Promise<MarkedChat[]>;
  getMarkedChatByChatId(chatId: string): Promise<MarkedChat | undefined>;
  upsertMarkedChat(chat: InsertMarkedChat): Promise<MarkedChat>;
  toggleMarkChat(chatId: string, isMarked: boolean): Promise<MarkedChat | undefined>;
  updateLastScanned(chatId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.timestamp));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async markMessagesProcessed(ids: number[]): Promise<void> {
    if (ids.length === 0) return;
    await db.update(messages).set({ processed: true }).where(inArray(messages.id, ids));
  }

  async getSummaries(): Promise<Summary[]> {
    return await db.select().from(summaries).orderBy(desc(summaries.createdAt));
  }

  async getSummaryByDate(date: string): Promise<Summary | undefined> {
    const [summary] = await db.select().from(summaries).where(eq(summaries.date, date));
    return summary;
  }

  async createSummary(insertSummary: InsertSummary): Promise<Summary> {
    const [summary] = await db.insert(summaries).values(insertSummary).returning();
    return summary;
  }

  async getMarkedChats(): Promise<MarkedChat[]> {
    return await db.select().from(markedChats).orderBy(markedChats.chatName);
  }

  async getMarkedChatByChatId(chatId: string): Promise<MarkedChat | undefined> {
    const [chat] = await db.select().from(markedChats).where(eq(markedChats.chatId, chatId));
    return chat;
  }

  async upsertMarkedChat(chat: InsertMarkedChat): Promise<MarkedChat> {
    const [result] = await db
      .insert(markedChats)
      .values(chat)
      .onConflictDoUpdate({
        target: markedChats.chatId,
        set: {
          chatName: chat.chatName,
          isGroup: chat.isGroup,
          participantCount: chat.participantCount,
        },
      })
      .returning();
    return result;
  }

  async toggleMarkChat(chatId: string, isMarked: boolean): Promise<MarkedChat | undefined> {
    const [result] = await db
      .update(markedChats)
      .set({ isMarked })
      .where(eq(markedChats.chatId, chatId))
      .returning();
    return result;
  }

  async updateLastScanned(chatId: string): Promise<void> {
    await db
      .update(markedChats)
      .set({ lastScanned: new Date() })
      .where(eq(markedChats.chatId, chatId));
  }
}

export const storage = new DatabaseStorage();
