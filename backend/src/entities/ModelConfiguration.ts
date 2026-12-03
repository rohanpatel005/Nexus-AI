import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('model_configurations')
@Index(['provider', 'modelId'], { unique: true })
export class ModelConfiguration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 32 })
  provider: 'gemini' | 'openrouter';

  @Column({ type: 'varchar', length: 160 })
  modelId: string;

  @Column({ type: 'varchar', length: 160 })
  displayName: string;

  @Column({ type: 'boolean', default: false })
  isFreeTier: boolean;

  @Column({ type: 'boolean', default: false })
  freeTierVerified: boolean;

  @Column({ type: 'int', default: 128000 })
  contextWindow: number;

  @Column({ type: 'int', nullable: true })
  maxOutputTokens: number | null;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
