import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookmarkPlus,
  Check,
  Copy,
  Pencil,
  RefreshCw,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  AlertCircle,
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
            <div className="rounded-xl border border-[#8B7CFF] bg-[var(--bg-elevated)] p-3">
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
                  className="rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (draft.trim()) {
                      onEditResend?.(message.id, draft.trim());
                      setEditing(false);
                    }
                  }}
                  className="rounded-md bg-[#8B7CFF] px-3 py-1 text-xs font-medium text-white"
                >
                  Save & Resend
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#8B7CFF]/25 bg-[#8B7CFF]/12 px-4 py-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
              <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
          )}

          {!editing && (
            <div className="mt-1 flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                title="Copy message"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#42D6C5]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              {onEditResend && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  title="Edit & resend"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-rose-400"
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
      className="group flex items-start gap-3"
    >
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold text-[#8B7CFF]">
        N
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">NEXUS AI</span>
          {message.modelId && (
            <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px]">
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
          <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{message.errorMessage || 'Generation failed.'}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message.id)}
                className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2.5 py-1 font-medium text-rose-200 hover:bg-rose-500/30"
              >
                <RotateCcw className="h-3 w-3" /> Retry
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
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[#42D6C5]/50 hover:text-[var(--text-primary)]"
              >
                <span className="font-mono text-[#42D6C5]">[{idx + 1}]</span>
                <span className="max-w-[180px] truncate">{c.title}</span>
              </a>
            ))}
          </div>
        )}

        {/* Action Toolbar */}
        {message.status !== 'streaming' && (
          <div className="mt-2 flex flex-wrap items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#42D6C5]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Regenerate</span>
              </button>
            )}

            {onSaveToLibrary && message.content && (
              <button
                type="button"
                onClick={() => onSaveToLibrary(message)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>
            )}

            {onFeedback && (
              <>
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, 'up')}
                  className={`rounded-md p-1 transition-colors hover:bg-[var(--surface-hover)] ${
                    message.feedback === 'up' ? 'text-[#42D6C5]' : 'text-[var(--text-secondary)]'
                  }`}
                  title="Helpful"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, 'down')}
                  className={`rounded-md p-1 transition-colors hover:bg-[var(--surface-hover)] ${
                    message.feedback === 'down' ? 'text-rose-400' : 'text-[var(--text-secondary)]'
                  }`}
                  title="Not helpful"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {message.tokenUsage?.totalTokens && (
              <span className="ml-auto font-mono text-[10px] text-[var(--text-secondary)]">
                {message.tokenUsage.totalTokens.toLocaleString()} tok
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
