import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { NexusLogo } from '@/components/ui/NexusLogo';
import { clipReveal, directionalPage } from '@/animations/variants';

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
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-10 bauhaus-grid-bg">
      <motion.div
        variants={directionalPage}
        initial="hidden"
        animate="visible"
        className="grid w-full max-w-4xl grid-cols-1 border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl md:grid-cols-12"
      >
        {/* Left Bauhaus Manifesto Panel */}
        <div className="flex flex-col justify-between border-b border-[var(--border-strong)] bg-[var(--bg-sidebar)] p-8 md:col-span-5 md:border-b-0 md:border-r">
          <div>
            <div className="flex items-center gap-3">
              <NexusLogo size={36} animated />
              <span className="font-display text-sm font-bold tracking-[0.2em] text-[var(--text-primary)]">
                NEXUS AI
              </span>
            </div>

            <motion.h1
              variants={clipReveal}
              initial="hidden"
              animate="visible"
              className="mt-10 font-display text-3xl font-bold leading-[1.08] tracking-tight text-[var(--text-primary)]"
            >
              INTELLIGENCE,
              <br />
              IN MOTION.
            </motion.h1>
            <p className="mt-4 font-serif-editorial text-sm italic text-[var(--text-secondary)]">
              "Form follows function. Intelligence follows structure."
            </p>
          </div>

          {/* Functional Geometric Composition */}
          <div className="mt-10 flex items-end gap-3 pt-6">
            <div className="h-10 w-10 rounded-full bg-[var(--accent-primary)]" />
            <div className="h-10 w-10 bg-[var(--accent-yellow)]" />
            <div className="h-10 w-16 bg-[var(--accent-green)]" />
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 md:col-span-7">
          <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              {mode === 'signup' ? '01 / WORKSPACE INITIALIZATION' : '01 / SESSION AUTHENTICATION'}
            </span>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {mode === 'signup' ? 'Create your NEXUS AI workspace' : 'Sign in to NEXUS AI'}
            </h2>
          </div>

          {error && (
            <div className="mb-4 border border-[var(--accent-primary)] border-l-4 bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs text-[var(--accent-primary)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Ronny"
                  className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-primary)]"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#F8F5ED] transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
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

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
            {mode === 'signup' ? (
              <>
                Already have a workspace?{' '}
                <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to NEXUS AI?{' '}
                <Link to="/signup" className="font-semibold text-[var(--accent-primary)] hover:underline">
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
