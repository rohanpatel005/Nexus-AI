import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

@Entity('user_preferences')
export class UserPreference {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 16, default: 'dark' })
  theme: 'dark' | 'light';

  @Column({ type: 'varchar', length: 32, default: '#8B7CFF' })
  accentColor: string;

  @Column({ type: 'boolean', default: false })
  sidebarCollapsed: boolean;

  @Column({ type: 'boolean', default: false })
  reducedMotion: boolean;

  @Column({ type: 'varchar', length: 32, default: 'gemini' })
  defaultProvider: 'gemini' | 'openrouter';

  @Column({ type: 'varchar', length: 128, default: 'gemini-3.8-flash' })
  defaultModel: string;

  @Column({ type: 'boolean', default: true })
  autoFallback: boolean;

  @Column({ type: 'varchar', length: 32, default: 'general' })
  defaultLearningMode: string;

  @Column({ type: 'varchar', length: 32, default: 'balanced' })
  responseStyle: 'concise' | 'balanced' | 'detailed' | 'socratic';

  @Column({ type: 'varchar', length: 32, default: 'medium' })
  responseLength: 'short' | 'medium' | 'comprehensive';

  @Column({ type: 'varchar', length: 16, default: 'en' })
  language: string;

  @Column({ type: 'varchar', length: 64, default: 'UTC' })
  timezone: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
