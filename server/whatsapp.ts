import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  jidNormalizedUser,
  isJidGroup,
  proto,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import * as QRCode from "qrcode";
import path from "path";
import fs from "fs";
import { EventEmitter } from "events";

export type WAStatus = "disconnected" | "qr_ready" | "connected" | "connecting";

export interface WAChat {
  chatId: string;
  chatName: string;
  isGroup: boolean;
  participantCount?: number;
}

interface WAClientState {
  status: WAStatus;
  qr?: string;
  qrDataUrl?: string;
  phoneNumber?: string;
  name?: string;
}

// In-memory storage for chats, contacts and messages
const chatStore = new Map<string, { name: string; isGroup: boolean; unreadCount?: number }>();
const contactStore = new Map<string, { name?: string; notify?: string }>();
const messageStore = new Map<string, Array<{ key: proto.IMessageKey; message?: proto.IMessage | null; pushName?: string | null; messageTimestamp?: number | Long | null }>>();

function formatJidAsName(jid: string): string {
  // Groups have a numeric @g.us suffix
  if (jid.endsWith("@g.us")) return jid.split("@")[0];
  // LID format (newer WhatsApp linked device IDs)
  if (jid.endsWith("@lid")) return `Contact (${jid.split("@")[0].slice(-6)})`;
  // Standard phone number JID
  const phone = jid.split("@")[0].replace(/\D/g, "");
  if (phone.length >= 7) return `+${phone}`;
  return jid;
}

function resolveChatName(chatId: string): string {
  const contact = contactStore.get(chatId);
  if (contact?.name) return contact.name;
  if (contact?.notify) return contact.notify;
  const chat = chatStore.get(chatId);
  if (chat?.name && chat.name !== chatId) return chat.name;
  return formatJidAsName(chatId);
}

class WhatsAppService extends EventEmitter {
  private sock: ReturnType<typeof makeWASocket> | null = null;
  private state: WAClientState = { status: "disconnected" };
  private authDir = path.join(process.cwd(), "whatsapp_auth");
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

  getStatus(): WAClientState {
    return this.state;
  }

  private setStatus(update: Partial<WAClientState>) {
    this.state = { ...this.state, ...update };
    this.emit("status", this.state);
  }

