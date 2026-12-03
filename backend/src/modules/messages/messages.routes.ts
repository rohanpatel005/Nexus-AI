import { Router, type Response, type NextFunction } from 'express';
import { In } from 'typeorm';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { Conversation } from '../../entities/Conversation';
import { Message } from '../../entities/Message';
import { MessageFeedback } from '../../entities/MessageFeedback';
import { UserPreference } from '../../entities/UserPreference';
import { UploadedDocument } from '../../entities/UploadedDocument';
import { DocumentChunk } from '../../entities/DocumentChunk';
import { LearningActivity } from '../../entities/LearningActivity';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { AppError } from '../../middleware/error.middleware';
import { buildSystemInstruction } from '../ai/learning-modes';
import { AIProviderError, type AIProviderName } from '../ai/ai-provider.interface';
import { streamWithRouting } from '../ai/model-routing.service';

const router = Router();
router.use(requireAuth);

const streamSchema = z.object({
  conversationId: z.string().uuid().optional(),
  content: z.string().min(1).max(32000),
  learningMode: z.string().max(32).default('general'),
  provider: z.enum(['gemini', 'openrouter']).default('gemini'),
  modelId: z.string().min(1).max(160).default('gemini-3.8-flash'),
  documentIds: z.array(z.string().uuid()).optional(),
  parentMessageId: z.string().uuid().optional(),
});

const patchMessageSchema = z.object({
  content: z.string().min(1).max(32000),
});

const feedbackSchema = z.object({
  rating: z.enum(['up', 'down']),
  comment: z.string().max(1000).optional(),
});

function sendSSE(res: Response, event: string, data: unknown) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

async function retrieveRelevantChunks(userId: string, documentIds: string[], query: string) {
  if (!documentIds.length) return { context: '', citations: [] };

  const docs = await AppDataSource.getRepository(UploadedDocument).find({
    where: { id: In(documentIds), userId },
  });
  if (!docs.length) return { context: '', citations: [] };

  const validIds = docs.map((d) => d.id);
  const chunks = await AppDataSource.getRepository(DocumentChunk).find({
    where: { documentId: In(validIds) },
    order: { chunkIndex: 'ASC' },
  });

  const keywords = query
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2);

  const scored = chunks
    .map((c) => {
      const lower = c.content.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (lower.includes(kw)) score += 1;
      }
      return { chunk: c, score };
    })
    .sort((a, b) => b.score - a.score || a.chunk.chunkIndex - b.chunk.chunkIndex)
    .slice(0, 6);

  const docNameMap = new Map(docs.map((d) => [d.id, d.originalName]));
  const context = scored
    .map(({ chunk }) => {
      const name = docNameMap.get(chunk.documentId) || 'Document';
      const loc = chunk.pageNumber ? `Page ${chunk.pageNumber}` : `Chunk ${chunk.chunkIndex + 1}`;
      return `[Source: ${name}, ${loc}]\n${chunk.content}`;
    })
    .join('\n\n---\n\n');

  const citations = docs.map((d) => ({
    title: d.originalName,
    url: '',
    source: 'Uploaded Document',
  }));

  return { context, citations };
}

