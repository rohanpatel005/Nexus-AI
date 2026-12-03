import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, BookOpen, Compass, ExternalLink, Loader2, Search, Sparkles, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { clipReveal } from '@/animations/variants';
import { EditorialCard } from '@/components/bauhaus/EditorialCard';
import type { ResearchResult } from '@/types';

export function AIResearchPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setActiveLearningMode, addToast } = useUIStore();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [readingArticle, setReadingArticle] = useState<ResearchResult | null>(null);

  const { data: searchData, isFetching } = useQuery<{ results: ResearchResult[] }>({
    queryKey: ['research-search', submittedQuery],
    queryFn: async () => {
      const res = await api.get('/research/search', { params: { q: submittedQuery } });
      return res.data;
    },
    enabled: Boolean(submittedQuery),
  });

  const { data: savedArticles = [] } = useQuery<ResearchResult[]>({
    queryKey: ['research-saved'],
    queryFn: async () => {
      const res = await api.get('/research/saved');
      return res.data.articles || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (article: ResearchResult) => {
      await api.post('/research/save', article);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['research-saved'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('success', 'Saved research article to Knowledge Library');
    },
  });

  const askAssistant = (article: ResearchResult) => {
    setActiveLearningMode('ai_research');
    const prompt = `Analyze this research item:\nTitle: ${article.title}\nSource: ${article.source}\nURL: ${article.url}\nSummary: ${article.summary}\n\nExplain: (1) What is technically new, (2) How the architecture/approach works, (3) Limitations, and (4) How I can implement or experiment with it.`;
    navigate(`/app/chat/new?prompt=${encodeURIComponent(prompt)}`);
  };

  const results = searchData?.results || [];

  return (
    <div className="h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Magazine Header */}
        <div className="mb-8 border-b border-[var(--border-strong)] pb-6">
          <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-primary)]">
            <Compass className="h-3.5 w-3.5 text-[var(--accent-yellow)]" />
            AI RESEARCH DISPATCH
          </div>
          <motion.h1
            variants={clipReveal}
            initial="hidden"
            animate="visible"
            className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          >
            AI & LLM Research Discovery
          </motion.h1>
          <p className="mt-1.5 font-serif-editorial text-base italic text-[var(--text-secondary)]">
            Live arXiv preprints, open-source repositories, and technical engineering discussions.
          </p>

          {/* Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) setSubmittedQuery(query.trim());
            }}
            className="mt-5 flex border border-[var(--border-strong)] bg-[var(--bg-secondary)]"
          >
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none ml-3.5 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. 'FlashAttention-3', 'DeepSeek MLA', 'Speculative Decoding', 'MCP'..."
                className="w-full bg-transparent px-3 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isFetching || !query.trim()}
              className="inline-flex items-center gap-2 bg-[var(--accent-primary)] px-6 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'SEARCH'}
            </button>
          </form>

          {/* Preset Queries */}
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              'Mixture of Experts routing',
              'Grouped Query Attention',
              'RAG evaluation benchmarks',
              'LLM inference quantization',
              'AI agent tool calling',
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setQuery(preset);
                  setSubmittedQuery(preset);
                }}
                className="border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Reading Mode Modal */}
        {readingArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <span className="bg-[var(--accent-yellow)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#282725]">
                    {readingArticle.source}
                  </span>
                  {readingArticle.publishedAt && (
                    <span className="ml-2 font-mono text-[11px] text-[var(--text-secondary)]">
                      {readingArticle.publishedAt}
                    </span>
                  )}
                  <h2 className="mt-2 font-display text-xl font-bold leading-snug text-[var(--text-primary)]">
                    {readingArticle.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingArticle(null)}
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--text-primary)]">
                {readingArticle.summary}
              </p>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => askAssistant(readingArticle)}
                  className="inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Analyze with AI Researcher
                </button>
                <a
                  href={readingArticle.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-4 py-2 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  Open Original <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Search Results */}
        {submittedQuery && (
          <EditorialCard
            indexLabel="01 / SEARCH RESULTS"
            title={`Results for "${submittedQuery}" (${results.length})`}
            accentColor="var(--accent-primary)"
            className="mb-8"
          >
            <div className="divide-y divide-[var(--border-subtle)]">
              {results.map((item, idx) => (
                <article key={idx} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                        <span className="bg-[var(--accent-yellow)] px-1.5 py-0.5 font-bold text-[#282725]">
                          {item.source}
                        </span>
                        {item.publishedAt && <span>{item.publishedAt}</span>}
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[var(--border-subtle)] px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.summary}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => askAssistant(item)}
                      className="inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F8F5ED]"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Analyze
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingArticle(item)}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Reading Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => saveMutation.mutate(item)}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-subtle)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Save
                    </button>
                  </div>
                </article>
              ))}
              {!isFetching && results.length === 0 && (
                <div className="py-6 text-center font-mono text-xs text-[var(--text-secondary)]">
                  No results found for "{submittedQuery}".
                </div>
              )}
            </div>
          </EditorialCard>
        )}

        {/* Saved Research */}
        <EditorialCard
          indexLabel="02 / ARCHIVE"
          title={`Saved Research (${savedArticles.length})`}
          accentColor="var(--accent-green)"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {savedArticles.map((art) => (
              <div
                key={art.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4"
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                  <span>{art.source}</span>
                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h3 className="mt-1.5 font-display text-sm font-bold text-[var(--text-primary)]">
                  {art.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {art.summary}
                </p>
              </div>
            ))}
            {savedArticles.length === 0 && (
              <div className="col-span-full border border-dashed border-[var(--border-strong)] p-6 text-center font-mono text-xs text-[var(--text-secondary)]">
                Saved papers and articles will appear here.
              </div>
            )}
          </div>
        </EditorialCard>
      </div>
    </div>
  );
}
