import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Key, Loader2, ShieldAlert, Sliders, Trash2, XCircle } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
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
    <div className="h-full w-full overflow-y-auto nexus-grid-bg">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            <Sliders className="h-5 w-5 text-[#8B7CFF]" />
            Settings & Personalization
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure your workspace appearance, AI providers, default models, and data controls.
          </p>
        </div>

        {/* General & Appearance */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            General & Appearance
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Display Name</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[#8B7CFF]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Theme</label>
              <select
                value={prefs.theme || 'dark'}
                onChange={(e) => setPrefs((p) => ({ ...p, theme: e.target.value as 'dark' | 'light' }))}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                <option value="dark">Dark (Default)</option>
                <option value="light">Light</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Default Learning Mode</label>
              <select
                value={prefs.defaultLearningMode || 'general'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultLearningMode: e.target.value as LearningMode }))
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                {LEARNING_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Response Style</label>
              <select
                value={prefs.responseStyle || 'balanced'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    responseStyle: e.target.value as UserPreference['responseStyle'],
                  }))
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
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
                className="accent-[#8B7CFF]"
              />
              Enable automatic free-tier fallback on rate limit / outage
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(prefs.reducedMotion)}
                onChange={(e) => setPrefs((p) => ({ ...p, reducedMotion: e.target.checked }))}
                className="accent-[#8B7CFF]"
              />
              Reduced motion
            </label>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={savePrefsMutation.isPending}
              onClick={() => savePrefsMutation.mutate()}
              className="rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Save Preferences
            </button>
          </div>
        </section>

        {/* AI Provider API Keys */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
          <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Key className="h-3.5 w-3.5 text-[#42D6C5]" />
            AI Provider Configuration
          </h2>
          <p className="mb-4 text-xs text-[var(--text-secondary)]">
            Keys are AES-256-GCM encrypted at rest on the backend and never returned to the browser.
          </p>

          <div className="space-y-4">
            {/* Gemini */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Google Gemini API (Primary)
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Free-tier verified: gemini-3.8-flash, gemini-3.5-flash-lite
                  </div>
                </div>
                {getStatus('gemini')?.configured ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#42D6C5]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured ({getStatus('gemini')?.source})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                    <XCircle className="h-3.5 w-3.5" /> Not configured
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Enter Gemini API key (AIza...)"
                  className="min-w-[200px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[#8B7CFF]"
                />
                <button
                  type="button"
                  disabled={!geminiKey.trim() || saveKeyMutation.isPending}
                  onClick={() => saveKeyMutation.mutate({ provider: 'gemini', apiKey: geminiKey.trim() })}
                  className="rounded-lg bg-[#8B7CFF] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                  Save Key
                </button>
                <button
                  type="button"
                  disabled={testingProvider === 'gemini'}
                  onClick={() => testProvider('gemini')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {testingProvider === 'gemini' && <Loader2 className="h-3 w-3 animate-spin" />}
                  Test Connection
                </button>
              </div>
            </div>

            {/* OpenRouter */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    OpenRouter API (Secondary / Fallback)
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Free-tier router: openrouter/free & verified :free endpoints
                  </div>
                </div>
                {getStatus('openrouter')?.configured ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#42D6C5]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured ({getStatus('openrouter')?.source})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                    <XCircle className="h-3.5 w-3.5" /> Not configured
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  value={openrouterKey}
                  onChange={(e) => setOpenrouterKey(e.target.value)}
                  placeholder="Enter OpenRouter API key (sk-or-...)"
                  className="min-w-[200px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[#8B7CFF]"
                />
                <button
                  type="button"
                  disabled={!openrouterKey.trim() || saveKeyMutation.isPending}
                  onClick={() =>
                    saveKeyMutation.mutate({ provider: 'openrouter', apiKey: openrouterKey.trim() })
                  }
                  className="rounded-lg bg-[#8B7CFF] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                  Save Key
                </button>
                <button
                  type="button"
                  disabled={testingProvider === 'openrouter'}
                  onClick={() => testProvider('openrouter')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {testingProvider === 'openrouter' && <Loader2 className="h-3 w-3 animate-spin" />}
                  Test Connection
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Data & Privacy */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5">
          <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
            Data & Privacy
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <Download className="h-3.5 w-3.5" /> Export Conversations & Notes
            </button>
            <button
              type="button"
              onClick={handleClearDocs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-amber-300 hover:border-amber-400/40"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Uploaded Documents
            </button>
            <button
              type="button"
              onClick={handleDeleteConversations}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-rose-300 hover:border-rose-500/40"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete All Conversations
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Account
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
