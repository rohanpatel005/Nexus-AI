import { Router, type Response, type NextFunction } from 'express';
import { AppDataSource } from '../../database/data-source';
import { Conversation } from '../../entities/Conversation';
import { KnowledgeNote } from '../../entities/KnowledgeNote';
import { LearningActivity } from '../../entities/LearningActivity';
import { LearningProgress } from '../../entities/LearningProgress';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';

const router = Router();
router.use(requireAuth);

const MODE_LABELS: Record<string, string> = {
  gate_tutor: 'GATE Tutor',
  ai_research: 'AI Research',
  fde_mentor: 'FDE Mentor',
  software_dev: 'Software Dev',
  system_design: 'System Design',
  general: 'General Learning',
};

router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const convRepo = AppDataSource.getRepository(Conversation);
    const actRepo = AppDataSource.getRepository(LearningActivity);
    const noteRepo = AppDataSource.getRepository(KnowledgeNote);

    const [totalConversations, totalQuestions, totalSessions, savedNotes, modeRows, activityDates] =
      await Promise.all([
        convRepo.count({ where: { userId } }),
        actRepo.count({ where: { userId, eventType: 'question_asked' } }),
        actRepo.count({ where: { userId, eventType: 'session_started' } }),
        noteRepo.count({ where: { userId } }),
        convRepo
          .createQueryBuilder('c')
          .select('DISTINCT c.learningMode', 'mode')
          .where('c.userId = :userId', { userId })
          .getRawMany(),
        actRepo
          .createQueryBuilder('a')
          .select("TO_CHAR(a.createdAt, 'YYYY-MM-DD')", 'day')
          .where('a.userId = :userId', { userId })
          .groupBy("TO_CHAR(a.createdAt, 'YYYY-MM-DD')")
          .orderBy('day', 'DESC')
          .getRawMany(),
      ]);

    // Calculate consecutive day streak from today or yesterday
    let streak = 0;
    const daySet = new Set(activityDates.map((r) => r.day));
    const cursor = new Date();
    if (!daySet.has(cursor.toISOString().slice(0, 10))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (daySet.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    res.json({
      totalConversations,
      totalQuestions,
      totalSessions,
      topicsExplored: modeRows.length,
      savedNotes,
      currentStreakDays: streak,
      methodologyNote:
        'Computed directly from persisted PostgreSQL conversation, question_asked, session_started, and knowledge_notes records. Study duration is never inferred from message counts.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/activity', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const rows = await AppDataSource.getRepository(LearningActivity)
      .createQueryBuilder('a')
      .select("TO_CHAR(a.createdAt, 'YYYY-MM-DD')", 'date')
      .addSelect("SUM(CASE WHEN a.eventType = 'question_asked' THEN 1 ELSE 0 END)", 'questions')
      .addSelect("SUM(CASE WHEN a.eventType = 'session_started' THEN 1 ELSE 0 END)", 'sessions')
      .addSelect('COALESCE(SUM(a.durationSeconds), 0)', 'durationSeconds')
      .where('a.userId = :userId', { userId })
      .andWhere("a.createdAt >= NOW() - INTERVAL '7 days'")
      .groupBy("TO_CHAR(a.createdAt, 'YYYY-MM-DD')")
      .orderBy('date', 'ASC')
      .getRawMany();

    const rowMap = new Map(rows.map((r) => [r.date, r]));
    const activity = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const r = rowMap.get(key);
      activity.push({
        date: key.slice(5),
        questions: Number(r?.questions || 0),
        sessions: Number(r?.sessions || 0),
        minutesMeasured: Math.round(Number(r?.durationSeconds || 0) / 60),
      });
    }

    res.json({ activity });
  } catch (err) {
    next(err);
  }
});

router.get('/progress', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId!;
    const [distRows, subjects] = await Promise.all([
      AppDataSource.getRepository(Conversation)
        .createQueryBuilder('c')
        .select('c.learningMode', 'mode')
        .addSelect('COUNT(*)', 'count')
        .where('c.userId = :userId', { userId })
        .groupBy('c.learningMode')
        .getRawMany(),
      AppDataSource.getRepository(LearningProgress).find({
        where: { userId },
        order: { updatedAt: 'DESC' },
      }),
    ]);

    res.json({
      distribution: distRows.map((r) => ({
        mode: r.mode,
        label: MODE_LABELS[r.mode] || r.mode,
        count: Number(r.count),
      })),
      subjects,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
