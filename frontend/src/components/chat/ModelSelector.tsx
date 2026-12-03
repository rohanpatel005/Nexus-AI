import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, AlertTriangle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/useUIStore';
import { dropdownVariants } from '@/animations/variants';
import type { ModelInfo } from '@/types';

export function ModelSelector() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { selectedProvider, selectedModel, setSelectedModel } = useUIStore();

  const { data: models = [] } = useQuery<ModelInfo[]>({
    queryKey: ['ai-models'],
    queryFn: async () => {
      const res = await api.get('/ai/models');
      return res.data.models || [];
    },
    staleTime: 60_000,
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = models.find((m) => m.id === selectedModel && m.provider === selectedProvider) || {
    id: selectedModel,
    provider: selectedProvider,
    displayName: selectedModel,
    isFreeTier: true,
    freeTierVerified: true,
    contextWindow: 128000,
    isAvailable: true,
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
      >
        <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
        <span className="max-w-[160px] truncate font-mono text-[11px]">{current.displayName}</span>
        {current.isFreeTier && (
          <span className="hidden bg-[var(--accent-yellow)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#282725] sm:inline-block">
            FREE
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute left-0 top-full z-40 mt-1.5 w-84 border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-1.5 shadow-xl"
          >
            <div className="border-b border-[var(--border-subtle)] px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
              Model Registry
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto pt-1">
              {models.map((m) => {
                const isSelected = m.id === selectedModel && m.provider === selectedProvider;
                return (
                  <button
                    key={`${m.provider}:${m.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.provider, m.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-start justify-between gap-2 border-l-2 px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--surface-hover)] text-[var(--text-primary)]'
                        : 'border-transparent hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-semibold">{m.displayName}</span>
                        <span className="border border-[var(--border-subtle)] px-1 py-0.5 font-mono text-[9px] uppercase text-[var(--text-secondary)]">
                          {m.provider}
                        </span>
                        {m.isFreeTier && m.freeTierVerified && (
                          <span className="bg-[var(--accent-yellow)] px-1 py-0.5 font-mono text-[9px] font-bold text-[#282725]">
                            FREE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-secondary)]">
                        {m.contextWindow ? `${Math.round(m.contextWindow / 1000)}K CTX` : ''} — {m.description}
                      </p>
                      {!m.isAvailable && (
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--accent-primary)]">
                          <AlertTriangle className="h-3 w-3" /> API key not configured
                        </p>
                      )}
                    </div>
                    {isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />}
                  </button>
                );
              })}
              {models.length === 0 && (
                <div className="px-3 py-4 text-center font-mono text-xs text-[var(--text-secondary)]">
                  Loading model registry...
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
