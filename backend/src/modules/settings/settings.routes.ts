import { Router, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { User } from '../../entities/User';
import { UserPreference } from '../../entities/UserPreference';
import { AIProviderConfiguration } from '../../entities/AIProviderConfiguration';
import { Conversation } from '../../entities/Conversation';
import { KnowledgeNote } from '../../entities/KnowledgeNote';
import { UploadedDocument } from '../../entities/UploadedDocument';
import { encryptSecret } from '../../utils/crypto';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';

const router = Router();
router.use(requireAuth);

const updatePrefsSchema = z.object({
  displayName: z.string().min(2).max(120).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  accentColor: z.string().max(32).optional(),
  sidebarCollapsed: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  defaultProvider: z.enum(['gemini', 'openrouter']).optional(),
  defaultModel: z.string().max(128).optional(),
  autoFallback: z.boolean().optional(),
  defaultLearningMode: z.string().max(32).optional(),
  responseStyle: z.enum(['concise', 'balanced', 'detailed', 'socratic']).optional(),
  responseLength: z.enum(['short', 'medium', 'comprehensive']).optional(),
  language: z.string().max(16).optional(),
  timezone: z.string().max(64).optional(),
});

const apiKeySchema = z.object({
  provider: z.enum(['gemini', 'openrouter']),
  apiKey: z.string().min(8).max(512),
});

router.get('/preferences', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(UserPreference);
    let preferences = await repo.findOne({ where: { userId: req.userId! } });
    if (!preferences) {
      preferences = await repo.save(repo.create({ userId: req.userId! }));
    }
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
});

router.patch('/preferences', validateBody(updatePrefsSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { displayName, ...prefUpdates } = req.body as z.infer<typeof updatePrefsSchema>;
    if (displayName) {
      await AppDataSource.getRepository(User).update({ id: req.userId! }, { displayName });
    }

    const prefRepo = AppDataSource.getRepository(UserPreference);
    let preferences = await prefRepo.findOne({ where: { userId: req.userId! } });
    if (!preferences) {
      preferences = prefRepo.create({ userId: req.userId!, ...prefUpdates });
    } else {
      Object.assign(preferences, prefUpdates);
    }
    await prefRepo.save(preferences);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
});

router.post('/api-keys', validateBody(apiKeySchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { provider, apiKey } = req.body as z.infer<typeof apiKeySchema>;
    const { encrypted, iv, authTag } = encryptSecret(apiKey.trim());

    const repo = AppDataSource.getRepository(AIProviderConfiguration);
    let cfg = await repo.findOne({ where: { userId: req.userId!, provider } });
    if (cfg) {
      cfg.encryptedApiKey = encrypted;
      cfg.iv = iv;
      cfg.authTag = authTag;
      cfg.isEnabled = true;
    } else {
      cfg = repo.create({
        userId: req.userId!,
        provider,
        encryptedApiKey: encrypted,
        iv,
        authTag,
        isEnabled: true,
      });
    }
    await repo.save(cfg);

    res.json({ ok: true, provider, configured: true });
  } catch (err) {
    next(err);
  }
});

router.get('/export', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const [conversations, notes] = await Promise.all([
      AppDataSource.getRepository(Conversation).find({ where: { userId } }),
      AppDataSource.getRepository(KnowledgeNote).find({ where: { userId } }),
    ]);
    res.json({
      exportedAt: new Date().toISOString(),
      conversations,
      notes,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/documents', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await AppDataSource.getRepository(UploadedDocument).delete({ userId: req.userId! });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/conversations', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await AppDataSource.getRepository(Conversation).delete({ userId: req.userId! });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/account', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await AppDataSource.getRepository(User).delete({ id: req.userId! });
    res.clearCookie('nexus_refresh_token', { path: '/api/auth' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
