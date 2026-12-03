import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  Pencil,
  RefreshCw,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { messageEntrance } from '@/animations/variants';
import { MarkdownRenderer } from './MarkdownRenderer';
import { TypingIndicator } from './TypingIndicator';
import type { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  onRegenerate?: (messageId: string) => void;
  onEditResend?: (messageId: string, newContent: string) => void;
  onDelete?: (messageId: string) => void;
  onFeedback?: (messageId: string, rating: 'up' | 'down') => void;
  onSaveToLibrary?: (message: Message) => void;
  onRetry?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  onRegenerate,
  onEditResend,
  onDelete,
  onFeedback,
  onSaveToLibrary,
  onRetry,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (isUser) {
    return (
      <motion.div
        variants={messageEntrance}
        initial="hidden"
        animate="visible"
        className="group flex justify-end"
      >
        <div className="max-w-[82%] sm:max-w-[74%]">
          {editing ? (
            <div className="border border-[var(--accent-primary)] bg-[var(--bg-secondary)] p-3">
              <textarea
                rows={3}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full resize-none bg-transparent text-sm text-[var(--text-primary)] outline-none"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraft(message.content);
                  }}
                  className="px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (draft.trim()) {
                      onEditResend?.(message.id, draft.trim());
                      setEditing(false);
                    }
                  }}
                  className="bg-[var(--accent-primary)] px-3 py-1 font-display text-xs font-semibold text-[#F8F5ED]"
                >
                  SAVE & RESEND
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-[var(--border-strong)] border-r-[3px] border-r-[var(--accent-primary)] bg-[var(--bg-secondary)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
              <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
          )}

          {!editing && (
            <div className="mt-1 flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                title="Copy message"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[var(--accent-green)]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              {onEditResend && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  title="Edit & resend"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  title="Delete message"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={messageEntrance}
      initial="hidden"
      animate="visible"
      className="group flex items-start gap-3.5 border-b border-[var(--border-subtle)] pb-6"
    >
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--accent-yellow)] font-display text-xs font-bold text-[#282725]">
        N
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          <span className="font-bold text-[var(--text-primary)]">NEXUS AI</span>
          {message.modelId && (
            <span className="border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-1.5 py-0.5">
              {message.modelId}
            </span>
          )}
        </div>

        {message.status === 'streaming' && !message.content ? (
          <TypingIndicator />
        ) : (
          <MarkdownRenderer content={message.content} />
        )}

        {message.status === 'failed' && (
          <div className="mt-3 flex items-center justify-between gap-3 border border-[var(--accent-primary)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--accent-primary)]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{message.errorMessage || 'Generation failed.'}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message.id)}
                className="inline-flex items-center gap-1 bg-[var(--accent-primary)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F8F5ED]"
              >
                <RotateCcw className="h-3 w-3" /> RETRY
              </button>
            )}
          </div>
        )}

        {message.citations && message.citations.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {message.citations.map((c, idx) => (
              <a
                key={idx}
                href={c.url || '#'}
                target={c.url ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              >
                <span className="font-mono font-bold text-[var(--accent-primary)]">[{idx + 1}]</span>
                <span className="max-w-[180px] truncate">{c.title}</span>
              </a>
            ))}
          </div>
        )}

        {/* Action Toolbar */}
        {message.status !== 'streaming' && (
          <div className="mt-3 flex flex-wrap items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--accent-green)]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'COPIED' : 'COPY'}</span>
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>REGENERATE</span>
              </button>
            )}

            {onSaveToLibrary && message.content && (
              <button
                type="button"
                onClick={() => onSaveToLibrary(message)}
                className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>SAVE</span>
              </button>
            )}

            {onFeedback && (
              <>
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, 'up')}
                  className={`p-1 transition-colors hover:bg-[var(--surface-hover)] ${
                    message.feedback === 'up' ? 'text-[var(--accent-green)]' : 'text-[var(--text-secondary)]'
                  }`}
                  title="Helpful"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, 'down')}
                  className={`p-1 transition-colors hover:bg-[var(--surface-hover)] ${
                    message.feedback === 'down' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                  title="Not helpful"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {message.tokenUsage?.totalTokens && (
              <span className="ml-auto font-mono text-[10px] text-[var(--text-secondary)]">
                {message.tokenUsage.totalTokens.toLocaleString()} TOK
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
