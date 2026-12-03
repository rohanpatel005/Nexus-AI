import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  Compass,
  Cpu,
  GraduationCap,
  Layers,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { NexusLogo } from '@/components/ui/NexusLogo';
import type { Conversation } from '@/types';

const modeLinks = [
  { num: '01', label: 'GATE Tutor', to: '/app/gate', icon: GraduationCap },
  { num: '02', label: 'AI & LLM Research', to: '/app/ai-research', icon: Cpu },
  { num: '03', label: 'FDE Mentor', to: '/app/fde-mentor', icon: Briefcase },
  { num: '04', label: 'Software Dev', to: '/app/software-development', icon: Terminal },
  { num: '05', label: 'System Design', to: '/app/system-design', icon: Layers },
];

function groupConversationsByDate(conversations: Conversation[]) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 86_400_000;

  const pinned: Conversation[] = [];
  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const prev7Days: Conversation[] = [];
  const older: Conversation[] = [];

  for (const conv of conversations) {
    if (conv.isArchived) continue;
    if (conv.isPinned) {
      pinned.push(conv);
      continue;
    }
    const ts = new Date(conv.lastMessageAt || conv.updatedAt || conv.createdAt).getTime();
    if (ts >= startOfToday) today.push(conv);
    else if (ts >= startOfToday - oneDay) yesterday.push(conv);
    else if (ts >= startOfToday - 7 * oneDay) prev7Days.push(conv);
    else older.push(conv);
  }

  return { pinned, today, yesterday, prev7Days, older };
}

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const { sidebarOpen, setSidebarOpen, setMobileSidebarOpen, addToast } = useUIStore();

  const [search, setSearch] = useState('');
  const [modesExpanded, setModesExpanded] = useState(true);
  const [menuConvId, setMenuConvId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations', search],
    queryFn: async () => {
      const res = await api.get('/conversations', { params: search ? { search } : {} });
      return res.data.conversations || [];
    },
  });

  const renameMutation = useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) => {
      await api.patch(`/conversations/${id}`, { title });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setEditingId(null);
    },
  });

  const togglePinMutation = useMutation({
    mutationFn: async ({ id, isPinned }: { id: string; isPinned: boolean }) => {
      await api.patch(`/conversations/${id}`, { isPinned: !isPinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMenuConvId(null);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/conversations/${id}`, { isArchived: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMenuConvId(null);
      addToast('info', 'Conversation archived');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/conversations/${id}`);
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMenuConvId(null);
      addToast('success', 'Conversation deleted');
      if (location.pathname.includes(id)) {
        navigate('/app');
      }
    },
  });

  const grouped = useMemo(() => groupConversationsByDate(conversations), [conversations]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    logout();
    navigate('/login');
  };

  const renderGroup = (label: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-3">
        <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          {label}
        </div>
        <div className="space-y-0.5">
          {items.map((conv) => {
            const active = location.pathname === `/app/chat/${conv.id}`;
            const isEditing = editingId === conv.id;
            return (
              <div key={conv.id} className="group relative flex items-center">
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (editTitle.trim()) {
                        renameMutation.mutate({ id: conv.id, title: editTitle.trim() });
                      }
                    }}
                    className="w-full px-1.5"
                  >
                    <input
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => setEditingId(null)}
                      className="w-full border border-[var(--accent-primary)] bg-[var(--bg-secondary)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none"
                    />
                  </form>
                ) : (
                  <>
                    <Link
                      to={`/app/chat/${conv.id}`}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={`flex min-w-0 flex-1 items-center gap-2 border-l-2 px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-secondary)] font-semibold text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {conv.isPinned ? (
                        <Pin className="h-3 w-3 shrink-0 text-[var(--accent-yellow)]" />
                      ) : (
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                      )}
                      <span className="truncate">{conv.title}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setMenuConvId(menuConvId === conv.id ? null : conv.id)}
                      className="mr-1 p-1 text-[var(--text-secondary)] opacity-0 transition-opacity hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] group-hover:opacity-100"
                      aria-label="Conversation actions"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {menuConvId === conv.id && (
                  <div className="absolute right-1 top-8 z-30 w-36 border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-1 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setEditTitle(conv.title);
                        setEditingId(conv.id);
                        setMenuConvId(null);
                      }}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Pencil className="h-3 w-3" /> Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePinMutation.mutate({ id: conv.id, isPinned: conv.isPinned })}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Pin className="h-3 w-3" /> {conv.isPinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveMutation.mutate(conv.id)}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Archive className="h-3 w-3" /> Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(conv.id)}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-xs text-[var(--accent-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (!sidebarOpen) return null;

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-[var(--border-strong)] bg-[var(--bg-sidebar)]">
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
        <Link to="/app" className="flex items-center gap-2.5" onClick={() => setMobileSidebarOpen(false)}>
          <NexusLogo size={26} />
          <div>
            <div className="font-display text-sm font-bold tracking-[0.16em] text-[var(--text-primary)]">
              NEXUS AI
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="hidden p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
          title="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] p-3">
        <button
          type="button"
          onClick={() => {
            setMobileSidebarOpen(false);
            navigate('/app/chat/new');
          }}
          className="flex w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-3 py-2 font-display text-xs font-semibold tracking-wider text-[#F8F5ED] transition-opacity hover:opacity-90 active:scale-[0.99]"
        >
          <Plus className="h-3.5 w-3.5" />
          NEW SESSION
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter conversations..."
            className="w-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none transition-colors focus:border-[var(--text-primary)]"
          />
        </div>
      </div>

      {/* Scrollable Navigation + History */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {/* Learning Modes */}
        <div className="mb-3">
          <button
            type="button"
            onClick={() => setModesExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <span>Learning Modes</span>
            <ChevronDown className={`h-3 w-3 transition-transform ${modesExpanded ? '' : '-rotate-90'}`} />
          </button>
          <AnimatePresence initial={false}>
            {modesExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-1 space-y-0.5 overflow-hidden"
              >
                {modeLinks.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileSidebarOpen(false)}
                      className={`relative flex items-center justify-between border-l-2 px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-secondary)] font-semibold text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--accent-primary)]' : ''}`} />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono text-[10px] opacity-60">{item.num}</span>
                    </Link>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Workspace Sections */}
        <div className="mb-4 space-y-0.5 border-b border-[var(--border-subtle)] pb-3">
          <Link
            to="/app/ai-research"
            onClick={() => setMobileSidebarOpen(false)}
            className={`flex items-center gap-2.5 border-l-2 px-2.5 py-1.5 text-xs transition-colors ${
              location.pathname === '/app/ai-research'
                ? 'border-[var(--accent-yellow)] bg-[var(--bg-secondary)] font-semibold text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>AI Research Hub</span>
          </Link>
          <Link
            to="/app/library"
            onClick={() => setMobileSidebarOpen(false)}
            className={`flex items-center gap-2.5 border-l-2 px-2.5 py-1.5 text-xs transition-colors ${
              location.pathname === '/app/library'
                ? 'border-[var(--accent-green)] bg-[var(--bg-secondary)] font-semibold text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Knowledge Library</span>
          </Link>
          <Link
            to="/app/analytics"
            onClick={() => setMobileSidebarOpen(false)}
            className={`flex items-center gap-2.5 border-l-2 px-2.5 py-1.5 text-xs transition-colors ${
              location.pathname === '/app/analytics'
                ? 'border-[var(--accent-primary)] bg-[var(--bg-secondary)] font-semibold text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Study Progress</span>
          </Link>
        </div>

        {/* Conversations */}
        {renderGroup('Pinned', grouped.pinned)}
        {renderGroup('Today', grouped.today)}
        {renderGroup('Yesterday', grouped.yesterday)}
        {renderGroup('Previous 7 Days', grouped.prev7Days)}
        {renderGroup('Older', grouped.older)}

        {conversations.length === 0 && (
          <div className="px-3 py-4 text-center font-mono text-[11px] text-[var(--text-secondary)]">
            No sessions recorded.
          </div>
        )}
      </div>

      {/* Footer: Settings & Profile */}
      <div className="relative border-t border-[var(--border-subtle)] p-2.5">
        <AnimatePresence>
          {profileOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mb-2 space-y-1 border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-1.5 shadow-xl"
            >
              <Link
                to="/app/settings"
                onClick={() => {
                  setProfileOpen(false);
                  setMobileSidebarOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
              >
                <Settings className="h-3.5 w-3.5" />
                Settings & API Keys
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 text-xs text-[var(--accent-primary)] hover:bg-[var(--surface-hover)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setProfileOpen((p) => !p)}
          className="flex w-full items-center gap-2.5 px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-hover)]"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--accent-yellow)] font-display text-xs font-bold text-[#282725]">
            {user?.displayName?.[0]?.toUpperCase() || 'N'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {user?.displayName || 'Workspace User'}
            </div>
            <div className="truncate font-mono text-[10px] text-[var(--text-secondary)]">{user?.email}</div>
          </div>
          <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
        </button>
      </div>
    </aside>
  );
}
