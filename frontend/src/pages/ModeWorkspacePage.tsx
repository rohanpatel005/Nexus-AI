import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, MessageSquarePlus, Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { fadeInUp, staggerContainer } from '@/animations/variants';
import { LEARNING_MODES, type Conversation, type LearningMode } from '@/types';

interface ModeWorkspacePageProps {
  mode: LearningMode;
  topics: string[];
}

export function ModeWorkspacePage({ mode, topics }: ModeWorkspacePageProps) {
  const navigate = useNavigate();
  const { setActiveLearningMode } = useUIStore();
  const meta = LEARNING_MODES.find((m) => m.id === mode) || LEARNING_MODES[0];

  useEffect(() => {
    setActiveLearningMode(mode);
  }, [mode, setActiveLearningMode]);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations', `mode-${mode}`],
    queryFn: async () => {
      const res = await api.get('/conversations', { params: { learningMode: mode } });
      return res.data.conversations || [];
    },
  });

  const launchPrompt = (prompt: string) => {
    setActiveLearningMode(mode);
    navigate(`/app/chat/new?prompt=${encodeURIComponent(prompt)}`);
  };

  return (
    <div className="h-full w-full overflow-y-auto nexus-grid-bg">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-medium"
                style={{ color: meta.accent }}
              >
                <Sparkles className="h-3 w-3" /> {meta.shortTitle}
              </span>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {meta.title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{meta.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveLearningMode(mode);
                navigate('/app/chat/new');
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New {meta.shortTitle} Session
            </button>
          </div>
        </motion.div>

        {/* Core Topics */}
        <section className="mb-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Core Curriculum & Focus Areas
          </h2>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="flex flex-wrap gap-2"
          >
            {topics.map((topic) => (
              <motion.button
                key={topic}
                variants={fadeInUp}
                type="button"
                onClick={() =>
                  launchPrompt(`Teach me ${topic} from fundamentals to advanced depth with practical examples.`)
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] transition-colors hover:border-[#8B7CFF] hover:bg-[var(--bg-elevated)]"
              >
                {topic}
              </motion.button>
            ))}
          </motion.div>
        </section>

        {/* Recommended Prompts */}
        <section className="mb-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Guided Scenarios
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {meta.starterPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => launchPrompt(p)}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <p className="text-xs leading-relaxed text-[var(--text-primary)]">{p}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[#8B7CFF]">
                  Start session <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Mode Conversations */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Recent {meta.shortTitle} Sessions
          </h2>
          <div className="space-y-2">
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/app/chat/${c.id}`)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3 text-left transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">{c.title}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {c.modelId} • {new Date(c.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
              </button>
            ))}
            {conversations.length === 0 && (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No {meta.shortTitle} sessions yet. Click any topic or scenario above to begin.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
