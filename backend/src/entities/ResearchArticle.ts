import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';

@Entity('research_articles')
export class ResearchArticle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 400 })
  title: string;

  @Column({ type: 'varchar', length: 120 })
  source: string;

  @Column({ type: 'varchar', length: 1000 })
  url: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  publishedAt: string | null;

  @Column({ type: 'text', default: '' })
  summary: string;

  @Column({ type: 'text', nullable: true })
  technicalSignificance: string | null;

  @Column({ type: 'text', nullable: true })
  potentialApplications: string | null;

  @Column({ type: 'varchar', length: 240, nullable: true })
  query: string | null;

  @Column({ type: 'boolean', default: true })
  isSaved: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
