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
  await ensureDatabase();
  return app(req, res);
}
