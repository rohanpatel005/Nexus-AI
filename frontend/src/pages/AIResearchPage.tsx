import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, Compass, ExternalLink, Loader2, Search, Sparkles } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { fadeInUp } from '@/animations/variants';
import type { ResearchResult } from '@/types';

export function AIResearchPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setActiveLearningMode, addToast } = useUIStore();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');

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
    <div className="h-full w-full overflow-y-auto nexus-grid-bg">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="mb-6">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-medium text-[#42D6C5]">
            <Compass className="h-3.5 w-3.5" /> Live AI Research Hub
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            AI & LLM Research Discovery
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Search arXiv papers, open-source repositories, and AI engineering discussions with real citations.
          </p>
        </motion.div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) setSubmittedQuery(query.trim());
          }}
          className="mb-6 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. 'FlashAttention-3', 'DeepSeek MLA', 'Speculative Decoding', 'MCP'..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-4 text-sm text-[var(--text-primary)] outline-none focus:border-[#42D6C5]"
            />
          </div>
          <button
            type="submit"
            disabled={isFetching || !query.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#42D6C5] px-5 py-2.5 text-xs font-semibold text-[#090B10] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
          </button>
        </form>

        {/* Quick Research Queries */}
        <div className="mb-8 flex flex-wrap gap-2">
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
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[#42D6C5]/50 hover:text-[var(--text-primary)]"
            >
              {preset}
            </button>
          ))}
        </div>

        {/* Search Results */}
        {submittedQuery && (
          <section className="mb-10">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Search Results for "{submittedQuery}" ({results.length})
            </h2>
            <div className="space-y-3">
              {results.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                        <span className="rounded bg-[#42D6C5]/15 px-1.5 py-0.5 font-medium text-[#42D6C5]">
                          {item.source}
                        </span>
                        {item.publishedAt && <span>{item.publishedAt}</span>}
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B7CFF]/15 px-3 py-1.5 text-xs font-medium text-[#8B7CFF] hover:bg-[#8B7CFF]/25"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Analyze with AI Researcher
                    </button>
                    <button
                      type="button"
                      onClick={() => saveMutation.mutate(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Save to Library
                    </button>
                  </div>
                </div>
              ))}
              {!isFetching && results.length === 0 && (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                  No results found for "{submittedQuery}". Try broader technical keywords.
                </div>
              )}
            </div>
          </section>
        )}

        {/* Saved Research */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Saved Research ({savedArticles.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {savedArticles.map((art) => (
              <div
                key={art.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>{art.source}</span>
                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#42D6C5] hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h3 className="mt-1 text-xs font-semibold text-[var(--text-primary)]">{art.title}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                  {art.summary}
                </p>
              </div>
            ))}
            {savedArticles.length === 0 && (
              <div className="col-span-full rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                Saved papers and articles will appear here.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
