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
import { EditorialCard } from '@/components/bauhaus/EditorialCard';
import { GeometricProgress } from '@/components/bauhaus/GeometricProgress';
import type {
  AnalyticsActivityPoint,
  AnalyticsOverview,
  AnalyticsSubjectDistribution,
} from '@/types';

const BAUHAUS_COLORS = ['#D43C2F', '#E3B83E', '#46634F', '#282725', '#A7A49B', '#E15A49'];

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
  const modePct = Math.min(100, Math.round(((overview?.topicsExplored ?? 0) / 6) * 100));

  return (
    <div className="h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-strong)] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
              <BarChart3 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              LEARNING TELEMETRY
            </div>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Study Progress & Analytics
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Measured metrics computed strictly from persisted PostgreSQL events.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <GeometricProgress value={modePct} size={56} label="Coverage" color="var(--accent-green)" />
            <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs font-bold text-[var(--text-primary)]">
              <Flame className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{overview?.currentStreakDays ?? 0} DAY STREAK</span>
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'CONVERSATIONS', value: overview?.totalConversations ?? 0 },
            { label: 'QUESTIONS ASKED', value: overview?.totalQuestions ?? 0 },
            { label: 'SESSIONS', value: overview?.totalSessions ?? 0 },
            { label: 'MODES EXPLORED', value: overview?.topicsExplored ?? 0 },
            { label: 'SAVED NOTES', value: overview?.savedNotes ?? 0 },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-4"
            >
              <div className="font-mono text-[10px] text-[var(--text-secondary)]">{kpi.label}</div>
              <div className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard
            indexLabel="01 / WEEKLY CADENCE"
            title="Questions & Sessions"
            accentColor="var(--accent-primary)"
            className="lg:col-span-7"
          >
            <div className="h-64">
              {activity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity}>
                    <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 0,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="questions" name="Questions" fill="var(--accent-primary)" />
                    <Bar dataKey="sessions" name="Sessions" fill="var(--accent-green)" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-xs text-[var(--text-secondary)]">
                  No recorded activity yet.
                </div>
              )}
            </div>
          </EditorialCard>

          <EditorialCard
            indexLabel="02 / DISTRIBUTION"
            title="Learning Mode Split"
            accentColor="var(--accent-yellow)"
            className="lg:col-span-5"
          >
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
                      paddingAngle={2}
                    >
                      {distribution.map((_, idx) => (
                        <Cell key={idx} fill={BAUHAUS_COLORS[idx % BAUHAUS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 0,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-xs text-[var(--text-secondary)]">
                  Start conversations across modes to see distribution.
                </div>
              )}
            </div>
          </EditorialCard>
        </div>

        {subjects.length > 0 && (
          <EditorialCard
            indexLabel="03 / CURRICULUM MASTERY"
            title="Tracked Subjects"
            accentColor="var(--accent-green)"
            className="mb-6"
          >
            <div className="space-y-3">
              {subjects.map((s, idx) => (
                <div key={idx}>
                  <div className="mb-1 flex justify-between font-mono text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {s.subject} — {s.topic}
                    </span>
                    <span className="text-[var(--text-secondary)]">{s.masteryLevel}%</span>
                  </div>
                  <div className="h-2 w-full bg-[var(--bg-primary)]">
                    <div
                      className="h-full bg-[var(--accent-primary)]"
                      style={{ width: `${s.masteryLevel}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </EditorialCard>
        )}

        {/* Methodology */}
        <div className="flex items-start gap-2.5 border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-4 text-xs text-[var(--text-secondary)]">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-green)]" />
          <p>
            {overview?.methodologyNote ||
              'Metrics are derived strictly from persisted PostgreSQL conversation, message, learning activity, and knowledge note records.'}
          </p>
        </div>
      </div>
    </div>
  );
}
