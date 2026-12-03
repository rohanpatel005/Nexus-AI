import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { AIProviderConfiguration } from '../../entities/AIProviderConfiguration';
import { UserPreference } from '../../entities/UserPreference';
import type { AuthenticatedRequest } from '../../middleware/auth.middleware';
import type { AIProviderName } from './ai-provider.interface';
import { getAllModels } from './model-registry.service';
import { getProviderAdapter, resolveProviderApiKey } from './model-routing.service';

export const testProviderSchema = z.object({
  provider: z.enum(['gemini', 'openrouter']),
});

export const selectModelSchema = z.object({
  provider: z.enum(['gemini', 'openrouter']),
  modelId: z.string().min(1).max(160),
});

export async function listProvidersHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.userId!;
    const configs = await AppDataSource.getRepository(AIProviderConfiguration).find({
      where: { userId },
    });

    const results = await Promise.all(
      (['gemini', 'openrouter'] as AIProviderName[]).map(async (provider) => {
        const resolved = await resolveProviderApiKey(userId, provider);
        const cfg = configs.find((c) => c.provider === provider);
        return {
          provider,
          configured: Boolean(resolved.apiKey),
          source: resolved.source,
          lastTestedAt: cfg?.lastTestedAt || null,
          lastStatus: cfg?.lastStatus || null,
        };
      })
    );

    res.json({ providers: results });
  } catch (err) {
    next(err);
  }
}

export async function listModelsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.userId!;
    const [geminiKey, openrouterKey, models] = await Promise.all([
      resolveProviderApiKey(userId, 'gemini'),
      resolveProviderApiKey(userId, 'openrouter'),
      getAllModels(),
    ]);

    const availability: Record<AIProviderName, boolean> = {
      gemini: Boolean(geminiKey.apiKey),
      openrouter: Boolean(openrouterKey.apiKey),
    };

    res.json({
      models: models.map((m) => ({
        ...m,
        isAvailable: availability[m.provider],
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function testProviderHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { provider } = req.body as z.infer<typeof testProviderSchema>;
    const resolved = await resolveProviderApiKey(req.userId!, provider);

    if (!resolved.apiKey) {
      res.status(400).json({
        ok: false,
        message: `No API key configured for ${provider.toUpperCase()}.`,
      });
      return;
    }

    const result = await getProviderAdapter(provider).checkHealth(resolved.apiKey);

    await AppDataSource.getRepository(AIProviderConfiguration).update(
      { userId: req.userId!, provider },
      { lastTestedAt: new Date(), lastStatus: result.ok ? 'ok' : 'error' }
    );

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function selectModelHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { provider, modelId } = req.body as z.infer<typeof selectModelSchema>;
    await AppDataSource.getRepository(UserPreference).update(
      { userId: req.userId! },
      { defaultProvider: provider, defaultModel: modelId }
    );
    res.json({ ok: true, provider, modelId });
  } catch (err) {
    next(err);
  }
}
