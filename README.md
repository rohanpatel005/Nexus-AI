# NEXUS AI — Personal AI Learning & Intelligence Workspace

NEXUS AI is a full-stack personal AI learning and intelligence platform combining streaming AI conversations, specialized technical learning modes (GATE CS, AI & LLM Research, FDE Mentor, Software Development, System Design), document-grounded Q&A, live research discovery, a Knowledge Library, and real learning analytics.

## Architecture

- **Frontend (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Zustand, TanStack Query, React Markdown + KaTeX + Shiki, Recharts.
- **Backend (`backend/`)**: Node.js, Express, TypeScript, TypeORM, PostgreSQL 16, JWT + Refresh Token Rotation, AES-256-GCM encrypted API key storage, Multer + `pdf-parse` + `mammoth`.
- **AI Providers**:
  - **Primary**: Google Gemini API (`@google/genai`) — verified free-tier models `gemini-3.8-flash`, `gemini-3.5-flash-lite`.
  - **Secondary / Fallback**: OpenRouter API — `openrouter/free` and live `:free` endpoints.

## Local Setup

1. **Copy environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in `GEMINI_API_KEY` and/or `OPENROUTER_API_KEY` (or configure them per-user in **Settings → AI Providers**).

2. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

3. **Install dependencies**:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

4. **Run development servers**:
   ```bash
   # Terminal 1 (Backend on :4000)
   npm run dev:backend

   # Terminal 2 (Frontend on :5173)
   npm run dev:frontend
   ```

## Testing & Production Builds

```bash
npm run test:backend
npm run test:frontend
npm run build
```

## Production Deployment

- **Database**: Provision Managed PostgreSQL (Neon, Supabase, RDS, or Render Postgres) and set `DATABASE_URL`.
- **Backend (Render / Railway / Fly.io)**:
  - Root directory: `backend`
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Set `NODE_ENV=production`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY` (64-char hex), `FRONTEND_URL`, and optional `GEMINI_API_KEY` / `OPENROUTER_API_KEY`.
- **Frontend (Vercel)**:
  - Root directory: `frontend`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Set `VITE_API_URL=https://<your-backend-domain>/api`.
