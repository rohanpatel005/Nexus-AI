import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Cpu,
  FileUp,
  GraduationCap,
  Layers,
  MessageSquarePlus,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from 'recharts';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { cardHover, fadeInUp, staggerContainer } from '@/animations/variants';
import {
  LEARNING_MODES,
  type AnalyticsActivityPoint,
  type AnalyticsOverview,
  type Conversation,
  type LearningMode,
} from '@/types';

const MODE_ICONS: Record<LearningMode, React.ComponentType<{ className?: string }>> = {
  gate_tutor: GraduationCap,
  ai_research: Cpu,
  fde_mentor: Briefcase,
  software_dev: Terminal,
  system_design: Layers,
  general: Sparkles,
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { setActiveLearningMode } = useUIStore();

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations', ''],
    queryFn: async () => {
      const res = await api.get('/conversations', { params: { limit: 6 } });
      return res.data.conversations || [];
    },
  });

  const { data: overview } = useQuery<AnalyticsOverview>({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      const res = await api.get('/analytics/overview');
      return res.data;
    },
  });

  const { data: activity = [] } = useQuery<AnalyticsActivityPoint[]>({
    queryKey: ['analytics-activity'],
    queryFn: async () => {
      const res = await api.get('/analytics/activity');
      return res.data.activity || [];
    },
  });

  const openMode = (mode: LearningMode, route: string) => {
    setActiveLearningMode(mode);
    if (mode === 'general') {
      navigate('/app/chat/new');
    } else {
      navigate(route);
    }
  };

  return (
    <div className="relative h-full w-full overflow-y-auto nexus-grid-bg">
      {/* Subtle ambient glow behind welcome heading */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full blur-3xl opacity-15"
        style={{
          background:
            'radial-gradient(ellipse at center, var(--accent-primary) 0%, var(--accent-secondary) 45%, transparent 75%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Heading */}
        <motion.section
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="mb-8 max-w-3xl"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#42D6C5]" />
            Personal Intelligence & Learning Workspace
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Your intelligence. Your learning. Your next breakthrough.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            One workspace to explore technology, master computer science, and build the future.
          </p>
        </motion.section>

        {/* Six Primary Mode Cards */}
        <motion.section
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mb-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {LEARNING_MODES.map((mode) => {
            const Icon = MODE_ICONS[mode.id];
            return (
              <motion.button
                key={mode.id}
                variants={fadeInUp}
                whileHover={cardHover}
                type="button"
                onClick={() => openMode(mode.id, mode.route)}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                      style={{ color: mode.accent }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--text-secondary)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{mode.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {mode.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </motion.section>

        {/* Quick Actions */}
        <section className="mb-8">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Quick Actions
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveLearningMode('general');
                navigate('/app/chat/new');
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#8B7CFF]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-[#8B7CFF]" />
              Start a new chat
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/chat/new?upload=1')}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#42D6C5]"
            >
              <FileUp className="h-3.5 w-3.5 text-[#42D6C5]" />
              Upload a PDF
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/ai-research')}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#42D6C5]"
            >
              <Compass className="h-3.5 w-3.5 text-[#42D6C5]" />
              Research an AI topic
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveLearningMode('gate_tutor');
                navigate('/app/chat/new?prompt=' + encodeURIComponent('Give me a challenging GATE CS numerical or MCQ problem with step-by-step solution.'));
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#8B7CFF]"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#8B7CFF]" />
              Solve a GATE question
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveLearningMode('software_dev');
                navigate('/app/chat/new?prompt=' + encodeURIComponent('I want to paste a code snippet for a line-by-line explanation and bug review.'));
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#F59E0B]"
            >
              <Code2 className="h-3.5 w-3.5 text-amber-400" />
              Explain a code snippet
            </button>
          </div>
        </section>

        {/* Bottom Grid: Continue Learning + Learning Activity */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Continue Learning */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Continue Learning
              </h3>
              <button
                type="button"
                onClick={() => navigate('/app/library')}
                className="inline-flex items-center gap-1 text-[11px] text-[#8B7CFF] hover:underline"
              >
                <BookOpen className="h-3 w-3" /> Library
              </button>
            </div>
            <div className="space-y-2">
              {conversations.slice(0, 5).map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => navigate(`/app/chat/${conv.id}`)}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-left transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {conv.title}
                    </div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                      {conv.learningMode.replace('_', ' ')} • {conv.modelId}
                    </div>
                  </div>
                  <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                </button>
              ))}
              {conversations.length === 0 && (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
                  No recent sessions yet. Pick a learning mode above to begin.
                </div>
              )}
            </div>
          </section>

          {/* Your Learning Activity */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Your Learning Activity
              </h3>
              <button
                type="button"
                onClick={() => navigate('/app/analytics')}
                className="text-[11px] text-[#42D6C5] hover:underline"
              >
                Full analytics →
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">Conversations</div>
                <div className="mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
                  {overview?.totalConversations ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">Questions</div>
                <div className="mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
                  {overview?.totalQuestions ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">Sessions</div>
                <div className="mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
                  {overview?.totalSessions ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">Topics</div>
                <div className="mt-0.5 text-lg font-semibold text-[var(--text-primary)]">
                  {overview?.topicsExplored ?? 0}
                </div>
              </div>
            </div>

            <div className="h-36 w-full">
              {activity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activity}>
                    <defs>
                      <linearGradient id="nexusArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B7CFF" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#8B7CFF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#9299AA', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151B26',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="questions"
                      stroke="#8B7CFF"
                      strokeWidth={2}
                      fill="url(#nexusArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  Activity chart will populate as you ask questions.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
