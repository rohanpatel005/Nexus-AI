import { Router, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { AppDataSource } from '../../database/data-source';
import { UploadedDocument } from '../../entities/UploadedDocument';
import { DocumentChunk } from '../../entities/DocumentChunk';
import { LearningActivity } from '../../entities/LearningActivity';
import { env } from '../../config/env';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { AppError } from '../../middleware/error.middleware';

const router = Router();
router.use(requireAuth);

const uploadDir = process.env.VERCEL
  ? '/tmp/nexus-uploads'
  : path.resolve(process.cwd(), env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.txt', '.md', '.docx'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new AppError('Unsupported file type. Allowed: PDF, TXT, MD, DOCX', 400, 'INVALID_FILE_TYPE'));
    }
  },
});

function chunkText(text: string, maxChars = 1400, overlap = 200): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + maxChars, cleaned.length);
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start = end - overlap;
  }
  return chunks;
}

router.post(
  '/upload',
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const file = req.file;
      if (!file) throw new AppError('No file provided', 400, 'NO_FILE');

      const ext = path.extname(file.originalname).toLowerCase();
      let extractedText = '';
      let pageCount: number | null = null;

      if (ext === '.pdf') {
        const buffer = fs.readFileSync(file.path);
        const parsed = await pdfParse(buffer);
        extractedText = parsed.text || '';
        pageCount = parsed.numpages || null;
      } else if (ext === '.docx') {
        const result = await mammoth.extractRawText({ path: file.path });
        extractedText = result.value || '';
      } else {
        extractedText = fs.readFileSync(file.path, 'utf8');
      }

      const docRepo = AppDataSource.getRepository(UploadedDocument);
      const doc = await docRepo.save(
        docRepo.create({
          userId: req.userId!,
          conversationId: (req.body?.conversationId as string) || null,
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          pageCount,
          extractedText,
          status: 'ready',
        })
      );

      const chunks = chunkText(extractedText);
      const chunkRepo = AppDataSource.getRepository(DocumentChunk);
      if (chunks.length > 0) {
        await chunkRepo.save(
          chunks.map((content, idx) =>
            chunkRepo.create({
              documentId: doc.id,
              chunkIndex: idx,
              content,
              tokenCount: Math.ceil(content.length / 4),
            })
          )
        );
      }

      const actRepo = AppDataSource.getRepository(LearningActivity);
      await actRepo.save(
        actRepo.create({
          userId: req.userId!,
          eventType: 'document_uploaded',
          learningMode: 'general',
          metadata: { documentId: doc.id, originalName: doc.originalName },
        })
      );

      res.status(201).json({
        document: {
          id: doc.id,
          conversationId: doc.conversationId,
          originalName: doc.originalName,
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
          pageCount: doc.pageCount,
          status: doc.status,
          createdAt: doc.createdAt,
          chunkCount: chunks.length,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const conversationId = req.query.conversationId as string | undefined;
    const where = conversationId
      ? { userId: req.userId!, conversationId }
      : { userId: req.userId! };

    const docs = await AppDataSource.getRepository(UploadedDocument).find({
      where,
      select: ['id', 'conversationId', 'originalName', 'mimeType', 'sizeBytes', 'pageCount', 'status', 'createdAt'],
      order: { createdAt: 'DESC' },
    });

    res.json({ documents: docs });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doc = await AppDataSource.getRepository(UploadedDocument).findOne({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    if (!doc) throw new AppError('Document not found', 404, 'NOT_FOUND');

    const chunks = await AppDataSource.getRepository(DocumentChunk).find({
      where: { documentId: doc.id },
      order: { chunkIndex: 'ASC' },
    });

    res.json({ document: doc, chunks });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(UploadedDocument);
    const doc = await repo.findOne({ where: { id: String(req.params.id), userId: req.userId! } });
    if (!doc) throw new AppError('Document not found', 404, 'NOT_FOUND');

    const filePath = path.join(uploadDir, doc.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    await repo.remove(doc);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
