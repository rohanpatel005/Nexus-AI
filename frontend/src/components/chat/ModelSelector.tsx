import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Cpu, Sparkles, AlertTriangle } from 'lucide-react';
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
    contextWindow: 1048576,
    isAvailable: true,
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
      >
        <Cpu className="h-3.5 w-3.5 text-[#8B7CFF]" />
        <span className="max-w-[145px] truncate">{current.displayName}</span>
        {current.isFreeTier && (
          <span className="hidden rounded bg-[#42D6C5]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#42D6C5] sm:inline-block">
            FREE
          </span>
        )}
        <ChevronDown className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute left-0 top-full z-40 mt-1.5 w-80 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-2xl"
          >
            <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Available Models
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto">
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
                    className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#8B7CFF]/15 text-[var(--text-primary)]'
                        : 'hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-medium">{m.displayName}</span>
                        <span className="rounded border border-[var(--border-subtle)] px-1 py-0.5 text-[10px] uppercase text-[var(--text-secondary)]">
                          {m.provider}
                        </span>
                        {m.isFreeTier && m.freeTierVerified && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#42D6C5]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#42D6C5]">
                            <Sparkles className="h-2.5 w-2.5" /> Free
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                        {m.contextWindow ? `${Math.round(m.contextWindow / 1000)}K ctx` : ''} • {m.description}
                      </p>
                      {!m.isAvailable && (
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-amber-400">
                          <AlertTriangle className="h-3 w-3" /> API key not configured
                        </p>
                      )}
                    </div>
                    {isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8B7CFF]" />}
                  </button>
                );
              })}
              {models.length === 0 && (
                <div className="px-3 py-4 text-center text-xs text-[var(--text-secondary)]">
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
