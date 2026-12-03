export type AIProviderName = 'gemini' | 'openrouter';

export interface ChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface TokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface GenerateOptions {
  apiKey: string;
  modelId: string;
  systemInstruction: string;
  messages: ChatTurn[];
  signal?: AbortSignal;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface StreamCallbacks {
  onToken: (text: string) => void;
  onDone: (usage?: TokenUsage) => void;
}

export class AIProviderError extends Error {
  provider: AIProviderName;
  statusCode: number;
  code: string;
  retryable: boolean;

  constructor(
    provider: AIProviderName,
    message: string,
    options?: { statusCode?: number; code?: string; retryable?: boolean }
  ) {
    super(message);
    this.provider = provider;
    this.statusCode = options?.statusCode ?? 502;
    this.code = options?.code ?? 'PROVIDER_ERROR';
    this.retryable = options?.retryable ?? true;
  }
}

export interface AIProvider {
  readonly name: AIProviderName;
  generateResponse(options: GenerateOptions): Promise<{ text: string; usage?: TokenUsage }>;
  streamResponse(options: GenerateOptions, callbacks: StreamCallbacks): Promise<void>;
  checkHealth(apiKey: string, modelId?: string): Promise<{ ok: boolean; message: string }>;
}
