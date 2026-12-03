import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from '../config/env';
import { User } from '../entities/User';
import { RefreshToken } from '../entities/RefreshToken';
import { UserPreference } from '../entities/UserPreference';
import { AIProviderConfiguration } from '../entities/AIProviderConfiguration';
import { ModelConfiguration } from '../entities/ModelConfiguration';
import { Conversation } from '../entities/Conversation';
import { Message } from '../entities/Message';
import { MessageFeedback } from '../entities/MessageFeedback';
import { UploadedDocument } from '../entities/UploadedDocument';
import { DocumentChunk } from '../entities/DocumentChunk';
import { Collection } from '../entities/Collection';
import { KnowledgeNote } from '../entities/KnowledgeNote';
import { ResearchArticle } from '../entities/ResearchArticle';
import { LearningActivity } from '../entities/LearningActivity';
import { LearningProgress } from '../entities/LearningProgress';

const useSsl =
  env.DATABASE_URL.includes('sslmode=require') ||
  env.DATABASE_URL.includes('neon.tech') ||
  env.DATABASE_URL.includes('prisma.io') ||
  Boolean(process.env.VERCEL);

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  synchronize: env.NODE_ENV !== 'test',
  logging: false,
  entities: [
    User,
    RefreshToken,
    UserPreference,
    AIProviderConfiguration,
    ModelConfiguration,
    Conversation,
    Message,
    MessageFeedback,
    UploadedDocument,
    DocumentChunk,
    Collection,
    KnowledgeNote,
    ResearchArticle,
    LearningActivity,
    LearningProgress,
  ],
  migrations: ['src/database/migrations/*.ts'],
});
