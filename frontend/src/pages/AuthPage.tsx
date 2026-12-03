import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { NexusLogo } from '@/components/ui/NexusLogo';
import { fadeInUp } from '@/animations/variants';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const addToast = useUIStore((s) => s.addToast);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'signup' ? '/auth/signup' : '/auth/login';
      const payload =
        mode === 'signup'
          ? { displayName: displayName.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await api.post(endpoint, payload);
      setAuth(res.data.user, res.data.accessToken, res.data.preferences);
      if (res.data.preferences?.defaultProvider && res.data.preferences?.defaultModel) {
        useUIStore
          .getState()
          .setSelectedModel(res.data.preferences.defaultProvider, res.data.preferences.defaultModel);
      }
      addToast('success', mode === 'signup' ? 'Welcome to NEXUS AI' : 'Signed in');
      navigate('/app');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Authentication failed. Please check your credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 nexus-grid-bg">
      <div
        className="pointer-events-none absolute top-1/4 h-72 w-72 rounded-full blur-3xl opacity-15"
        style={{
          background: 'radial-gradient(circle, var(--accent-primary) 0%, transparent 70%)',
        }}
      />

      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        className="relative w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-7 shadow-2xl"
      >
        <div className="mb-6 flex items-center gap-3">
          <NexusLogo size={32} animated />
          <div>
            <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {mode === 'signup' ? 'Create your NEXUS AI workspace' : 'Sign in to NEXUS AI'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Personal AI Learning & Intelligence Platform
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Display Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ronny"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[#8B7CFF]"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[#8B7CFF]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[#8B7CFF]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2.5 text-sm font-medium text-white transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>{mode === 'signup' ? 'Create Workspace' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          {mode === 'signup' ? (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-[#8B7CFF] hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to NEXUS AI?{' '}
              <Link to="/signup" className="font-medium text-[#8B7CFF] hover:underline">
                Create an account
              </Link>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
