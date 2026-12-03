import { BarChart3, Flame, HelpCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '@/services/api';
import type {
  AnalyticsActivityPoint,
  AnalyticsOverview,
  AnalyticsSubjectDistribution,
} from '@/types';

const COLORS = ['#8B7CFF', '#42D6C5', '#60A5FA', '#F59E0B', '#EC4899', '#A78BFA'];

export function AnalyticsPage() {
  const { data: overview } = useQuery<AnalyticsOverview>({
    queryKey: ['analytics-overview'],
    queryFn: async () => (await api.get('/analytics/overview')).data,
  });

  const { data: activity = [] } = useQuery<AnalyticsActivityPoint[]>({
    queryKey: ['analytics-activity'],
    queryFn: async () => (await api.get('/analytics/activity')).data.activity || [],
  });

  const { data: progressData } = useQuery<{
    distribution: AnalyticsSubjectDistribution[];
    subjects: Array<{ subject: string; topic: string; masteryLevel: number; questionsSolved: number }>;
  }>({
    queryKey: ['analytics-progress'],
    queryFn: async () => (await api.get('/analytics/progress')).data,
  });

  const distribution = progressData?.distribution || [];
  const subjects = progressData?.subjects || [];

  return (
    <div className="h-full w-full overflow-y-auto nexus-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              <BarChart3 className="h-5 w-5 text-[#8B7CFF]" />
              Study Progress & Analytics
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Real metrics computed from your persisted conversations, sessions, and knowledge notes.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]">
            <Flame className="h-4 w-4 text-amber-400" />
            <span>{overview?.currentStreakDays ?? 0} day streak</span>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Conversations', value: overview?.totalConversations ?? 0 },
            { label: 'Questions Asked', value: overview?.totalQuestions ?? 0 },
            { label: 'Learning Sessions', value: overview?.totalSessions ?? 0 },
            { label: 'Topics Explored', value: overview?.topicsExplored ?? 0 },
            { label: 'Saved Notes', value: overview?.savedNotes ?? 0 },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4"
            >
              <div className="text-xs text-[var(--text-secondary)]">{kpi.label}</div>
              <div className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">{kpi.value}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 lg:col-span-7">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Weekly Learning Activity (Questions & Sessions)
            </h2>
            <div className="h-64">
              {activity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity}>
                    <XAxis dataKey="date" tick={{ fill: '#9299AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#9299AA', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151B26',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="questions" name="Questions" fill="#8B7CFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sessions" name="Sessions" fill="#42D6C5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
                  No recorded activity yet.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 lg:col-span-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Mode Distribution
            </h2>
            <div className="h-64">
              {distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {distribution.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151B26',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
                  Start conversations across modes to see distribution.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subject Progress */}
        {subjects.length > 0 && (
          <div className="mb-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Tracked Subjects & Topics
            </h2>
            <div className="space-y-3">
              {subjects.map((s, idx) => (
                <div key={idx}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {s.subject} — {s.topic}
                    </span>
                    <span className="text-[var(--text-secondary)]">{s.masteryLevel}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
                    <div
                      className="h-full rounded-full bg-[#8B7CFF]"
                      style={{ width: `${s.masteryLevel}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Methodology */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 text-xs text-[var(--text-secondary)]">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#42D6C5]" />
          <p>
            {overview?.methodologyNote ||
              'Metrics are derived strictly from persisted PostgreSQL conversation, message, learning activity, and knowledge note records. Study time is only counted when explicit session events are recorded.'}
          </p>
        </div>
      </div>
    </div>
  );
}