  async connect() {
    if (this.state.status === "connected" || this.state.status === "connecting") {
      return;
    }
    this.setStatus({ status: "connecting" });

    if (!fs.existsSync(this.authDir)) {
      fs.mkdirSync(this.authDir, { recursive: true });
    }

    const { state: authState, saveCreds } = await useMultiFileAuthState(this.authDir);
    const { version } = await fetchLatestBaileysVersion();

    const silentLogger = {
      level: "silent",
      trace: (_msg: any) => {},
      debug: (_msg: any) => {},
      info: (_msg: any) => {},
      warn: (_msg: any) => {},
      error: (_msg: any) => {},
      fatal: (_msg: any) => {},
      child: () => silentLogger,
    };

    this.sock = makeWASocket({
      version,
      auth: authState,
      printQRInTerminal: false,
      logger: silentLogger as any,
      browser: ["WhatsApp Agent", "Chrome", "1.0.0"],
      syncFullHistory: false,
      markOnlineOnConnect: false,
      generateHighQualityLinkPreview: false,
      shouldIgnoreJid: (jid) => {
        // Skip broadcast, newsletter, status
        return jid.endsWith("@broadcast") || jid.includes("newsletter") || jid === "status@broadcast";
      },
    });

    // Track contacts for real names
    this.sock.ev.on("contacts.set", ({ contacts }) => {
      for (const c of contacts) {
        contactStore.set(c.id, { name: (c as any).name, notify: (c as any).notify });
      }
    });
    this.sock.ev.on("contacts.upsert", (contacts) => {
      for (const c of contacts) {
        const existing = contactStore.get(c.id) || {};
        contactStore.set(c.id, { ...existing, name: (c as any).name || existing.name, notify: (c as any).notify || existing.notify });
      }
    });
    this.sock.ev.on("contacts.update", (updates) => {
      for (const c of updates) {
        const existing = contactStore.get(c.id as string) || {};
        contactStore.set(c.id as string, { ...existing, name: (c as any).name || existing.name, notify: (c as any).notify || existing.notify });
      }
    });

    // Track chats
    this.sock.ev.on("chats.set", ({ chats }) => {
      for (const chat of chats) {
        const name = (chat as any).name || (chat as any).subject || "";
        chatStore.set(chat.id, {
          name,
          isGroup: isJidGroup(chat.id),
        });
      }
    });

    this.sock.ev.on("chats.update", (updates) => {
      for (const update of updates) {
        const existing = chatStore.get(update.id);
        const name = (update as any).name || (update as any).subject || existing?.name || "";
        chatStore.set(update.id, { ...existing, name, isGroup: isJidGroup(update.id) });
      }
    });

    this.sock.ev.on("chats.upsert", (chats) => {
      for (const chat of chats) {
        const name = (chat as any).name || (chat as any).subject || "";
        chatStore.set(chat.id, {
          name,
          isGroup: isJidGroup(chat.id),
        });
      }
    });

    // Track messages
    this.sock.ev.on("messages.set", ({ messages: msgs }) => {
      for (const msg of msgs) {
        const chatId = msg.key.remoteJid!;
        if (!messageStore.has(chatId)) messageStore.set(chatId, []);
        messageStore.get(chatId)!.push(msg as any);
      }
    });

    this.sock.ev.on("messages.upsert", ({ messages: msgs }) => {
      for (const msg of msgs) {
        const chatId = msg.key.remoteJid!;
        if (!messageStore.has(chatId)) messageStore.set(chatId, []);
        messageStore.get(chatId)!.push(msg as any);

        // Track pushName as contact notify name (sender's display name)
        const pushName = (msg as any).pushName;
        if (pushName) {
          const senderId = msg.key.participant || (isJidGroup(chatId) ? null : chatId);
          if (senderId && senderId !== chatId) {
            const existing = contactStore.get(senderId) || {};
            if (!existing.notify) contactStore.set(senderId, { ...existing, notify: pushName });
          }
        }

        // Also upsert the chat if not known
        if (!chatStore.has(chatId)) {
          chatStore.set(chatId, { name: "", isGroup: isJidGroup(chatId) });
        }
        
        // Limit stored messages per chat to 500 to avoid memory bloat
        const stored = messageStore.get(chatId)!;
        if (stored.length > 500) {
          messageStore.set(chatId, stored.slice(-500));
        }
      }
    });

    this.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          const qrDataUrl = await QRCode.toDataURL(qr, {
            width: 300,
            margin: 2,
            color: { dark: "#000000", light: "#ffffff" },
          });
          this.setStatus({ status: "qr_ready", qr, qrDataUrl });
        } catch (_) {
          this.setStatus({ status: "qr_ready", qr });
        }
      }

      if (connection === "open") {
        const user = this.sock?.user;
        this.setStatus({
          status: "connected",
          qr: undefined,
          qrDataUrl: undefined,
          phoneNumber: user?.id ? jidNormalizedUser(user.id) : undefined,
          name: user?.name || undefined,
        });
      }

      if (connection === "close") {
        const code = (lastDisconnect?.error as Boom)?.output?.statusCode;
        const shouldReconnect = code !== DisconnectReason.loggedOut;
        this.setStatus({ status: "disconnected", qr: undefined, qrDataUrl: undefined });

        if (shouldReconnect) {
          if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
          this.reconnectTimeout = setTimeout(() => this.connect(), 5000);
        } else {
          fs.rmSync(this.authDir, { recursive: true, force: true });
          chatStore.clear();
          messageStore.clear();
        }
      }
    });

    this.sock.ev.on("creds.update", saveCreds);
  }

  async disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    try { await this.sock?.logout(); } catch (_) {}
    try { fs.rmSync(this.authDir, { recursive: true, force: true }); } catch (_) {}
    this.sock = null;
    chatStore.clear();
    contactStore.clear();
    messageStore.clear();
    this.setStatus({ status: "disconnected", qr: undefined, qrDataUrl: undefined, phoneNumber: undefined, name: undefined });
  }

  async getChats(): Promise<WAChat[]> {
    if (this.state.status !== "connected" || !this.sock) {
      throw new Error("WhatsApp not connected");
    }

    const results: WAChat[] = [];

    for (const [chatId, info] of chatStore.entries()) {
      if (!chatId || chatId === "status@broadcast") continue;

      let participantCount: number | undefined;
      let groupName = "";
      if (info.isGroup && this.sock) {
        try {
          const meta = await this.sock.groupMetadata(chatId).catch(() => null);
          if (meta) {
            groupName = meta.subject || "";
            participantCount = meta.participants?.length;
          }
        } catch (_) {}
      }

      const resolvedName = groupName || resolveChatName(chatId);

      results.push({
        chatId,
        chatName: resolvedName,
        isGroup: info.isGroup,
        participantCount,
      });
    }

    return results.sort((a, b) => {
      if (a.isGroup && !b.isGroup) return -1;
      if (!a.isGroup && b.isGroup) return 1;
      return a.chatName.localeCompare(b.chatName);
    });
  }

  async getMessagesFromChat(chatId: string, hoursBack = 24): Promise<Array<{ from: string; body: string; timestamp: Date }>> {
    const since = Date.now() - hoursBack * 60 * 60 * 1000;
    const sinceUnix = Math.floor(since / 1000);
    const storedMsgs = messageStore.get(chatId) || [];
    const results: Array<{ from: string; body: string; timestamp: Date }> = [];

    for (const msg of storedMsgs) {
      if (!msg.message) continue;
      const ts = typeof msg.messageTimestamp === "number"
        ? msg.messageTimestamp
        : (msg.messageTimestamp as any)?.low || 0;
      if (ts < sinceUnix) continue;

      const body =
        (msg.message as any)?.conversation ||
        (msg.message as any)?.extendedTextMessage?.text ||
        (msg.message as any)?.imageMessage?.caption ||
        (msg.message as any)?.videoMessage?.caption ||
        "";

      if (!body.trim()) continue;

      const from = (msg as any).pushName || (msg.key.participant ? msg.key.participant.split("@")[0] : null) || "Unknown";

      results.push({ from, body, timestamp: new Date(ts * 1000) });
    }

    return results.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }
}

export const whatsappService = new WhatsAppService();
