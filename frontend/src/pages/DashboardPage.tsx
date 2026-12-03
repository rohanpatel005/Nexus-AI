import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Briefcase,
  Compass,
  Cpu,
  GraduationCap,
  Layers,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { clipReveal, staggerContainer } from '@/animations/variants';
import { WorkspaceTile } from '@/components/bauhaus/WorkspaceTile';
import { EditorialCard } from '@/components/bauhaus/EditorialCard';
import { GeometricProgress } from '@/components/bauhaus/GeometricProgress';
import {
  LEARNING_MODES,
  type AnalyticsActivityPoint,
  type AnalyticsOverview,
  type Conversation,
  type LearningMode,
  type ResearchResult,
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
  const [quickPrompt, setQuickPrompt] = useState('');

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

  const { data: savedResearch = [] } = useQuery<ResearchResult[]>({
    queryKey: ['research-saved'],
    queryFn: async () => {
      const res = await api.get('/research/saved');
      return res.data.articles || [];
    },
  });

  const openMode = (mode: LearningMode, route: string) => {
    setActiveLearningMode(mode);
    navigate(mode === 'general' ? '/app/chat/new' : route);
  };

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setActiveLearningMode('general');
    navigate(`/app/chat/new?prompt=${encodeURIComponent(quickPrompt.trim())}`);
  };

  const modeCoveragePct = Math.min(100, Math.round(((overview?.topicsExplored ?? 0) / 6) * 100));

  return (
    <div className="relative h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Editorial Hero */}
        <section className="mb-8 border-b border-[var(--border-strong)] pb-8">
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="mb-3 inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-primary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                NEXUS AI — WORKSPACE 01
              </div>
              <motion.h1
                variants={clipReveal}
                initial="hidden"
                animate="visible"
                className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl"
              >
                INTELLIGENCE, IN MOTION.
              </motion.h1>
              <p className="mt-3 max-w-2xl font-serif-editorial text-base italic text-[var(--text-secondary)]">
                Form follows function. Intelligence follows structure. Your personal workspace for
                GATE CS, AI engineering, system architecture, and research.
              </p>
            </div>

            <div className="flex items-center justify-start gap-5 lg:col-span-4 lg:justify-end">
              <GeometricProgress
                value={modeCoveragePct}
                size={68}
                strokeWidth={5}
                label="Modes Active"
                color="var(--accent-primary)"
              />
              <div className="border-l border-[var(--border-subtle)] pl-4 font-mono text-xs">
                <div className="text-[var(--text-secondary)]">STREAK</div>
                <div className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                  {overview?.currentStreakDays ?? 0}D
                </div>
              </div>
            </div>
          </div>

          {/* Primary AI Conversation Input */}
          <form onSubmit={handleQuickAsk} className="mt-6 flex border border-[var(--border-strong)] bg-[var(--bg-secondary)]">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask a technical question, paste code, or start a GATE / System Design session..."
              className="flex-1 bg-transparent px-4 py-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none"
            />
            <button
              type="submit"
              disabled={!quickPrompt.trim()}
              className="flex items-center gap-2 bg-[var(--accent-primary)] px-6 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <span>ASK NEXUS</span>
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* Asymmetric Learning Workspace Grid */}
        <section className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
              01 / LEARNING WORKSPACES
            </h2>
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">6 SPECIALIZED MODES</span>
          </div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-4 md:grid-cols-4"
          >
            {LEARNING_MODES.map((mode, idx) => {
              const Icon = MODE_ICONS[mode.id];
              return (
                <WorkspaceTile
                  key={mode.id}
                  number={`0${idx + 1}`}
                  title={mode.title}
                  description={mode.description}
                  accent={mode.accent}
                  icon={<Icon className="h-4 w-4" />}
                  featured={idx === 0 || idx === 1}
                  onClick={() => openMode(mode.id, mode.route)}
                />
              );
            })}
          </motion.div>
        </section>

        {/* Asymmetric Bottom Editorial Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Continue Learning / Recent Conversations */}
          <EditorialCard
            indexLabel="02 / RECENT SESSIONS"
            title="Continue Learning"
            accentColor="var(--accent-yellow)"
            className="lg:col-span-5"
            action={
              <button
                type="button"
                onClick={() => navigate('/app/library')}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)] hover:underline"
              >
                <BookOpen className="h-3 w-3" /> Library
              </button>
            }
          >
            <div className="space-y-2">
              {conversations.slice(0, 5).map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => navigate(`/app/chat/${conv.id}`)}
                  className="flex w-full items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-left transition-colors hover:border-[var(--text-primary)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {conv.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                      {conv.learningMode.replace('_', ' ')} • {conv.modelId}
                    </div>
                  </div>
                  <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                </button>
              ))}
              {conversations.length === 0 && (
                <div className="border border-dashed border-[var(--border-strong)] px-4 py-6 text-center font-mono text-xs text-[var(--text-secondary)]">
                  No recent sessions yet.
                </div>
              )}
            </div>
          </EditorialCard>

          {/* Learning Activity */}
          <EditorialCard
            indexLabel="03 / TELEMETRY"
            title="Your Learning Activity"
            accentColor="var(--accent-green)"
            className="lg:col-span-7"
            action={
              <button
                type="button"
                onClick={() => navigate('/app/analytics')}
                className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-green)] hover:underline"
              >
                Full Report →
              </button>
            }
          >
            <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: 'CONVERSATIONS', value: overview?.totalConversations ?? 0 },
                { label: 'QUESTIONS', value: overview?.totalQuestions ?? 0 },
                { label: 'SESSIONS', value: overview?.totalSessions ?? 0 },
                { label: 'NOTES', value: overview?.savedNotes ?? 0 },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5"
                >
                  <div className="font-mono text-[10px] text-[var(--text-secondary)]">{stat.label}</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[var(--text-primary)]">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="h-36 w-full">
              {activity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity}>
                    <XAxis
                      dataKey="date"
                      tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 0,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="questions" fill="var(--accent-primary)" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center border border-dashed border-[var(--border-strong)] font-mono text-xs text-[var(--text-secondary)]">
                  Activity chart populates as you study.
                </div>
              )}
            </div>
          </EditorialCard>

          {/* Research Highlights */}
          <EditorialCard
            indexLabel="04 / RESEARCH DISPATCH"
            title="Research Highlights"
            accentColor="var(--accent-primary)"
            className="lg:col-span-12"
            action={
              <button
                type="button"
                onClick={() => navigate('/app/ai-research')}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)] hover:underline"
              >
                <Compass className="h-3 w-3" /> Open Research Hub
              </button>
            }
          >
            {savedResearch.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {savedResearch.slice(0, 3).map((art, idx) => (
                  <a
                    key={art.id || idx}
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5 transition-colors hover:border-[var(--text-primary)]"
                  >
                    <div className="font-mono text-[10px] uppercase text-[var(--accent-primary)]">
                      {art.source} {art.publishedAt ? `• ${art.publishedAt}` : ''}
                    </div>
                    <h3 className="mt-1 font-display text-xs font-bold text-[var(--text-primary)]">
                      {art.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                      {art.summary}
                    </p>
                  </a>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-[var(--border-strong)] p-4">
                <p className="text-xs text-[var(--text-secondary)]">
                  No saved papers yet. Search arXiv, GitHub, and technical dispatches in the AI Research Hub.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app/ai-research')}
                  className="bg-[var(--text-primary)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase text-[var(--bg-primary)]"
                >
                  Explore Research →
                </button>
              </div>
            )}
          </EditorialCard>
        </div>
      </div>
    </div>
  );
}
