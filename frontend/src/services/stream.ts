import { useAuthStore } from '@/stores/useAuthStore';
import type { AIProviderName, Citation, LearningMode, TokenUsage } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface StreamEventHandlers {
  onMeta?: (data: {
    conversationId: string;
    userMessageId: string;
    assistantMessageId: string;
    provider: AIProviderName;
    modelId: string;
    fallbackUsed?: boolean;
  }) => void;
  onToken?: (token: string) => void;
  onCitations?: (citations: Citation[]) => void;
  onDone?: (data: {
    messageId: string;
    tokenUsage?: TokenUsage;
    provider: AIProviderName;
    modelId: string;
  }) => void;
  onError?: (error: { message: string; code?: string; retryable?: boolean }) => void;
}

export async function streamChatMessage(
  payload: {
    conversationId?: string;
    content: string;
    learningMode: LearningMode;
    provider: AIProviderName;
    modelId: string;
    documentIds?: string[];
    parentMessageId?: string;
  },
  handlers: StreamEventHandlers,
  signal: AbortSignal
): Promise<void> {
  const token = useAuthStore.getState().accessToken;
  const response = await fetch(`${API_BASE_URL}/messages/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    let errMsg = `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const errJson = await response.json();
      errMsg = errJson.message || errJson.error || errMsg;
      code = errJson.code;
    } catch {
      // ignore parse failure
    }
    handlers.onError?.({ message: errMsg, code, retryable: response.status >= 500 || response.status === 429 });
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    handlers.onError?.({ message: 'Streaming body unavailable', retryable: true });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';

      for (const part of parts) {
        const lines = part.split('\n');
        let eventName = 'message';
        let dataStr = '';

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataStr += line.slice(5).trim();
          }
        }

        if (!dataStr) continue;
        try {
          const parsed = JSON.parse(dataStr);
          if (eventName === 'meta') handlers.onMeta?.(parsed);
          else if (eventName === 'token') handlers.onToken?.(parsed.text ?? '');
          else if (eventName === 'citations') handlers.onCitations?.(parsed.citations ?? []);
          else if (eventName === 'done') handlers.onDone?.(parsed);
          else if (eventName === 'error') handlers.onError?.(parsed);
        } catch {
          // ignore malformed event frame
        }
      }
    }
  } catch (err: unknown) {
    if ((err as Error)?.name === 'AbortError') {
      return;
    }
    handlers.onError?.({
      message: (err as Error)?.message || 'Network interruption during stream',
      retryable: true,
    });
  } finally {
    reader.releaseLock();
  }
}
