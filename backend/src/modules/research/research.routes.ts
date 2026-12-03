import { Router, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { ResearchArticle } from '../../entities/ResearchArticle';
import { KnowledgeNote } from '../../entities/KnowledgeNote';
import { LearningActivity } from '../../entities/LearningActivity';
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';

const router = Router();
router.use(requireAuth);

interface SearchItem {
  title: string;
  source: string;
  url: string;
  publishedAt?: string | null;
  summary: string;
}

async function searchArxiv(query: string): Promise<SearchItem[]> {
  try {
    const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=5&sortBy=relevance&sortOrder=descending`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = xml.split('<entry>').slice(1);
    return entries.map((entry) => {
      const getTag = (tag: string) => {
        const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`).exec(entry);
        return m ? m[1].replace(/\s+/g, ' ').trim() : '';
      };
      return {
        title: getTag('title') || 'arXiv Paper',
        source: 'arXiv',
        url: getTag('id'),
        publishedAt: getTag('published').slice(0, 10) || null,
        summary: getTag('summary').slice(0, 420),
      };
    });
  } catch {
    return [];
  }
}

async function searchGitHub(query: string): Promise<SearchItem[]> {
  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=4`;
    const res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'NEXUS-AI-Research' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{
        full_name: string;
        html_url: string;
        description?: string;
        stargazers_count?: number;
        updated_at?: string;
      }>;
    };
    return (data.items || []).map((repo) => ({
      title: `${repo.full_name} (★ ${repo.stargazers_count?.toLocaleString() || 0})`,
      source: 'GitHub',
      url: repo.html_url,
      publishedAt: repo.updated_at?.slice(0, 10) || null,
      summary: repo.description || 'Open-source repository on GitHub.',
    }));
  } catch {
    return [];
  }
}

async function searchHackerNews(query: string): Promise<SearchItem[]> {
  try {
    const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=4`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: Array<{ title?: string; url?: string; objectID: string; created_at?: string; points?: number }>;
    };
    return (data.hits || [])
      .filter((h) => h.title)
      .map((h) => ({
        title: h.title!,
        source: 'Hacker News',
        url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        publishedAt: h.created_at?.slice(0, 10) || null,
        summary: `Technical discussion on Hacker News (${h.points ?? 0} points).`,
      }));
  } catch {
    return [];
  }
}

router.get('/search', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const q = ((req.query.q as string) || '').trim();
    if (!q) {
      res.json({ results: [] });
      return;
    }

    const [arxiv, github, hn] = await Promise.all([
      searchArxiv(q),
      searchGitHub(q),
      searchHackerNews(q),
    ]);

    res.json({ results: [...arxiv, ...github, ...hn] });
  } catch (err) {
    next(err);
  }
});

const saveResearchSchema = z.object({
  title: z.string().min(1).max(400),
  source: z.string().min(1).max(120),
  url: z.string().url().max(1000),
  publishedAt: z.string().nullable().optional(),
  summary: z.string().max(4000).default(''),
  query: z.string().max(240).optional(),
});

router.post('/save', validateBody(saveResearchSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const artRepo = AppDataSource.getRepository(ResearchArticle);
    const article = await artRepo.save(
      artRepo.create({
        userId: req.userId!,
        title: req.body.title,
        source: req.body.source,
        url: req.body.url,
        publishedAt: req.body.publishedAt || null,
        summary: req.body.summary || '',
        query: req.body.query || null,
        isSaved: true,
      })
    );

    const noteRepo = AppDataSource.getRepository(KnowledgeNote);
    await noteRepo.save(
      noteRepo.create({
        userId: req.userId!,
        title: req.body.title.slice(0, 230),
        content: `**Source:** ${req.body.source}  \n**Link:** ${req.body.url}\n\n${req.body.summary}`,
        tags: ['research', req.body.source.toLowerCase()],
        sourceType: 'research',
        sourceUrl: req.body.url,
      })
    );

    const actRepo = AppDataSource.getRepository(LearningActivity);
    await actRepo.save(
      actRepo.create({
        userId: req.userId!,
        eventType: 'research_saved',
        learningMode: 'ai_research',
      })
    );

    res.status(201).json({ article });
  } catch (err) {
    next(err);
  }
});

router.get('/saved', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const articles = await AppDataSource.getRepository(ResearchArticle).find({
      where: { userId: req.userId!, isSaved: true },
      order: { createdAt: 'DESC' },
      take: 40,
    });
    res.json({ articles });
  } catch (err) {
    next(err);
  }
});

export default router;
