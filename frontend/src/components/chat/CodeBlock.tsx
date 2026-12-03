import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { codeToHtml } from 'shiki';
import { motion } from 'framer-motion';
import { useUIStore } from '@/stores/useUIStore';

interface CodeBlockProps {
  language?: string;
  code: string;
}

export function CodeBlock({ language = 'text', code }: CodeBlockProps) {
  const [html, setHtml] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    let active = true;
    const lang = language.toLowerCase().trim() || 'text';
    codeToHtml(code, {
      lang,
      theme: theme === 'dark' ? 'github-dark-default' : 'github-light-default',
    })
      .then((rendered) => {
        if (active) setHtml(rendered);
      })
      .catch(() => {
        if (active) setHtml('');
      });

    return () => {
      active = false;
    };
  }, [code, language, theme]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="group relative my-3.5 overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-secondary)]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3.5 py-1.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 bg-[var(--accent-yellow)]" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            {language || 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--accent-green)]" />
              <span className="text-[var(--accent-green)]">COPIED</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>COPY</span>
            </>
          )}
        </button>
      </div>
      {html ? (
        <div
          className="overflow-x-auto p-3.5 text-[13px] leading-relaxed [&_pre]:!bg-transparent [&_pre]:!p-0 [&_code]:font-mono"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
          <code>{code}</code>
        </pre>
      )}
    </motion.div>
  );
}
