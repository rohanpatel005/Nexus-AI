import {
  AIProviderError,
  type AIProvider,
  type GenerateOptions,
  type StreamCallbacks,
  type TokenUsage,
} from '../ai-provider.interface';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export class OpenRouterProvider implements AIProvider {
  readonly name = 'openrouter' as const;

  private buildMessages(options: GenerateOptions) {
    return [
      { role: 'system', content: options.systemInstruction },
      ...options.messages.map((m) => ({ role: m.role, content: m.content })),
    ];
  }

  async generateResponse(options: GenerateOptions): Promise<{ text: string; usage?: TokenUsage }> {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexus-ai.local',
        'X-Title': 'NEXUS AI',
      },
      body: JSON.stringify({
        model: options.modelId,
        messages: this.buildMessages(options),
        temperature: options.temperature ?? 0.6,
        max_tokens: options.maxOutputTokens ?? 4096,
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new AIProviderError('openrouter', text || `OpenRouter HTTP ${res.status}`, {
        statusCode: res.status,
        code: res.status === 429 ? 'RATE_LIMIT' : res.status === 401 ? 'INVALID_API_KEY' : 'OPENROUTER_ERROR',
        retryable: res.status === 429 || res.status >= 500,
      });
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    return {
      text: data.choices?.[0]?.message?.content || '',
      usage: data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined,
    };
  }

  async streamResponse(options: GenerateOptions, callbacks: StreamCallbacks): Promise<void> {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexus-ai.local',
        'X-Title': 'NEXUS AI',
      },
      body: JSON.stringify({
        model: options.modelId,
        messages: this.buildMessages(options),
        stream: true,
        temperature: options.temperature ?? 0.6,
        max_tokens: options.maxOutputTokens ?? 4096,
      }),
      signal: options.signal,
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => '');
      throw new AIProviderError('openrouter', errText || `OpenRouter HTTP ${res.status}`, {
        statusCode: res.status,
        code: res.status === 429 ? 'RATE_LIMIT' : res.status === 401 ? 'INVALID_API_KEY' : 'OPENROUTER_ERROR',
        retryable: res.status === 429 || res.status >= 500,
      });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let usage: TokenUsage | undefined;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (options.signal?.aborted) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            callbacks.onDone(usage);
            return;
          }
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
              usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) callbacks.onToken(delta);
            if (parsed.usage) {
              usage = {
                promptTokens: parsed.usage.prompt_tokens,
                completionTokens: parsed.usage.completion_tokens,
                totalTokens: parsed.usage.total_tokens,
              };
            }
          } catch {
            // ignore non-JSON keepalive comments
          }
        }
      }
      callbacks.onDone(usage);
    } finally {
      reader.releaseLock();
    }
  }

  async checkHealth(apiKey: string): Promise<{ ok: boolean; message: string }> {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/auth/key', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) {
        return { ok: false, message: `OpenRouter auth check failed (${res.status})` };
      }
      return { ok: true, message: 'OpenRouter API connected successfully.' };
    } catch (err) {
      return { ok: false, message: (err as Error).message };
    }
  }
}
