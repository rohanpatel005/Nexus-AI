import { GoogleGenAI } from '@google/genai';
import {
  AIProviderError,
  type AIProvider,
  type ChatTurn,
  type GenerateOptions,
  type StreamCallbacks,
  type TokenUsage,
} from '../ai-provider.interface';

function toGeminiContents(messages: ChatTurn[]) {
  return messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
}

function normalizeGeminiError(err: unknown): AIProviderError {
  const e = err as { status?: number; message?: string; code?: string };
  const msg = e?.message || 'Gemini API error';
  const status = e?.status || (msg.includes('429') ? 429 : msg.includes('401') || msg.includes('API_KEY') ? 401 : 502);
  const retryable = status === 429 || status >= 500 || msg.toLowerCase().includes('timeout');
  return new AIProviderError('gemini', msg, {
    statusCode: status,
    code: status === 429 ? 'RATE_LIMIT' : status === 401 ? 'INVALID_API_KEY' : 'GEMINI_ERROR',
    retryable,
  });
}

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini' as const;

  async generateResponse(options: GenerateOptions): Promise<{ text: string; usage?: TokenUsage }> {
    try {
      const ai = new GoogleGenAI({ apiKey: options.apiKey });
      const response = await ai.models.generateContent({
        model: options.modelId,
        contents: toGeminiContents(options.messages),
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature ?? 0.6,
          maxOutputTokens: options.maxOutputTokens ?? 4096,
          abortSignal: options.signal,
        },
      });
      const usageMeta = response.usageMetadata;
      return {
        text: response.text || '',
        usage: usageMeta
          ? {
              promptTokens: usageMeta.promptTokenCount,
              completionTokens: usageMeta.candidatesTokenCount,
              totalTokens: usageMeta.totalTokenCount,
            }
          : undefined,
      };
    } catch (err) {
      throw normalizeGeminiError(err);
    }
  }

  async streamResponse(options: GenerateOptions, callbacks: StreamCallbacks): Promise<void> {
    try {
      const ai = new GoogleGenAI({ apiKey: options.apiKey });
      const stream = await ai.models.generateContentStream({
        model: options.modelId,
        contents: toGeminiContents(options.messages),
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature ?? 0.6,
          maxOutputTokens: options.maxOutputTokens ?? 4096,
          abortSignal: options.signal,
        },
      });

      let lastUsage: TokenUsage | undefined;
      for await (const chunk of stream) {
        if (options.signal?.aborted) break;
        const text = chunk.text;
        if (text) {
          callbacks.onToken(text);
        }
        if (chunk.usageMetadata) {
          lastUsage = {
            promptTokens: chunk.usageMetadata.promptTokenCount,
            completionTokens: chunk.usageMetadata.candidatesTokenCount,
            totalTokens: chunk.usageMetadata.totalTokenCount,
          };
        }
      }
      callbacks.onDone(lastUsage);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || options.signal?.aborted) {
        return;
      }
      throw normalizeGeminiError(err);
    }
  }

  async checkHealth(apiKey: string, modelId = 'gemini-3.5-flash-lite'): Promise<{ ok: boolean; message: string }> {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const resp = await ai.models.generateContent({
        model: modelId,
        contents: 'Reply with OK',
        config: { maxOutputTokens: 10 },
      });
      return {
        ok: Boolean(resp.text !== undefined),
        message: 'Gemini API connected successfully.',
      };
    } catch (err) {
      const norm = normalizeGeminiError(err);
      return { ok: false, message: norm.message };
    }
  }
}
