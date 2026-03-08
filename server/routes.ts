import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import { whatsappService } from "./whatsapp";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ---- Legacy message routes ----
  app.get(api.messages.list.path, async (req, res) => {
    const msgs = await storage.getMessages();
    res.json(msgs);
  });

  app.get(api.summaries.list.path, async (req, res) => {
    const sums = await storage.getSummaries();
    res.json(sums);
  });

  app.post(api.summaries.generate.path, async (req, res) => {
    try {
      const allMessages = await storage.getMessages();
      const unprocessed = allMessages.filter(m => !m.processed);
      if (unprocessed.length === 0) {
        return res.status(400).json({ message: "No new messages to summarize." });
      }
      const messageTexts = unprocessed.map(m => `[${m.timestamp}] From ${m.phoneNumber}: ${m.content}`).join("\n");
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: "Summarize these WhatsApp messages into a concise daily briefing with key points and action items." },
          { role: "user", content: messageTexts }
        ],
        max_completion_tokens: 8192,
      });
      const content = response.choices[0]?.message?.content || "No summary generated.";
      const summary = await storage.createSummary({ date: new Date().toISOString(), content });
      await storage.markMessagesProcessed(unprocessed.map(m => m.id));
      res.status(200).json(summary);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Failed to generate summary" });
    }
  });

  app.post(api.webhook.whatsapp.path, async (req, res) => {
    try {
      const from = req.body.From || req.body.from || "Unknown";
      const body = req.body.Body || req.body.body || req.body.text || "No Content";
      if (from === "Unknown" && body === "No Content") {
        return res.status(200).json({ success: true });
      }
      await storage.createMessage({ phoneNumber: from, content: body });
      res.status(200).json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false });
    }
  });

  // ---- WhatsApp Direct Connection ----

  app.get(api.whatsapp.status.path, (req, res) => {
    const state = whatsappService.getStatus();
    res.json({
      status: state.status,
      qr: state.qrDataUrl,
      phoneNumber: state.phoneNumber,
      name: state.name,
    });
  });

  app.get(api.whatsapp.chats.path, async (req, res) => {
    try {
      const chats = await storage.getMarkedChats();
      res.json(chats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  app.post(api.whatsapp.refreshChats.path, async (req, res) => {
    try {
      const waChats = await whatsappService.getChats();
      for (const chat of waChats) {
        await storage.upsertMarkedChat({
          chatId: chat.chatId,
          chatName: chat.chatName,
          isGroup: chat.isGroup,
          isMarked: false,
          participantCount: chat.participantCount ? String(chat.participantCount) : null,
        });
      }
      res.json({ count: waChats.length });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Failed to refresh chats" });
    }
  });

  app.patch("/api/whatsapp/chats/:chatId/mark", async (req, res) => {
    try {
      const { chatId } = req.params;
      const { isMarked } = req.body;
      if (typeof isMarked !== "boolean") {
        return res.status(400).json({ message: "isMarked must be a boolean" });
      }
      const result = await storage.toggleMarkChat(chatId, isMarked);
      if (!result) return res.status(404).json({ message: "Chat not found" });
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to update chat" });
    }
  });

  app.post(api.whatsapp.scan.path, async (req, res) => {
    try {
      const chats = await storage.getMarkedChats();
      const markedChats = chats.filter(c => c.isMarked);

      if (markedChats.length === 0) {
        return res.status(400).json({ message: "No chats marked for scanning. Please mark at least one chat." });
      }

      const newSummaries = [];

      for (const chat of markedChats) {
        try {
          const msgs = await whatsappService.getMessagesFromChat(chat.chatId, 24);

          if (msgs.length === 0) {
            newSummaries.push(await storage.createSummary({
              date: new Date().toISOString(),
              chatId: chat.chatId,
              chatName: chat.chatName,
              content: "No messages found in the last 24 hours.",
            }));
            await storage.updateLastScanned(chat.chatId);
            continue;
          }

          const messageTexts = msgs
            .map(m => `[${m.timestamp.toLocaleTimeString()}] ${m.from}: ${m.body}`)
            .join("\n");

          const response = await openai.chat.completions.create({
            model: "gpt-5.1",
            messages: [
              {
                role: "system",
                content: `You are a WhatsApp group assistant. Summarize the last 24 hours of messages from the group "${chat.chatName}". 
                Highlight: main topics discussed, decisions made, action items, and anything urgent. Be concise and use bullet points.`
              },
              { role: "user", content: `Here are the last 24 hours of messages:\n\n${messageTexts}` }
            ],
            max_completion_tokens: 8192,
          });

          const content = response.choices[0]?.message?.content || "Summary unavailable.";
          const summary = await storage.createSummary({
            date: new Date().toISOString(),
            chatId: chat.chatId,
            chatName: chat.chatName,
            content,
          });
          newSummaries.push(summary);
          await storage.updateLastScanned(chat.chatId);
        } catch (chatErr) {
          console.error(`Error scanning chat ${chat.chatName}:`, chatErr);
        }
      }

      res.json({ summaries: newSummaries, scannedChats: newSummaries.length });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Scan failed" });
    }
  });

  app.post(api.whatsapp.logout.path, async (req, res) => {
    try {
      await whatsappService.disconnect();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false });
    }
  });

  // Auto-start WhatsApp connection on server start
  whatsappService.connect().catch(console.error);

  return httpServer;
}
