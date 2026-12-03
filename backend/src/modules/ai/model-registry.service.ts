import type { AIProviderName } from './ai-provider.interface';

export interface RegisteredModel {
  id: string;
  provider: AIProviderName;
  displayName: string;
  isFreeTier: boolean;
  freeTierVerified: boolean;
  contextWindow: number;
  maxOutputTokens?: number;
  description: string;
}

export const VERIFIED_STATIC_MODELS: RegisteredModel[] = [
  {
    id: 'gemini-3.8-flash',
    provider: 'gemini',
    displayName: 'Gemini 3.8 Flash',
    isFreeTier: true,
    freeTierVerified: true,
    contextWindow: 1048576,
    maxOutputTokens: 65536,
    description: 'Verified Free Tier — Fast, high-reasoning Flash model',
  },
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    displayName: 'Gemini 3.5 Flash-Lite',
    isFreeTier: true,
    freeTierVerified: true,
    contextWindow: 1048576,
    maxOutputTokens: 65536,
    description: 'Verified Free Tier — Ultra-fast lightweight Flash model',
  },
  {
    id: 'gemini-4-carbon',
    provider: 'gemini',
    displayName: 'Gemini 4 Carbon (Paid Tier)',
    isFreeTier: false,
    freeTierVerified: true,
    contextWindow: 1000000,
    maxOutputTokens: 65536,
    description: 'Paid Tier only — Frontier reasoning model',
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    provider: 'openrouter',
    displayName: 'NVIDIA Nemotron 3 Ultra 550B (Free)',
    isFreeTier: true,
    freeTierVerified: true,
    contextWindow: 128000,
    description: 'Verified Free Tier — High-capacity MoE reasoning model via OpenRouter',
  },
  {
    id: 'openrouter/free',
    provider: 'openrouter',
    displayName: 'OpenRouter Free Router',
    isFreeTier: true,
    freeTierVerified: true,
    contextWindow: 128000,
    description: 'Verified Free Tier — Official OpenRouter free models router',
  },
];

let cachedOpenRouterFree: { models: RegisteredModel[]; fetchedAt: number } | null = null;

export async function fetchOpenRouterFreeModels(): Promise<RegisteredModel[]> {
  if (cachedOpenRouterFree && Date.now() - cachedOpenRouterFree.fetchedAt < 15 * 60 * 1000) {
    return cachedOpenRouterFree.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        id: string;
        name?: string;
        context_length?: number;
        pricing?: { prompt?: string; completion?: string };
      }>;
    };

    const freeModels: RegisteredModel[] = [];
    for (const m of json.data || []) {
      const promptPrice = Number.parseFloat(m.pricing?.prompt ?? '1');
      const compPrice = Number.parseFloat(m.pricing?.completion ?? '1');
      if (m.id !== 'openrouter/free' && (m.id.endsWith(':free') || (promptPrice === 0 && compPrice === 0))) {
        freeModels.push({
          id: m.id,
          provider: 'openrouter',
          displayName: m.name || m.id,
          isFreeTier: true,
          freeTierVerified: true,
          contextWindow: m.context_length || 32768,
          description: 'OpenRouter live free-tier endpoint',
        });
      }
      if (freeModels.length >= 12) break;
    }

    cachedOpenRouterFree = { models: freeModels, fetchedAt: Date.now() };
    return freeModels;
  } catch {
    return cachedOpenRouterFree?.models || [];
  }
}

export async function getAllModels(): Promise<RegisteredModel[]> {
  const dynamicFree = await fetchOpenRouterFreeModels();
  return [...VERIFIED_STATIC_MODELS, ...dynamicFree];
}

export function isModelFreeTier(provider: AIProviderName, modelId: string): boolean {
  if (provider === 'openrouter' && (modelId === 'openrouter/free' || modelId.endsWith(':free'))) {
    return true;
  }
  const found = VERIFIED_STATIC_MODELS.find((m) => m.provider === provider && m.id === modelId);
  return Boolean(found?.isFreeTier && found?.freeTierVerified);
}
