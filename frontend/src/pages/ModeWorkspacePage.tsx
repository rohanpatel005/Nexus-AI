import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, MessageSquarePlus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { clipReveal, gridTile, staggerContainer } from '@/animations/variants';
import { EditorialCard } from '@/components/bauhaus/EditorialCard';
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
    <div className="h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-[var(--border-strong)] pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-primary)]">
                <span className="h-2 w-2" style={{ backgroundColor: meta.accent }} />
                {meta.shortTitle}
              </div>
              <motion.h1
                variants={clipReveal}
                initial="hidden"
                animate="visible"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]"
              >
                {meta.title}
              </motion.h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)]">
                {meta.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveLearningMode(mode);
                navigate('/app/chat/new');
              }}
              className="inline-flex items-center gap-2 bg-[var(--accent-primary)] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED] transition-opacity hover:opacity-90"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New {meta.shortTitle} Session
            </button>
          </div>
        </div>

        {/* Core Topics */}
        <EditorialCard
          indexLabel="01 / CURRICULUM"
          title="Core Subjects & Focus Areas"
          accentColor={meta.accent}
          className="mb-6"
        >
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="flex flex-wrap gap-2"
          >
            {topics.map((topic, idx) => (
              <motion.button
                key={topic}
                variants={gridTile}
                type="button"
                onClick={() =>
                  launchPrompt(`Teach me ${topic} from fundamentals to advanced depth with practical examples.`)
                }
                className="border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-hover)]"
              >
                <span className="mr-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {topic}
              </motion.button>
            ))}
          </motion.div>
        </EditorialCard>

        {/* Guided Scenarios */}
        <EditorialCard
          indexLabel="02 / GUIDED SCENARIOS"
          title="Structured Practice & Workflows"
          accentColor="var(--accent-yellow)"
          className="mb-6"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {meta.starterPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => launchPrompt(p)}
                className="group flex flex-col justify-between border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 text-left transition-colors hover:border-[var(--text-primary)]"
              >
                <div>
                  <span className="font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                    SCENARIO 0{idx + 1}
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">{p}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  Launch <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </EditorialCard>

        {/* Recent Mode Conversations */}
        <EditorialCard
          indexLabel="03 / HISTORY"
          title={`Recent ${meta.shortTitle} Sessions`}
          accentColor="var(--accent-green)"
        >
          <div className="space-y-2">
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/app/chat/${c.id}`)}
                className="flex w-full items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-left transition-colors hover:border-[var(--text-primary)]"
              >
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{c.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    {c.modelId} • {new Date(c.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
              </button>
            ))}
            {conversations.length === 0 && (
              <div className="border border-dashed border-[var(--border-strong)] p-6 text-center font-mono text-xs text-[var(--text-secondary)]">
                No {meta.shortTitle} sessions yet. Select any topic or scenario above.
              </div>
            )}
          </div>
        </EditorialCard>
      </div>
    </div>
  );
}
