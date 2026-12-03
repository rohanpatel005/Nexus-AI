import { AppDataSource } from '../../database/data-source';
import { AIProviderConfiguration } from '../../entities/AIProviderConfiguration';
import { UserPreference } from '../../entities/UserPreference';
import { env } from '../../config/env';
import { decryptSecret } from '../../utils/crypto';
import {
  AIProviderError,
  type AIProvider,
  type AIProviderName,
  type ChatTurn,
  type StreamCallbacks,
} from './ai-provider.interface';
import { GeminiProvider } from './providers/gemini.provider';
import { OpenRouterProvider } from './providers/openrouter.provider';
import { isModelFreeTier } from './model-registry.service';

const providers: Record<AIProviderName, AIProvider> = {
  gemini: new GeminiProvider(),
  openrouter: new OpenRouterProvider(),
};

export function getProviderAdapter(name: AIProviderName): AIProvider {
  return providers[name];
}

export async function resolveProviderApiKey(
  userId: string,
  provider: AIProviderName
): Promise<{ apiKey: string | null; source: 'user' | 'env' | 'none' }> {
  const repo = AppDataSource.getRepository(AIProviderConfiguration);
  const config = await repo
    .createQueryBuilder('c')
    .addSelect(['c.encryptedApiKey', 'c.iv', 'c.authTag'])
    .where('c.userId = :userId AND c.provider = :provider', { userId, provider })
    .getOne();

  if (config && config.isEnabled && config.encryptedApiKey) {
    try {
      const key = decryptSecret(config.encryptedApiKey, config.iv, config.authTag);
      if (key) return { apiKey: key, source: 'user' };
    } catch {
      // fall through to env
    }
  }

  const envKey = provider === 'gemini' ? env.GEMINI_API_KEY : env.OPENROUTER_API_KEY;
  if (envKey) {
    return { apiKey: envKey, source: 'env' };
  }

  return { apiKey: null, source: 'none' };
}

export async function streamWithRouting(params: {
  userId: string;
  provider: AIProviderName;
  modelId: string;
  systemInstruction: string;
  messages: ChatTurn[];
  signal: AbortSignal;
  onRouteResolved: (route: {
    provider: AIProviderName;
    modelId: string;
    fallbackUsed: boolean;
  }) => void;
  callbacks: StreamCallbacks;
}): Promise<void> {
  const primaryResolved = await resolveProviderApiKey(params.userId, params.provider);
  const pref = await AppDataSource.getRepository(UserPreference).findOne({
    where: { userId: params.userId },
  });
  const autoFallback = pref?.autoFallback ?? true;

  const secondaryProvider: AIProviderName =
    params.provider === 'gemini' ? 'openrouter' : 'gemini';
  const secondaryModel =
    secondaryProvider === 'gemini' ? env.DEFAULT_GEMINI_MODEL : env.DEFAULT_OPENROUTER_MODEL;

  const tryStream = async (
    providerName: AIProviderName,
    modelId: string,
    apiKey: string,
    fallbackUsed: boolean
  ) => {
    params.onRouteResolved({ provider: providerName, modelId, fallbackUsed });
    await getProviderAdapter(providerName).streamResponse(
      {
        apiKey,
        modelId,
        systemInstruction: params.systemInstruction,
        messages: params.messages,
        signal: params.signal,
      },
      params.callbacks
    );
  };

  if (!primaryResolved.apiKey) {
    // If primary key is missing and autoFallback is on, check if secondary has a key & is free-tier
    if (autoFallback && isModelFreeTier(secondaryProvider, secondaryModel)) {
      const secKey = await resolveProviderApiKey(params.userId, secondaryProvider);
      if (secKey.apiKey) {
        await tryStream(secondaryProvider, secondaryModel, secKey.apiKey, true);
        return;
      }
    }
    throw new AIProviderError(
      params.provider,
      `No API key configured for ${params.provider.toUpperCase()}. Add one in Settings > AI Providers.`,
      { statusCode: 400, code: 'MISSING_API_KEY', retryable: false }
    );
  }

  let tokensEmitted = false;
  const wrappedCallbacks: StreamCallbacks = {
    onToken: (t) => {
      tokensEmitted = true;
      params.callbacks.onToken(t);
    },
    onDone: params.callbacks.onDone,
  };

  try {
    params.onRouteResolved({
      provider: params.provider,
      modelId: params.modelId,
      fallbackUsed: false,
    });
    await getProviderAdapter(params.provider).streamResponse(
      {
        apiKey: primaryResolved.apiKey,
        modelId: params.modelId,
        systemInstruction: params.systemInstruction,
        messages: params.messages,
        signal: params.signal,
      },
      wrappedCallbacks
    );
  } catch (err) {
    if (params.signal.aborted) return;
    const providerErr = err instanceof AIProviderError ? err : null;

    // Only fallback before tokens start streaming, and ONLY to a verified free-tier model
    if (
      !tokensEmitted &&
      autoFallback &&
      providerErr?.retryable &&
      isModelFreeTier(secondaryProvider, secondaryModel)
    ) {
      const secResolved = await resolveProviderApiKey(params.userId, secondaryProvider);
      if (secResolved.apiKey) {
        await tryStream(secondaryProvider, secondaryModel, secResolved.apiKey, true);
        return;
      }
    }
    throw err;
  }
}
