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
import { User } from './User';

@Entity('ai_provider_configurations')
@Index(['userId', 'provider'], { unique: true })
export class AIProviderConfiguration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 32 })
  provider: 'gemini' | 'openrouter';

  @Column({ type: 'text', select: false })
  encryptedApiKey: string;

  @Column({ type: 'varchar', length: 64, select: false })
  iv: string;

  @Column({ type: 'varchar', length: 64, select: false })
  authTag: string;

  @Column({ type: 'boolean', default: true })
  isEnabled: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastTestedAt: Date | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  lastStatus: 'ok' | 'error' | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
