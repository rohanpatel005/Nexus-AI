import { useRef, useState } from 'react';
import { ArrowUp, FileText, Paperclip, Square, X } from 'lucide-react';
import { useUIStore } from '@/stores/useUIStore';
import { LEARNING_MODES, type LearningMode, type UploadedDocument } from '@/types';

interface MessageComposerProps {
  onSend: (content: string) => void;
  onStop?: () => void;
  onUploadFile?: (file: File) => void;
  attachedDocs?: UploadedDocument[];
  onDetachDoc?: (docId: string) => void;
  isStreaming?: boolean;
  placeholder?: string;
}

export function MessageComposer({
  onSend,
  onStop,
  onUploadFile,
  attachedDocs = [],
  onDetachDoc,
  isStreaming = false,
  placeholder = 'Ask NEXUS AI anything... (Enter to send, Shift+Enter for new line)',
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { activeLearningMode, setActiveLearningMode } = useUIStore();

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      {attachedDocs.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {attachedDocs.map((doc) => (
            <span
              key={doc.id}
              className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
            >
              <FileText className="h-3.5 w-3.5 text-[var(--accent-green)]" />
              <span className="max-w-[160px] truncate">{doc.originalName}</span>
              {onDetachDoc && (
                <button
                  type="button"
                  onClick={() => onDetachDoc(doc.id)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-2.5 transition-colors focus-within:border-[var(--text-primary)]">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            adjustHeight();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          className="max-h-[200px] w-full resize-none bg-transparent px-1.5 py-1 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] outline-none"
        />

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
          <div className="flex items-center gap-2">
            {onUploadFile && (
              <label
                className="cursor-pointer p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                title="Attach PDF, DOCX, MD, or TXT"
              >
                <Paperclip className="h-4 w-4" />
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
            )}

            <select
              value={activeLearningMode}
              onChange={(e) => setActiveLearningMode(e.target.value as LearningMode)}
              className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)]"
              aria-label="Learning mode"
            >
              {LEARNING_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#F8F5ED] transition-opacity hover:opacity-90"
              >
                <Square className="h-3 w-3 fill-current" />
                STOP
              </button>
            ) : (
              <button
                type="button"
                disabled={!text.trim()}
                onClick={handleSubmit}
                className="inline-flex h-8 w-8 items-center justify-center bg-[var(--accent-primary)] text-[#F8F5ED] transition-all hover:opacity-90 active:scale-95 disabled:opacity-35"
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
