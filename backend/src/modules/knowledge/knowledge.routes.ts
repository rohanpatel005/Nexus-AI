import { Router, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { KnowledgeNote } from '../../entities/KnowledgeNote';
import { Collection } from '../../entities/Collection';
import { LearningActivity } from '../../entities/LearningActivity';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { AppError } from '../../middleware/error.middleware';

const router = Router();
router.use(requireAuth);

const createNoteSchema = z.object({
  title: z.string().min(1).max(240),
  content: z.string().min(1),
  collectionId: z.string().uuid().optional(),
  tags: z.array(z.string().max(48)).optional(),
  sourceType: z.enum(['manual', 'chat', 'research', 'document']).default('manual'),
  sourceUrl: z.string().max(1000).optional(),
});

const updateNoteSchema = z.object({
  title: z.string().min(1).max(240).optional(),
  content: z.string().min(1).optional(),
  collectionId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().max(48)).optional(),
  isPinned: z.boolean().optional(),
});

const createCollectionSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
});

router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const search = (req.query.search as string)?.trim().toLowerCase();
    const collectionId = (req.query.collectionId as string)?.trim();

    const qb = AppDataSource.getRepository(KnowledgeNote)
      .createQueryBuilder('n')
      .where('n.userId = :userId', { userId: req.userId });

    if (collectionId) {
      qb.andWhere('n.collectionId = :collectionId', { collectionId });
    }
    if (search) {
      qb.andWhere(
        '(LOWER(n.title) LIKE :q OR LOWER(n.content) LIKE :q OR LOWER(array_to_string(n.tags, \',\')) LIKE :q)',
        { q: `%${search}%` }
      );
    }

    const [notes, collections] = await Promise.all([
      qb.orderBy('n.isPinned', 'DESC').addOrderBy('n.updatedAt', 'DESC').getMany(),
      AppDataSource.getRepository(Collection).find({
        where: { userId: req.userId! },
        order: { createdAt: 'ASC' },
      }),
    ]);

    res.json({ notes, collections });
  } catch (err) {
    next(err);
  }
});

router.post('/', validateBody(createNoteSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(KnowledgeNote);
    const note = await repo.save(
      repo.create({
        userId: req.userId!,
        title: req.body.title,
        content: req.body.content,
        collectionId: req.body.collectionId || null,
        tags: req.body.tags || [],
        sourceType: req.body.sourceType,
        sourceUrl: req.body.sourceUrl || null,
      })
    );

    const actRepo = AppDataSource.getRepository(LearningActivity);
    await actRepo.save(
      actRepo.create({
        userId: req.userId!,
        eventType: 'note_saved',
        learningMode: 'general',
      })
    );

    res.status(201).json({ note });
  } catch (err) {
    next(err);
  }
});

router.post('/collections', validateBody(createCollectionSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(Collection);
    const collection = await repo.save(
      repo.create({
        userId: req.userId!,
        name: req.body.name,
        description: req.body.description || null,
      })
    );
    res.status(201).json({ collection });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validateBody(updateNoteSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(KnowledgeNote);
    const note = await repo.findOne({ where: { id: String(req.params.id), userId: req.userId! } });
    if (!note) throw new AppError('Note not found', 404, 'NOT_FOUND');

    Object.assign(note, req.body);
    await repo.save(note);
    res.json({ note });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(KnowledgeNote);
    const note = await repo.findOne({ where: { id: String(req.params.id), userId: req.userId! } });
    if (!note) throw new AppError('Note not found', 404, 'NOT_FOUND');

    await repo.remove(note);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