router.post('/stream', validateBody(streamSchema), async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.userId!;
  const body = req.body as z.infer<typeof streamSchema>;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  req.on('close', () => {
    abortController.abort();
  });

  const convRepo = AppDataSource.getRepository(Conversation);
  const msgRepo = AppDataSource.getRepository(Message);
  const actRepo = AppDataSource.getRepository(LearningActivity);

  let conv: Conversation | null = null;

  try {
    if (body.conversationId) {
      conv = await convRepo.findOne({ where: { id: body.conversationId, userId } });
      if (!conv) {
        sendSSE(res, 'error', { message: 'Conversation not found', retryable: false });
        res.end();
        return;
      }
      conv.learningMode = body.learningMode;
      conv.modelId = body.modelId;
      conv.provider = body.provider;
    } else {
      const title = body.content.split('\n')[0].slice(0, 64).trim() || 'New Conversation';
      conv = await convRepo.save(
        convRepo.create({
          userId,
          title,
          learningMode: body.learningMode,
          modelId: body.modelId,
          provider: body.provider,
          lastMessageAt: new Date(),
        })
      );
      await actRepo.save(
        actRepo.create({
          userId,
          eventType: 'session_started',
          learningMode: body.learningMode,
        })
      );
    }

    const userMessage = await msgRepo.save(
      msgRepo.create({
        conversationId: conv.id,
        role: 'user',
        content: body.content,
        status: 'completed',
        parentMessageId: body.parentMessageId || null,
      })
    );

    const assistantMessage = await msgRepo.save(
      msgRepo.create({
        conversationId: conv.id,
        role: 'assistant',
        content: '',
        modelId: body.modelId,
        provider: body.provider,
        status: 'streaming',
        parentMessageId: userMessage.id,
      })
    );

    conv.lastMessageAt = new Date();
    await convRepo.save(conv);

    await actRepo.save(
      actRepo.create({
        userId,
        eventType: 'question_asked',
        learningMode: body.learningMode,
      })
    );

    // Load recent conversation history (last 16 turns)
    const history = await msgRepo.find({
      where: { conversationId: conv.id, status: 'completed' },
      order: { createdAt: 'ASC' },
      take: 16,
    });

    const pref = await AppDataSource.getRepository(UserPreference).findOne({ where: { userId } });
    const { context: docContext, citations } = await retrieveRelevantChunks(
      userId,
      body.documentIds || [],
      body.content
    );

    const systemInstruction = buildSystemInstruction(body.learningMode, {
      responseStyle: pref?.responseStyle,
      responseLength: pref?.responseLength,
      documentContext: docContext || undefined,
    });

    if (citations.length > 0) {
      assistantMessage.citations = citations;
      sendSSE(res, 'citations', { citations });
    }

    let accumulated = '';
    let activeProvider: AIProviderName = body.provider;
    let activeModel = body.modelId;

    await streamWithRouting({
      userId,
      provider: body.provider,
      modelId: body.modelId,
      systemInstruction,
      messages: history.map((m) => ({ role: m.role, content: m.content })),
      signal: abortController.signal,
      onRouteResolved: (route) => {
        activeProvider = route.provider;
        activeModel = route.modelId;
        sendSSE(res, 'meta', {
          conversationId: conv!.id,
          userMessageId: userMessage.id,
          assistantMessageId: assistantMessage.id,
          provider: route.provider,
          modelId: route.modelId,
          fallbackUsed: route.fallbackUsed,
        });
      },
      callbacks: {
        onToken: (text) => {
          accumulated += text;
          sendSSE(res, 'token', { text });
        },
        onDone: async (usage) => {
          assistantMessage.content = accumulated;
          assistantMessage.status = abortController.signal.aborted ? 'aborted' : 'completed';
          assistantMessage.provider = activeProvider;
          assistantMessage.modelId = activeModel;
          assistantMessage.tokenUsage = usage || null;
          await msgRepo.save(assistantMessage);

          sendSSE(res, 'done', {
            messageId: assistantMessage.id,
            tokenUsage: usage,
            provider: activeProvider,
            modelId: activeModel,
          });
        },
      },
    });

    if (abortController.signal.aborted && assistantMessage.status === 'streaming') {
      assistantMessage.content = accumulated;
      assistantMessage.status = 'aborted';
      await msgRepo.save(assistantMessage);
    }
  } catch (err) {
    const providerErr = err instanceof AIProviderError ? err : null;
    const msg = providerErr?.message || (err as Error)?.message || 'Streaming failed';
    sendSSE(res, 'error', {
      message: msg,
      code: providerErr?.code || 'STREAM_ERROR',
      retryable: providerErr?.retryable ?? true,
    });
  } finally {
    if (!res.writableEnded) res.end();
  }
});

router.patch('/:id', validateBody(patchMessageSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const msgRepo = AppDataSource.getRepository(Message);
    const msg = await msgRepo.findOne({ where: { id: String(req.params.id) }, relations: ['conversation'] });
    if (!msg || msg.conversation.userId !== req.userId) {
      throw new AppError('Message not found', 404, 'NOT_FOUND');
    }
    msg.content = req.body.content;
    await msgRepo.save(msg);
    res.json({ message: msg });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const msgRepo = AppDataSource.getRepository(Message);
    const msg = await msgRepo.findOne({ where: { id: String(req.params.id) }, relations: ['conversation'] });
    if (!msg || msg.conversation.userId !== req.userId) {
      throw new AppError('Message not found', 404, 'NOT_FOUND');
    }
    await msgRepo.remove(msg);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/feedback', validateBody(feedbackSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const msg = await AppDataSource.getRepository(Message).findOne({
      where: { id: String(req.params.id) },
      relations: ['conversation'],
    });
    if (!msg || msg.conversation.userId !== req.userId) {
      throw new AppError('Message not found', 404, 'NOT_FOUND');
    }

    const fbRepo = AppDataSource.getRepository(MessageFeedback);
    let fb = await fbRepo.findOne({ where: { messageId: msg.id, userId: req.userId! } });
    if (fb) {
      fb.rating = req.body.rating;
      fb.comment = req.body.comment || null;
    } else {
      fb = fbRepo.create({
        messageId: msg.id,
        userId: req.userId!,
        rating: req.body.rating,
        comment: req.body.comment || null,
      });
    }
    await fbRepo.save(fb);
    res.json({ feedback: fb });
  } catch (err) {
    next(err);
  }
});

export default router;
