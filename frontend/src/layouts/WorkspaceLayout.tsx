import { Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, PanelRight, PanelLeft, Sun, X } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { ModelSelector } from '@/components/chat/ModelSelector';
import { useUIStore } from '@/stores/useUIStore';
import { LEARNING_MODES } from '@/types';

export function WorkspaceLayout() {
  const {
    theme,
    toggleTheme,
    sidebarOpen,
    setSidebarOpen,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    rightPanelOpen,
    setRightPanelOpen,
    activeLearningMode,
  } = useUIStore();

  const modeMeta = LEARNING_MODES.find((m) => m.id === activeLearningMode) || LEARNING_MODES[5];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:flex">
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 260, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="h-full overflow-hidden"
            >
              <Sidebar />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 h-full"
            >
              <Sidebar />
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="absolute right-2 top-3 rounded-md p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/85 px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="hidden rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
                title="Expand sidebar"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            )}

            <ModelSelector />

            <span
              className="hidden items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] sm:inline-flex"
              title="Active Learning Mode"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: modeMeta.accent }}
              />
              {modeMeta.shortTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
              className={`rounded-lg p-2 transition-colors hover:bg-[var(--surface-hover)] ${
                rightPanelOpen ? 'text-[#8B7CFF]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle context panel"
              aria-label="Toggle context panel"
            >
              <PanelRight className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
