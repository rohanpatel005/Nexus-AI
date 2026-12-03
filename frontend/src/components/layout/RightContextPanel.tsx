import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, Cpu, FileText, Globe, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { panelReveal } from '@/animations/variants';
import { LEARNING_MODES, type Citation, type UploadedDocument } from '@/types';

interface RightContextPanelProps {
  conversationId?: string;
  citations?: Citation[];
  onQuickPrompt?: (prompt: string) => void;
}

export function RightContextPanel({
  conversationId,
  citations = [],
  onQuickPrompt,
}: RightContextPanelProps) {
  const queryClient = useQueryClient();
  const { rightPanelOpen, setRightPanelOpen, selectedModel, selectedProvider, activeLearningMode, addToast } =
    useUIStore();
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const modeMeta = LEARNING_MODES.find((m) => m.id === activeLearningMode) || LEARNING_MODES[5];

  const { data: documents = [] } = useQuery<UploadedDocument[]>({
    queryKey: ['documents', conversationId || 'all'],
    queryFn: async () => {
      const res = await api.get('/documents', {
        params: conversationId ? { conversationId } : {},
      });
      return res.data.documents || [];
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      if (conversationId) form.append('conversationId', conversationId);
      const res = await api.post('/documents/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      addToast('success', 'Document uploaded and indexed');
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload failed';
      addToast('error', msg);
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      addToast('info', 'Document removed');
    },
  });

  const saveNoteMutation = useMutation({
    mutationFn: async () => {
      await api.post('/knowledge', {
        title: noteTitle.trim() || 'Study Note',
        content: noteContent.trim(),
        tags: [activeLearningMode],
        sourceType: 'manual',
      });
    },
    onSuccess: () => {
      setNoteTitle('');
      setNoteContent('');
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('success', 'Saved to Knowledge Library');
    },
  });

  if (!rightPanelOpen) return null;

  return (
    <motion.aside
      variants={panelReveal}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="flex h-full w-80 shrink-0 flex-col border-l border-[var(--border-strong)] bg-[var(--bg-secondary)]"
    >
      <div className="flex h-12 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
          Context Panel
        </span>
        <button
          type="button"
          onClick={() => setRightPanelOpen(false)}
          className="p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          aria-label="Close context panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* 01 Active Intelligence */}
        <section className="border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>01 / Active Intelligence</span>
          </div>
          <div className="mt-2.5 space-y-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
            <div className="flex justify-between">
              <span>PROVIDER</span>
              <span className="uppercase text-[var(--text-primary)]">{selectedProvider}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>MODEL</span>
              <span className="truncate text-[var(--text-primary)]">{selectedModel}</span>
            </div>
            <div className="flex justify-between">
              <span>MODE</span>
              <span className="font-semibold text-[var(--accent-green)]">{modeMeta.shortTitle}</span>
            </div>
          </div>
        </section>

        {/* 02 Uploaded Documents */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
              <FileText className="h-3.5 w-3.5 text-[var(--accent-green)]" />
              02 / Documents ({documents.length})
            </span>
            <label className="cursor-pointer border border-[var(--border-strong)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)] hover:border-[var(--accent-primary)]">
              <span className="inline-flex items-center gap-1">
                <Upload className="h-3 w-3" /> UPLOAD
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.md,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadMutation.mutate(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="space-y-1.5">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {doc.originalName}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                    {(doc.sizeBytes / 1024).toFixed(1)} KB {doc.pageCount ? `• ${doc.pageCount}P` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDocMutation.mutate(doc.id)}
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  aria-label="Delete document"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Attach PDF, DOCX, MD, or TXT files for grounded Q&A.
              </p>
            )}
          </div>
        </section>

        {/* 03 Citations */}
        {citations.length > 0 && (
          <section>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
              <Globe className="h-3.5 w-3.5 text-[var(--accent-yellow)]" />
              03 / Sources ({citations.length})
            </div>
            <div className="space-y-1.5">
              {citations.map((c, idx) => (
                <a
                  key={idx}
                  href={c.url || '#'}
                  target={c.url ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="block border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 text-xs transition-colors hover:border-[var(--text-primary)]"
                >
                  <div className="truncate font-medium text-[var(--text-primary)]">{c.title}</div>
                  <div className="truncate font-mono text-[10px] text-[var(--text-secondary)]">
                    {c.source || c.url}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 04 Related Prompts */}
        <section>
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            04 / Related Prompts
          </div>
          <div className="space-y-1.5">
            {modeMeta.starterPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onQuickPrompt?.(p)}
                className="w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-left text-[11px] leading-relaxed text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              >
                {p}
              </button>
            ))}
          </div>
        </section>

        {/* 05 Quick Study Note */}
        <section>
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
            <BookMarked className="h-3.5 w-3.5 text-[var(--accent-green)]" />
            05 / Quick Study Note
          </div>
          <div className="space-y-2">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)]"
            />
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Capture key takeaways..."
              className="w-full resize-none border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)]"
            />
            <button
              type="button"
              disabled={!noteContent.trim() || saveNoteMutation.isPending}
              onClick={() => saveNoteMutation.mutate()}
              className="w-full bg-[var(--accent-primary)] px-3 py-1.5 font-display text-xs font-semibold tracking-wider text-[#F8F5ED] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              SAVE TO LIBRARY
            </button>
          </div>
        </section>
      </div>
    </motion.aside>
  );
}
