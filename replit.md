# WhatsAgent - WhatsApp AI Summarizer

## Overview

WhatsAgent is a full-stack web application that connects to WhatsApp via the Baileys library, scans selected chats, and uses OpenAI to generate AI-powered summaries of messages. Users can connect their WhatsApp account by scanning a QR code, mark specific chats for monitoring, trigger message scans, and view AI-generated daily briefings on a dashboard.

**Core features:**
- WhatsApp connection via QR code (using `@whiskeysockets/baileys`)
- Chat discovery and selective monitoring (mark/unmark chats)
- AI-powered message summarization via OpenAI (gpt-5.1)
- Dashboard displaying summaries per chat with expand/collapse
- PostgreSQL persistence for messages, summaries, and marked chats

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Monorepo Structure
The project uses a single repo with three main zones:
- `client/` — React frontend (Vite)
- `server/` — Express backend (Node.js/TypeScript)
- `shared/` — Shared types, schema, and route definitions used by both sides

This avoids duplication of types and keeps API contracts consistent between client and server.

### Frontend Architecture
- **Framework:** React 18 with TypeScript, bundled by Vite
- **Routing:** `wouter` (lightweight client-side router)
- **State/Data fetching:** TanStack React Query v5 with a shared `queryClient`
- **UI components:** shadcn/ui (Radix UI primitives + Tailwind CSS)
- **Animations:** Framer Motion for page and list animations
- **Styling:** Tailwind CSS with CSS variables for theming (emerald + slate palette, DM Sans / Outfit fonts)
- **Forms:** react-hook-form + zod resolvers

**Pages:**
- `/` — Dashboard (summaries list)
- `/chats` — Chat management (mark/unmark chats for scanning)
- `/connect` — WhatsApp QR code connection page

**Hooks pattern:** All API calls are encapsulated in custom hooks under `client/src/hooks/` (e.g., `use-whatsapp.ts`, `use-summaries.ts`, `use-chats.ts`). These use React Query mutations and queries, providing caching and refetch logic.

### Backend Architecture
- **Framework:** Express.js on Node.js with TypeScript (run via `tsx`)
- **Entry point:** `server/index.ts` creates an HTTP server and registers all routes
- **Route registration:** `server/routes.ts` defines all REST endpoints using a shared `api` definition from `shared/routes.ts`
- **WhatsApp service:** `server/whatsapp.ts` — singleton `WhatsAppService` class extending `EventEmitter`, manages Baileys socket lifecycle, QR generation, chat/message store in memory, reconnect logic, and auth state persisted to `whatsapp_auth/` directory on disk
- **Storage layer:** `server/storage.ts` — `DatabaseStorage` class implementing `IStorage` interface, wraps all Drizzle ORM queries

**Key API endpoints:**
- `GET /api/whatsapp/status` — connection status + QR data URL
- `POST /api/whatsapp/connect` — initiate WhatsApp connection
- `POST /api/whatsapp/logout` — disconnect
- `POST /api/whatsapp/refresh-chats` — pull live chats from WhatsApp into DB
- `GET /api/whatsapp/chats` — list marked chats from DB
- `PATCH /api/whatsapp/chats/:chatId/mark` — toggle monitoring for a chat
- `POST /api/whatsapp/scan` — scan marked chats, store messages, generate summaries via OpenAI
- `GET /api/messages` — list all stored messages
- `GET /api/summaries` — list all summaries
- `POST /api/summaries/generate` — generate summary for unprocessed messages

### Data Storage
- **Database:** PostgreSQL via `pg` pool, accessed through Drizzle ORM
- **Schema** (`shared/schema.ts`):
  - `messages` — incoming WhatsApp messages (phoneNumber, content, processed flag, timestamp)
  - `summaries` — AI-generated summaries (date, content, optional chatId/chatName, createdAt)
  - `markedChats` — chats selected for monitoring (chatId, chatName, isGroup, isMarked, lastScanned, participantCount)
- **Migrations:** Drizzle Kit with `db:push` script; config in `drizzle.config.ts`
- **WhatsApp auth state:** Multi-file auth persisted to `whatsapp_auth/` directory (Baileys requirement)

### Shared API Contract
`shared/routes.ts` defines the full API surface with Zod schemas for request/response shapes. Both server route handlers and client hooks reference this file, keeping types in sync without code generation.

### Build System
- **Dev:** `tsx server/index.ts` runs backend; Vite dev server proxies or serves frontend via `server/vite.ts` middleware integration
- **Production build:** `script/build.ts` runs Vite build for client, then esbuild bundles server to `dist/index.cjs` with a curated allowlist of dependencies to inline (reduces cold start syscalls)
- **Static serving:** In production, `server/static.ts` serves `dist/public/` with SPA fallback

### Replit Integration Utilities
The project includes pre-built integration modules under `server/replit_integrations/` and `client/replit_integrations/`:
- **chat/** — OpenAI conversational chat routes and storage
- **audio/** — Voice recording, PCM16 playback, speech-to-text/TTS streaming
- **image/** — Image generation via gpt-image-1
- **batch/** — Rate-limited batch processing with retries (p-limit + p-retry)

These are utilities available for use but not all actively wired into the main app routes.

## External Dependencies

### Required Services
| Service | Purpose | Config |
|---|---|---|
| PostgreSQL | Primary database | `DATABASE_URL` env var |
| OpenAI API | Message summarization (gpt-5.1), optionally image/audio | `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL` |

### Key NPM Dependencies
| Package | Role |
|---|---|
| `@whiskeysockets/baileys` | WhatsApp Web protocol client (QR auth, messages, chats) |
| `drizzle-orm` + `pg` | PostgreSQL ORM and driver |
| `drizzle-zod` | Auto-generates Zod schemas from Drizzle table definitions |
| `openai` | OpenAI SDK for chat completions |
| `@tanstack/react-query` | Client-side data fetching, caching, mutations |
| `wouter` | Lightweight React router |
| `framer-motion` | UI animations |
| `@radix-ui/*` | Headless UI primitives (used by shadcn/ui) |
| `qrcode` | QR code generation for WhatsApp pairing |
| `date-fns` | Date formatting throughout UI |
| `zod` | Runtime validation for API schemas |
| `nanoid` | Unique ID generation |

### Environment Variables Required
```
DATABASE_URL=          # PostgreSQL connection string
AI_INTEGRATIONS_OPENAI_API_KEY=   # OpenAI API key
AI_INTEGRATIONS_OPENAI_BASE_URL=  # OpenAI base URL (Replit AI proxy or direct)
```