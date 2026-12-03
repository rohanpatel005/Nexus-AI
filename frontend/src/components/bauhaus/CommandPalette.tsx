import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Command, Search, ArrowRight } from 'lucide-react';
import { LEARNING_MODES } from '@/types';
import { useUIStore } from '@/stores/useUIStore';

const NAV_COMMANDS = [
  { label: 'Home Dashboard', to: '/app', category: 'Workspace' },
  { label: 'New Chat Session', to: '/app/chat/new', category: 'Action' },
  { label: 'AI Research Hub', to: '/app/ai-research', category: 'Workspace' },
  { label: 'Knowledge Library', to: '/app/library', category: 'Workspace' },
  { label: 'Study Progress & Analytics', to: '/app/analytics', category: 'Workspace' },
  { label: 'Settings & API Providers', to: '/app/settings', category: 'System' },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { setActiveLearningMode, toggleTheme } = useUIStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allItems = [
    ...NAV_COMMANDS.map((c) => ({
      ...c,
      action: () => navigate(c.to),
    })),
    ...LEARNING_MODES.map((m) => ({
      label: `Mode: ${m.title}`,
      category: 'Learning Mode',
      action: () => {
        setActiveLearningMode(m.id);
        navigate(m.id === 'general' ? '/app/chat/new' : m.route);
      },
    })),
    {
      label: 'Toggle Light / Dark Theme',
      category: 'System',
      action: () => toggleTheme(),
    },
  ];

  const filtered = allItems.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-24 px-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-lg border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl"
          >
            <div className="h-[3px] w-full bg-[var(--accent-primary)]" />
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--text-secondary)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to workspace, learning mode, or action..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none"
              />
              <kbd className="border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                ESC
              </kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {filtered.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    item.action();
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <div className="flex items-center gap-2.5">
                    <Command className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                      {item.category}
                    </span>
                    <ArrowRight className="h-3 w-3 text-[var(--text-secondary)]" />
                  </div>
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="px-3 py-6 text-center text-xs text-[var(--text-secondary)]">
                  No matching commands.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
