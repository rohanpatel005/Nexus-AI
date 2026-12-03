import { Router, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { Conversation } from '../../entities/Conversation';
import { Message } from '../../entities/Message';
import { MessageFeedback } from '../../entities/MessageFeedback';
import { LearningActivity } from '../../entities/LearningActivity';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { AppError } from '../../middleware/error.middleware';

const router = Router();
router.use(requireAuth);

const createConvSchema = z.object({
  title: z.string().min(1).max(240).optional(),
  learningMode: z.string().max(32).optional(),
  modelId: z.string().max(160).optional(),
  provider: z.enum(['gemini', 'openrouter']).optional(),
});

const updateConvSchema = z.object({
  title: z.string().min(1).max(240).optional(),
  isPinned: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  learningMode: z.string().max(32).optional(),
  modelId: z.string().max(160).optional(),
  provider: z.enum(['gemini', 'openrouter']).optional(),
});

router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const search = (req.query.search as string)?.trim();
    const learningMode = (req.query.learningMode as string)?.trim();
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const qb = AppDataSource.getRepository(Conversation)
      .createQueryBuilder('c')
      .where('c.userId = :userId', { userId: req.userId })
      .andWhere('c.isArchived = false');

    if (search) {
      qb.andWhere('LOWER(c.title) LIKE :q', { q: `%${search.toLowerCase()}%` });
    }
    if (learningMode) {
      qb.andWhere('c.learningMode = :learningMode', { learningMode });
    }

    const conversations = await qb
      .orderBy('c.isPinned', 'DESC')
      .addOrderBy('COALESCE(c.lastMessageAt, c.updatedAt)', 'DESC')
      .take(limit)
      .getMany();

    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.post('/', validateBody(createConvSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(Conversation);
    const conv = await repo.save(
      repo.create({
        userId: req.userId!,
        title: req.body.title || 'New Conversation',
        learningMode: req.body.learningMode || 'general',
        modelId: req.body.modelId || 'gemini-3.8-flash',
        provider: req.body.provider || 'gemini',
      })
    );

    const actRepo = AppDataSource.getRepository(LearningActivity);
    await actRepo.save(
      actRepo.create({
        userId: req.userId!,
        eventType: 'session_started',
        learningMode: conv.learningMode,
      })
    );

    res.status(201).json({ conversation: conv });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const conv = await AppDataSource.getRepository(Conversation).findOne({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    if (!conv) throw new AppError('Conversation not found', 404, 'NOT_FOUND');

    const messages = await AppDataSource.getRepository(Message).find({
      where: { conversationId: conv.id },
      order: { createdAt: 'ASC' },
    });

    const feedbacks = await AppDataSource.getRepository(MessageFeedback).find({
      where: { userId: req.userId! },
    });
    const fbMap = new Map(feedbacks.map((f) => [f.messageId, f.rating]));

    res.json({
      conversation: conv,
      messages: messages.map((m) => ({
        ...m,
        feedback: fbMap.get(m.id) || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validateBody(updateConvSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(Conversation);
    const conv = await repo.findOne({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    if (!conv) throw new AppError('Conversation not found', 404, 'NOT_FOUND');

    Object.assign(conv, req.body);
    await repo.save(conv);
    res.json({ conversation: conv });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(Conversation);
    const conv = await repo.findOne({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    if (!conv) throw new AppError('Conversation not found', 404, 'NOT_FOUND');

    await repo.softRemove(conv);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
