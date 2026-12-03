import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { UploadedDocument } from './UploadedDocument';

@Entity('document_chunks')
export class DocumentChunk {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  documentId: string;

  @ManyToOne(() => UploadedDocument, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documentId' })
  document: UploadedDocument;

  @Column({ type: 'int' })
  chunkIndex: number;

  @Column({ type: 'int', nullable: true })
  pageNumber: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sectionTitle: string | null;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'int', default: 0 })
  tokenCount: number;
}
