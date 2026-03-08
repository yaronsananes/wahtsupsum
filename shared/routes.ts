import { z } from 'zod';
import { messages, summaries, markedChats } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

const chatSchema = z.object({
  id: z.number(),
  chatId: z.string(),
  chatName: z.string(),
  isGroup: z.boolean().nullable(),
  isMarked: z.boolean().nullable(),
  lastScanned: z.string().nullable(),
  participantCount: z.string().nullable(),
});

export const api = {
  messages: {
    list: {
      method: 'GET' as const,
      path: '/api/messages' as const,
      responses: { 200: z.array(z.custom<typeof messages.$inferSelect>()) },
    },
  },
  summaries: {
    list: {
      method: 'GET' as const,
      path: '/api/summaries' as const,
      responses: { 200: z.array(z.custom<typeof summaries.$inferSelect>()) },
    },
    generate: {
      method: 'POST' as const,
      path: '/api/summaries/generate' as const,
      responses: { 200: z.custom<typeof summaries.$inferSelect>(), 400: errorSchemas.validation },
    },
  },
  whatsapp: {
    status: {
      method: 'GET' as const,
      path: '/api/whatsapp/status' as const,
      responses: {
        200: z.object({
          status: z.enum(['disconnected', 'qr_ready', 'connected']),
          qr: z.string().optional(),
          phoneNumber: z.string().optional(),
          name: z.string().optional(),
        }),
      },
    },
    chats: {
      method: 'GET' as const,
      path: '/api/whatsapp/chats' as const,
      responses: { 200: z.array(chatSchema) },
    },
    refreshChats: {
      method: 'POST' as const,
      path: '/api/whatsapp/refresh-chats' as const,
      responses: { 200: z.object({ count: z.number() }), 400: errorSchemas.validation },
    },
    markChat: {
      method: 'PATCH' as const,
      path: '/api/whatsapp/chats/:chatId/mark' as const,
      input: z.object({ isMarked: z.boolean() }),
      responses: { 200: chatSchema },
    },
    scan: {
      method: 'POST' as const,
      path: '/api/whatsapp/scan' as const,
      responses: {
        200: z.object({ summaries: z.array(z.custom<typeof summaries.$inferSelect>()), scannedChats: z.number() }),
        400: errorSchemas.validation,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/whatsapp/logout' as const,
      responses: { 200: z.object({ success: z.boolean() }) },
    },
  },
  webhook: {
    whatsapp: {
      method: 'POST' as const,
      path: '/api/webhook/whatsapp' as const,
      input: z.any(),
      responses: { 200: z.object({ success: z.boolean() }) },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
