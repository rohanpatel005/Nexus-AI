# NEXUS AI — Architecture Assessment & Implementation Plan

## 1. Repository Assessment
- **Initial State**: Empty greenfield workspace (`c:\Users\ronny\Desktop\Nexus AI`).
- **Runtime Environment**: Node.js `v24.14.1`, npm `11.11.0`, Docker `29.9.3`.
- **Architecture Decision**: Clean monorepo with two independent TypeScript applications (`frontend/` and `backend/`), orchestrated locally via `docker-compose.yml` (PostgreSQL 16) and root-level npm scripts.

## 2. External Dependencies & Credentials
| Dependency | Purpose | Required? | Env Var |
|---|---|---|---|
| PostgreSQL 16 | Primary relational persistence | Yes | `DATABASE_URL` |
| Google Gemini API | Primary AI provider (`@google/genai`) | For AI chat (or user-provided in Settings) | `GEMINI_API_KEY` |
| OpenRouter API | Secondary/fallback AI provider | Optional (or user-provided in Settings) | `OPENROUTER_API_KEY` |
| JWT Secrets | Access & refresh token signing | Yes (dev defaults in `.env.example`) | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` |
| Encryption Key | AES-256-GCM encryption for user-stored API keys | Yes | `ENCRYPTION_KEY` |

### Verified Free-Tier Model Registry
- **Gemini (`@google/genai`)**:
  - `gemini-3.8-flash` — Verified Free Tier (Input/Output/Caching free of charge on Standard tier; 1,048,576 input / 65,536 output tokens).
  - `gemini-3.5-flash-lite` — Verified Free Tier (Input/Output free of charge on Standard tier; 1,048,576 input / 65,536 output tokens).
- **OpenRouter**:
  - `openrouter/free` — Official OpenRouter Free Models Router (zero-cost).
  - Dynamic discovery via `GET https://openrouter.ai/api/v1/models` filtering `:free` / zero prompt & completion pricing.

## 3. Database Schema (15 TypeORM Entities)
1. `User` — id (UUID), email, passwordHash (Argon2/bcrypt), displayName, avatarUrl, role, timestamps, softDelete.
2. `RefreshToken` — id, userId, tokenHash, expiresAt, revokedAt, userAgent, ipAddress.
3. `UserPreference` — id, userId, theme, accentColor, sidebarCollapsed, reducedMotion, defaultProvider, defaultModel, autoFallback, defaultLearningMode, responseStyle, responseLength, language, timezone.
4. `AIProviderConfiguration` — id, userId, provider (`gemini` | `openrouter`), encryptedApiKey, iv, authTag, isEnabled, lastTestedAt, lastStatus.
5. `ModelConfiguration` — id, provider, modelId, displayName, isFreeTier, contextWindow, maxOutputTokens, capabilities (jsonb), isActive.
6. `Conversation` — id, userId, title, learningMode, modelId, provider, isPinned, isArchived, lastMessageAt, timestamps, softDelete.
7. `Message` — id, conversationId, role (`user` | `assistant` | `system`), content, modelId, provider, tokenUsage (jsonb), citations (jsonb), status (`completed` | `streaming` | `aborted` | `failed`), errorMessage, parentMessageId, timestamps.
8. `MessageFeedback` — id, messageId, userId, rating (`up` | `down`), comment.
9. `UploadedDocument` — id, userId, conversationId (nullable), filename, originalName, mimeType, sizeBytes, pageCount, extractedText, status.
10. `DocumentChunk` — id, documentId, chunkIndex, pageNumber, sectionTitle, content, tokenCount.
11. `Collection` — id, userId, name, description, icon, color.
12. `KnowledgeNote` — id, userId, collectionId (nullable), title, content, tags (text[]), sourceType, sourceUrl, isPinned, timestamps.
13. `ResearchArticle` — id, userId, title, source, url, publishedAt, summary, technicalSignificance, potentialApplications, query, isSaved.
14. `LearningActivity` — id, userId, eventType, learningMode, subject, durationSeconds, metadata (jsonb), createdAt.
15. `LearningProgress` — id, userId, subject, topic, masteryLevel, questionsSolved, lastStudiedAt.

## 4. API Contracts
- `/api/health` — DB & service health check
- `/api/auth/*` — `signup`, `login`, `logout`, `refresh`, `me`, `forgot-password`
- `/api/conversations/*` — CRUD, pin, archive, search
- `/api/messages/*` — `POST /`, `POST /stream` (SSE + AbortController), `POST /:id/regenerate`, `PATCH /:id`, `DELETE /:id`, `POST /:id/feedback`
- `/api/ai/*` — `providers`, `models`, `test-provider`, `select-model`, `config`
- `/api/documents/*` — `upload` (multer + pdf-parse/mammoth), `GET /`, `GET /:id`, `DELETE /:id`, `POST /:id/ask` (chunk retrieval + grounded streaming)
- `/api/research/*` — `search` (real web/arXiv/GitHub/HN/OpenRouter/AI news search), `save`, `saved`
- `/api/knowledge/*` — CRUD notes & collections
- `/api/analytics/*` — `overview`, `activity`, `progress` (computed from persisted `LearningActivity` & `LearningProgress` rows)
- `/api/settings/*` — preferences, API keys (encrypted), export data, clear documents, delete account

## 5. Frontend Routes
- `/login`, `/signup`
- `/app` (Personalized Dashboard)
- `/app/chat/:conversationId` (Streaming Chat Workspace)
- `/app/gate`, `/app/ai-research`, `/app/fde-mentor`, `/app/software-development`, `/app/system-design`
- `/app/library`, `/app/analytics`, `/app/settings`, `/app/settings/ai-providers`
