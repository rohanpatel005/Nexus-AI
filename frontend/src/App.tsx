import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';

const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ChatPage = lazy(() => import('@/pages/ChatPage').then((m) => ({ default: m.ChatPage })));
const ModeWorkspacePage = lazy(() =>
  import('@/pages/ModeWorkspacePage').then((m) => ({ default: m.ModeWorkspacePage }))
);
const AIResearchPage = lazy(() =>
  import('@/pages/AIResearchPage').then((m) => ({ default: m.AIResearchPage }))
);
const LibraryPage = lazy(() =>
  import('@/pages/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isInitialized } = useAuthStore();
  if (!isInitialized) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PageFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#8B7CFF] border-t-transparent" />
    </div>
  );
}

export function App() {
  const { setAuth, setInitialized, logout } = useAuthStore();
  const { theme, setTheme, reducedMotion, setSelectedModel } = useUIStore();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    setTheme(theme);
  }, [theme, setTheme]);

  useEffect(() => {
    let mounted = true;
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('nexus_access_token');
        if (token) {
          const res = await api.get('/auth/me');
          if (mounted) {
            setAuth(res.data.user, token, res.data.preferences);
            if (res.data.preferences?.theme) {
              setTheme(res.data.preferences.theme);
            }
            if (res.data.preferences?.defaultProvider && res.data.preferences?.defaultModel) {
              setSelectedModel(
                res.data.preferences.defaultProvider,
                res.data.preferences.defaultModel
              );
            }
          }
        } else {
          if (mounted) setInitialized(true);
        }
      } catch {
        if (mounted) logout();
      } finally {
        if (mounted) {
          setTimeout(() => setShowSplash(false), 260);
        }
      }
    };
    initAuth();
    return () => {
      mounted = false;
    };
  }, [setAuth, setInitialized, logout, setTheme]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <QueryClientProvider client={queryClient}>
        <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <WorkspaceLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="chat/:conversationId" element={<ChatPage />} />
                <Route
                  path="gate"
                  element={
                    <ModeWorkspacePage
                      mode="gate_tutor"
                      topics={[
                        'Engineering Mathematics',
                        'Discrete Mathematics',
                        'Digital Logic',
                        'COA',
                        'Data Structures',
                        'Algorithms',
                        'Theory of Computation',
                        'Compiler Design',
                        'Operating Systems',
                        'DBMS',
                        'Computer Networks',
                        'General Aptitude',
                      ]}
                    />
                  }
                />
                <Route path="ai-research" element={<AIResearchPage />} />
                <Route
                  path="fde-mentor"
                  element={
                    <ModeWorkspacePage
                      mode="fde_mentor"
                      topics={[
                        'Customer Architecture',
                        'REST APIs & Webhooks',
                        'PostgreSQL Optimization',
                        'Docker & Deployment',
                        'RAG Pipelines',
                        'Agentic Workflows',
                        'Production Debugging',
                        'Data Pipelines',
                      ]}
                    />
                  }
                />
                <Route
                  path="software-development"
                  element={
                    <ModeWorkspacePage
                      mode="software_dev"
                      topics={[
                        'TypeScript & Node.js',
                        'Python Backend',
                        'React & State',
                        'Security Reviews',
                        'Unit & E2E Testing',
                        'Design Patterns',
                        'Performance Profiling',
                      ]}
                    />
                  }
                />
                <Route
                  path="system-design"
                  element={
                    <ModeWorkspacePage
                      mode="system_design"
                      topics={[
                        'Capacity Estimation',
                        'Database Sharding',
                        'Caching Strategies',
                        'Load Balancing',
                        'Message Queues',
                        'Consistency & Consensus',
                        'Observability',
                        'Fault Tolerance',
                      ]}
                    />
                  }
                />
                <Route path="library" element={<LibraryPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="settings/ai-providers" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/app" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <ToastContainer />
        <Analytics />
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
