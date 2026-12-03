export type LearningMode =
  | 'gate_tutor'
  | 'ai_research'
  | 'fde_mentor'
  | 'software_dev'
  | 'system_design'
  | 'general';

export type AIProviderName = 'gemini' | 'openrouter';

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  role: string;
  createdAt: string;
}

export interface UserPreference {
  theme: 'dark' | 'light';
  accentColor: string;
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
  defaultProvider: AIProviderName;
  defaultModel: string;
  autoFallback: boolean;
  defaultLearningMode: LearningMode;
  responseStyle: 'concise' | 'balanced' | 'detailed' | 'socratic';
  responseLength: 'short' | 'medium' | 'comprehensive';
  language: string;
  timezone: string;
}

export interface ModelInfo {
  id: string;
  provider: AIProviderName;
  displayName: string;
  isFreeTier: boolean;
  freeTierVerified: boolean;
  contextWindow: number;
  maxOutputTokens?: number;
  description: string;
  isAvailable: boolean;
}

export interface ProviderStatus {
  provider: AIProviderName;
  configured: boolean;
  source: 'user' | 'env' | 'none';
  lastTestedAt?: string | null;
  lastStatus?: 'ok' | 'error' | null;
}

export interface Conversation {
  id: string;
  title: string;
  learningMode: LearningMode;
  modelId: string;
  provider: AIProviderName;
  isPinned: boolean;
  isArchived: boolean;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Citation {
  title: string;
  url: string;
  source?: string;
  pageNumber?: number;
}

export interface TokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  modelId?: string | null;
  provider?: AIProviderName | null;
  tokenUsage?: TokenUsage | null;
  citations?: Citation[] | null;
  status: 'completed' | 'streaming' | 'aborted' | 'failed';
  errorMessage?: string | null;
  createdAt: string;
  feedback?: 'up' | 'down' | null;
}

export interface UploadedDocument {
  id: string;
  conversationId?: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  pageCount?: number | null;
  status: 'processing' | 'ready' | 'failed';
  createdAt: string;
  chunkCount?: number;
}

export interface KnowledgeCollection {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
  noteCount?: number;
}

export interface KnowledgeNote {
  id: string;
  collectionId?: string | null;
  title: string;
  content: string;
  tags: string[];
  sourceType: 'manual' | 'chat' | 'research' | 'document';
  sourceUrl?: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchResult {
  id?: string;
  title: string;
  source: string;
  url: string;
  publishedAt?: string | null;
  summary: string;
  technicalSignificance?: string;
  potentialApplications?: string;
  isSaved?: boolean;
}

export interface AnalyticsOverview {
  totalConversations: number;
  totalQuestions: number;
  totalSessions: number;
  topicsExplored: number;
  savedNotes: number;
  currentStreakDays: number;
  methodologyNote: string;
}

export interface AnalyticsActivityPoint {
  date: string;
  questions: number;
  sessions: number;
  minutesMeasured: number;
}

export interface AnalyticsSubjectDistribution {
  mode: string;
  label: string;
  count: number;
}

export interface LearningModeMeta {
  id: LearningMode;
  title: string;
  shortTitle: string;
  description: string;
  route: string;
  accent: string;
  starterPrompts: string[];
}

export const LEARNING_MODES: LearningModeMeta[] = [
  {
    id: 'gate_tutor',
    title: 'GATE Preparation',
    shortTitle: 'GATE Tutor',
    description: 'CS fundamentals, PYQ-style practice, numericals, MSQs, and formula sheets.',
    route: '/app/gate',
    accent: '#8B7CFF',
    starterPrompts: [
      'Explain Dijkstra vs Bellman-Ford with negative edge cases and a GATE-level MCQ.',
      'Walk through Virtual Memory page replacement (LRU vs Optimal) with Belady’s anomaly.',
      'Derive the Master Theorem cases and give 2 tricky recurrence practice problems.',
    ],
  },
  {
    id: 'ai_research',
    title: 'AI & LLM Research',
    shortTitle: 'AI Research',
    description: 'Transformers, attention, RAG, LoRA/QLoRA, inference, agents, and paper breakdowns.',
    route: '/app/ai-research',
    accent: '#42D6C5',
    starterPrompts: [
      'Compare Grouped-Query Attention (GQA) vs Multi-Head Latent Attention (MLA) in KV cache memory.',
      'Explain how FlashAttention reduces HBM I/O without approximating attention.',
      'Design a hybrid RAG evaluation pipeline using faithfulness and context recall.',
    ],
  },
  {
    id: 'fde_mentor',
    title: 'FDE Mentor',
    shortTitle: 'FDE Mentor',
    description: 'Forward Deployed Engineer scenarios, production debugging, APIs, and customer architecture.',
    route: '/app/fde-mentor',
    accent: '#60A5FA',
    starterPrompts: [
      'Simulate a customer discovery & architecture review for an enterprise RAG deployment.',
      'How do you debug p99 latency spikes in a streaming LLM orchestration service?',
      'Give me a hands-on FDE technical interview scenario with PostgreSQL + webhook retries.',
    ],
  },
  {
    id: 'software_dev',
    title: 'Software Development',
    shortTitle: 'Software Dev',
    description: 'Code debugging, line-by-line walkthroughs, test generation, and security reviews.',
    route: '/app/software-development',
    accent: '#F59E0B',
    starterPrompts: [
      'Review a TypeScript Express middleware for JWT refresh rotation race conditions.',
      'Explain how to structure idempotent REST endpoints with PostgreSQL transactions.',
      'Compare AbortController cancellation patterns in SSE streaming servers.',
    ],
  },
  {
    id: 'system_design',
    title: 'System Design',
    shortTitle: 'System Design',
    description: 'Scalability, distributed systems, sharding, caching, queues, and Mermaid architectures.',
    route: '/app/system-design',
    accent: '#EC4899',
    starterPrompts: [
      'Design a distributed rate limiter supporting sliding window counters across regions.',
      'Architect a real-time collaborative document workspace with conflict resolution.',
      'Walk through consistent hashing, virtual nodes, and rebalancing trade-offs.',
    ],
  },
  {
    id: 'general',
    title: 'General Learning',
    shortTitle: 'General',
    description: 'Flexible technical & analytical mentor for broad exploration and problem solving.',
    route: '/app',
    accent: '#A78BFA',
    starterPrompts: [
      'Help me build a 12-week roadmap balancing GATE CS and AI engineering.',
      'Explain CAP theorem vs PACELC with concrete database examples.',
      'Summarize key differences between B+ Trees and LSM Trees.',
    ],
  },
];
