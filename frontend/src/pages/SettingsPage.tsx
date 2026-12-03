import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Key, Loader2, ShieldAlert, Sliders, Trash2, XCircle } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { EditorialCard } from '@/components/bauhaus/EditorialCard';
import { LEARNING_MODES, type AIProviderName, type LearningMode, type ProviderStatus, type UserPreference } from '@/types';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { user, preferences, setPreferences, logout } = useAuthStore();
  const { setTheme, setReducedMotion, addToast } = useUIStore();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [prefs, setPrefs] = useState<Partial<UserPreference>>({});
  const [geminiKey, setGeminiKey] = useState('');
  const [openrouterKey, setOpenrouterKey] = useState('');
  const [testingProvider, setTestingProvider] = useState<AIProviderName | null>(null);

  const { data: serverPrefs } = useQuery<UserPreference>({
    queryKey: ['user-preferences'],
    queryFn: async () => (await api.get('/settings/preferences')).data.preferences,
  });

  const { data: providers = [] } = useQuery<ProviderStatus[]>({
    queryKey: ['ai-providers'],
    queryFn: async () => (await api.get('/ai/providers')).data.providers || [],
  });

  useEffect(() => {
    if (serverPrefs) {
      setPrefs(serverPrefs);
      setPreferences(serverPrefs);
    } else if (preferences) {
      setPrefs(preferences);
    }
  }, [serverPrefs, preferences, setPreferences]);

  const savePrefsMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch('/settings/preferences', {
        displayName: displayName.trim() || undefined,
        ...prefs,
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.preferences) {
        setPreferences(data.preferences);
        setTheme(data.preferences.theme);
        setReducedMotion(data.preferences.reducedMotion);
      }
      queryClient.invalidateQueries({ queryKey: ['user-preferences'] });
      addToast('success', 'Settings saved');
    },
  });

  const saveKeyMutation = useMutation({
    mutationFn: async ({ provider, apiKey }: { provider: AIProviderName; apiKey: string }) => {
      await api.post('/settings/api-keys', { provider, apiKey });
    },
    onSuccess: (_, vars) => {
      if (vars.provider === 'gemini') setGeminiKey('');
      if (vars.provider === 'openrouter') setOpenrouterKey('');
      queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
      queryClient.invalidateQueries({ queryKey: ['ai-models'] });
      addToast('success', `${vars.provider.toUpperCase()} API key encrypted & saved`);
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to save key';
      addToast('error', msg);
    },
  });

  const testProvider = async (provider: AIProviderName) => {
    setTestingProvider(provider);
    try {
      const res = await api.post('/ai/test-provider', { provider });
      if (res.data.ok) {
        addToast('success', `${provider.toUpperCase()} connection verified`);
      } else {
        addToast('error', res.data.message || `${provider} check failed`);
      }
      queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Connectivity test failed';
      addToast('error', msg);
    } finally {
      setTestingProvider(null);
    }
  };

  const handleExport = async () => {
    const res = await api.get('/settings/export');
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-ai-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Exported workspace data');
  };

  const handleClearDocs = async () => {
    if (!window.confirm('Delete all uploaded documents?')) return;
    await api.delete('/settings/documents');
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    addToast('info', 'All uploaded documents cleared');
  };

  const handleDeleteConversations = async () => {
    if (!window.confirm('Delete all conversations permanently?')) return;
    await api.delete('/settings/conversations');
    queryClient.invalidateQueries({ queryKey: ['conversations'] });
    addToast('info', 'All conversations deleted');
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and all data? This cannot be undone.')) return;
    await api.delete('/settings/account');
    logout();
  };

  const getStatus = (p: AIProviderName) => providers.find((x) => x.provider === p);

  return (
    <div className="h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--border-strong)] pb-6">
          <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
            <Sliders className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            SYSTEM CONFIGURATION
          </div>
          <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Settings & Personalization
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure appearance, AI providers, default models, and data controls.
          </p>
        </div>

        {/* 01 General & Appearance */}
        <EditorialCard
          indexLabel="01 / PREFERENCES"
          title="General & Appearance"
          accentColor="var(--accent-primary)"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Display Name
              </label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Theme
              </label>
              <select
                value={prefs.theme || 'light'}
                onChange={(e) => setPrefs((p) => ({ ...p, theme: e.target.value as 'dark' | 'light' }))}
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                <option value="light">Warm Ivory (Bauhaus Light)</option>
                <option value="dark">Bauhaus Dark (#22211F)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Default Learning Mode
              </label>
              <select
                value={prefs.defaultLearningMode || 'general'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultLearningMode: e.target.value as LearningMode }))
                }
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                {LEARNING_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Response Style
              </label>
              <select
                value={prefs.responseStyle || 'balanced'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    responseStyle: e.target.value as UserPreference['responseStyle'],
                  }))
                }
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                <option value="balanced">Balanced</option>
                <option value="concise">Concise</option>
                <option value="detailed">Detailed</option>
                <option value="socratic">Socratic Mentor</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(prefs.autoFallback ?? true)}
                onChange={(e) => setPrefs((p) => ({ ...p, autoFallback: e.target.checked }))}
                className="accent-[var(--accent-primary)]"
              />
              Enable automatic free-tier fallback on rate limit / outage
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(prefs.reducedMotion)}
                onChange={(e) => setPrefs((p) => ({ ...p, reducedMotion: e.target.checked }))}
                className="accent-[var(--accent-primary)]"
              />
              Reduced motion
            </label>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={savePrefsMutation.isPending}
              onClick={() => savePrefsMutation.mutate()}
              className="bg-[var(--accent-primary)] px-5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED] hover:opacity-90"
            >
              Save Preferences
            </button>
          </div>
        </EditorialCard>

        {/* 02 AI Provider Configuration */}
        <EditorialCard
          indexLabel="02 / API CREDENTIALS"
          title="AI Provider Configuration"
          subtitle="Keys are AES-256-GCM encrypted at rest on the backend and never returned to the browser."
          accentColor="var(--accent-yellow)"
        >
          <div className="space-y-4">
            {/* Gemini */}
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                    <Key className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Google Gemini API
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                    Free-tier verified: gemini-3.8-flash, gemini-3.5-flash-lite
                  </div>
                </div>
                {getStatus('gemini')?.configured ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[var(--accent-green)]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured ({getStatus('gemini')?.source})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--accent-primary)]">
                    <XCircle className="h-3.5 w-3.5" /> Not configured
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Enter Gemini API key"
                  className="min-w-[200px] flex-1 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  disabled={!geminiKey.trim() || saveKeyMutation.isPending}
                  onClick={() => saveKeyMutation.mutate({ provider: 'gemini', apiKey: geminiKey.trim() })}
                  className="bg-[var(--accent-primary)] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#F8F5ED] disabled:opacity-40"
                >
                  Save Key
                </button>
                <button
                  type="button"
                  disabled={testingProvider === 'gemini'}
                  onClick={() => testProvider('gemini')}
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {testingProvider === 'gemini' && <Loader2 className="h-3 w-3 animate-spin" />}
                  Test
                </button>
              </div>
            </div>

            {/* OpenRouter */}
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                    <Key className="h-3.5 w-3.5 text-[var(--accent-yellow)]" />
                    OpenRouter API
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                    Free-tier: nvidia/nemotron-3-ultra-550b-a55b:free & openrouter/free
                  </div>
                </div>
                {getStatus('openrouter')?.configured ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[var(--accent-green)]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured ({getStatus('openrouter')?.source})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--accent-primary)]">
                    <XCircle className="h-3.5 w-3.5" /> Not configured
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  value={openrouterKey}
                  onChange={(e) => setOpenrouterKey(e.target.value)}
                  placeholder="Enter OpenRouter API key"
                  className="min-w-[200px] flex-1 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  disabled={!openrouterKey.trim() || saveKeyMutation.isPending}
                  onClick={() =>
                    saveKeyMutation.mutate({ provider: 'openrouter', apiKey: openrouterKey.trim() })
                  }
                  className="bg-[var(--accent-primary)] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#F8F5ED] disabled:opacity-40"
                >
                  Save Key
                </button>
                <button
                  type="button"
                  disabled={testingProvider === 'openrouter'}
                  onClick={() => testProvider('openrouter')}
                  className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {testingProvider === 'openrouter' && <Loader2 className="h-3 w-3 animate-spin" />}
                  Test
                </button>
              </div>
            </div>
          </div>
        </EditorialCard>

        {/* 03 Data & Privacy */}
        <EditorialCard
          indexLabel="03 / DATA GOVERNANCE"
          title="Data & Privacy"
          accentColor="var(--accent-green)"
        >
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" /> Export Data
            </button>
            <button
              type="button"
              onClick={handleClearDocs}
              className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--accent-yellow)]"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Documents
            </button>
            <button
              type="button"
              onClick={handleDeleteConversations}
              className="inline-flex items-center gap-1.5 border border-[var(--accent-primary)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-xs text-[var(--accent-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Conversations
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-3.5 py-2 font-mono text-xs font-semibold text-[#F8F5ED]"
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Delete Account
            </button>
          </div>
        </EditorialCard>
      </div>
    </div>
  );
}
