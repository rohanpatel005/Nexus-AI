import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { AppDataSource } from './database/data-source';
import { errorHandler } from './middleware/error.middleware';
import authRoutes from './modules/auth/auth.routes';
import aiRoutes from './modules/ai/ai.routes';
import conversationRoutes from './modules/conversations/conversations.routes';
import messageRoutes from './modules/messages/messages.routes';
import documentRoutes from './modules/documents/documents.routes';
import researchRoutes from './modules/research/research.routes';
import knowledgeRoutes from './modules/knowledge/knowledge.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import settingsRoutes from './modules/settings/settings.routes';

export function createApp() {
  const app = express();

  const allowedOrigins = new Set(
    env.FRONTEND_URL.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.has(origin) ||
          /^https:\/\/nexus-[a-z0-9-]+\.vercel\.app$/i.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 180,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/health', async (_req, res) => {
    const dbConnected = AppDataSource.isInitialized;
    res.json({
      status: dbConnected ? 'ok' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/research', researchRoutes);
  app.use('/api/knowledge', knowledgeRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use(errorHandler);
  return app;
}
