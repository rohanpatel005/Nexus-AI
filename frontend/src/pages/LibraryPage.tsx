import { useState } from 'react';
import { BookOpen, Check, Edit3, FolderPlus, Pin, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';
import type { KnowledgeCollection, KnowledgeNote } from '@/types';

export function LibraryPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();
  const [search, setSearch] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const { data } = useQuery<{ notes: KnowledgeNote[]; collections: KnowledgeCollection[] }>({
    queryKey: ['knowledge', search, selectedCollection],
    queryFn: async () => {
      const res = await api.get('/knowledge', {
        params: {
          ...(search ? { search } : {}),
          ...(selectedCollection ? { collectionId: selectedCollection } : {}),
        },
      });
      return res.data;
    },
  });

  const notes = data?.notes || [];
  const collections = data?.collections || [];

  const createNoteMutation = useMutation({
    mutationFn: async () => {
      await api.post('/knowledge', {
        title: newTitle.trim(),
        content: newContent.trim(),
        collectionId: selectedCollection || undefined,
        tags: newTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        sourceType: 'manual',
      });
    },
    onSuccess: () => {
      setCreating(false);
      setNewTitle('');
      setNewContent('');
      setNewTags('');
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('success', 'Note created');
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (payload: { id: string; title?: string; content?: string; isPinned?: boolean }) => {
      await api.patch(`/knowledge/${payload.id}`, payload);
    },
    onSuccess: () => {
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/knowledge/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('info', 'Note deleted');
    },
  });

  const createCollectionMutation = useMutation({
    mutationFn: async (name: string) => {
      await api.post('/knowledge/collections', { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('success', 'Collection added');
    },
  });

  return (
    <div className="h-full w-full overflow-y-auto bauhaus-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-strong)] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-green)]" />
              KNOWLEDGE ARCHIVE
            </div>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Knowledge Library
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Structured notes, saved AI syntheses, and research annotations.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const name = window.prompt('New collection name:');
                if (name?.trim()) createCollectionMutation.mutate(name.trim());
              }}
              className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Collection
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F8F5ED] hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" /> New Note
            </button>
          </div>
        </div>

        {/* Search & Collection Filter */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, tags, or content..."
              className="w-full border border-[var(--border-strong)] bg-[var(--bg-secondary)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCollection('')}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                selectedCollection === ''
                  ? 'bg-[var(--text-primary)] font-bold text-[var(--bg-primary)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              }`}
            >
              All
            </button>
            {collections.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCollection(c.id)}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                  selectedCollection === c.id
                    ? 'bg-[var(--text-primary)] font-bold text-[var(--bg-primary)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Create Note */}
        {creating && (
          <div className="mb-6 border border-[var(--accent-primary)] bg-[var(--bg-secondary)] p-4">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Note title"
              className="mb-2.5 w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <textarea
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write Markdown or KaTeX notes..."
              className="mb-2.5 w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="Tags (comma-separated, e.g. gate, dbms, indexing)"
                className="min-w-[220px] flex-1 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  disabled={!newTitle.trim() || !newContent.trim() || createNoteMutation.isPending}
                  onClick={() => createNoteMutation.mutate()}
                  className="bg-[var(--accent-primary)] px-4 py-1.5 font-display text-xs font-bold uppercase text-[#F8F5ED] disabled:opacity-40"
                >
                  SAVE NOTE
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notes Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notes.map((note) => {
            const isEditing = editingId === note.id;
            return (
              <div
                key={note.id}
                className="flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-4"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full border border-[var(--accent-primary)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none"
                    />
                    <textarea
                      rows={5}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full border border-[var(--accent-primary)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
                      >
                        <X className="h-3.5 w-3.5" /> CANCEL
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateNoteMutation.mutate({
                            id: note.id,
                            title: editTitle,
                            content: editContent,
                          })
                        }
                        className="inline-flex items-center gap-1 bg-[var(--accent-primary)] px-3 py-1 font-mono text-xs font-semibold text-[#F8F5ED]"
                      >
                        <Check className="h-3.5 w-3.5" /> SAVE
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                        <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {note.title}
                        </h3>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateNoteMutation.mutate({ id: note.id, isPinned: !note.isPinned })
                            }
                            className={`p-1 hover:bg-[var(--surface-hover)] ${
                              note.isPinned ? 'text-[var(--accent-yellow)]' : 'text-[var(--text-secondary)]'
                            }`}
                            title="Pin note"
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(note.id);
                              setEditTitle(note.title);
                              setEditContent(note.content);
                            }}
                            className="p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                            title="Edit note"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNoteMutation.mutate(note.id)}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                            title="Delete note"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="max-h-48 overflow-y-auto text-xs">
                        <MarkdownRenderer content={note.content} />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="flex flex-wrap gap-1">
                        {note.tags.map((tag, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                          >
                            <Tag className="h-2.5 w-2.5" /> {tag}
                          </span>
                        ))}
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          {notes.length === 0 && (
            <div className="col-span-full border border-dashed border-[var(--border-strong)] p-10 text-center font-mono text-xs text-[var(--text-secondary)]">
              No notes in this view yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
