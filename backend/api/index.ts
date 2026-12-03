import type { Request, Response } from 'express';
import { AppDataSource } from '../src/database/data-source';
import { createApp } from '../src/app';

const app = createApp();
let initPromise: Promise<void> | null = null;

async function ensureDatabase() {
  if (AppDataSource.isInitialized) return;
  if (!initPromise) {
    initPromise = AppDataSource.initialize()
      .then(() => undefined)
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  await initPromise;
}

export default async function handler(req: Request, res: Response) {
  const origin = req.headers.origin;
  if (origin && /^https:\/\/nexus-[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  try {
    await ensureDatabase();
  } catch (err) {
    res.status(503).json({
      error: 'DATABASE_UNAVAILABLE',
      message:
        'PostgreSQL is not connected yet. Connect a Postgres database (DATABASE_URL) to nexus-ai-api on Vercel.',
      detail: (err as Error)?.message,
    });
    return;
  }

  return app(req, res);
}
