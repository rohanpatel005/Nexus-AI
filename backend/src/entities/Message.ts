import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Conversation } from './Conversation';

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  conversationId: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;

  @Column({ type: 'varchar', length: 16 })
  role: 'user' | 'assistant' | 'system';

  @Column({ type: 'text', default: '' })
  content: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  modelId: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  provider: 'gemini' | 'openrouter' | null;

  @Column({ type: 'jsonb', nullable: true })
  tokenUsage: { promptTokens?: number; completionTokens?: number; totalTokens?: number } | null;

  @Column({ type: 'jsonb', nullable: true })
  citations: Array<{ title: string; url: string; source?: string; pageNumber?: number }> | null;

  @Column({ type: 'varchar', length: 24, default: 'completed' })
  status: 'completed' | 'streaming' | 'aborted' | 'failed';

  @Column({ type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ type: 'uuid', nullable: true })
  parentMessageId: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
