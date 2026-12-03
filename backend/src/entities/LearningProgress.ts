import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';

@Entity('learning_progress')
@Index(['userId', 'subject', 'topic'], { unique: true })
export class LearningProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 120 })
  subject: string;

  @Column({ type: 'varchar', length: 160 })
  topic: string;

  @Column({ type: 'int', default: 0 })
  masteryLevel: number;

  @Column({ type: 'int', default: 0 })
  questionsSolved: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastStudiedAt: Date | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
