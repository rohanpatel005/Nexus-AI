import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { streamChatMessage } from '@/services/stream';
import { useUIStore } from '@/stores/useUIStore';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { MessageComposer } from '@/components/chat/MessageComposer';
import { RightContextPanel } from '@/components/layout/RightContextPanel';
import { LEARNING_MODES, type Citation, type Conversation, type Message, type UploadedDocument } from '@/types';

export function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    selectedProvider,
    selectedModel,
    setSelectedModel,
    activeLearningMode,
    setActiveLearningMode,
    addToast,
  } = useUIStore();

  const isNew = !conversationId || conversationId === 'new';
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState<UploadedDocument[]>([]);
  const [latestCitations, setLatestCitations] = useState<Citation[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversationData } = useQuery<{ conversation: Conversation; messages: Message[] } | null>({
    queryKey: ['conversation', conversationId],
    queryFn: async () => {
      if (isNew) return null;
      const res = await api.get(`/conversations/${conversationId}`);
      return res.data;
    },
    enabled: !isNew,
  });

  useEffect(() => {
    if (isNew) {
      setMessages([]);
      setLatestCitations([]);
      return;
    }
    if (conversationData) {
      setMessages(conversationData.messages || []);
      setActiveLearningMode(conversationData.conversation.learningMode);
      setSelectedModel(conversationData.conversation.provider, conversationData.conversation.modelId);
      const lastWithCitations = [...(conversationData.messages || [])]
        .reverse()
        .find((m) => m.citations && m.citations.length > 0);
      setLatestCitations(lastWithCitations?.citations || []);
    }
  }, [isNew, conversationData, setActiveLearningMode, setSelectedModel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const initialPrompt = searchParams.get('prompt');
    if (initialPrompt && isNew && !isStreaming) {
      setSearchParams({}, { replace: true });
      handleSend(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const handleUploadFile = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    if (!isNew && conversationId) form.append('conversationId', conversationId);
    try {
      const res = await api.post('/documents/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const doc: UploadedDocument = res.data.document;
      setAttachedDocs((prev) => [...prev, doc]);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      addToast('success', `Attached ${doc.originalName}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload failed';
      addToast('error', msg);
    }
  };

  const handleSend = async (content: string, parentMessageId?: string) => {
    if (isStreaming) return;
    setIsStreaming(true);

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-ai-${Date.now()}`;

    const optimisticUser: Message = {
      id: tempUserId,
      conversationId: isNew ? 'new' : conversationId!,
      role: 'user',
      content,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };

    const optimisticAi: Message = {
      id: tempAssistantId,
      conversationId: isNew ? 'new' : conversationId!,
      role: 'assistant',
      content: '',
      modelId: selectedModel,
      provider: selectedProvider,
      status: 'streaming',
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUser, optimisticAi]);

    const controller = new AbortController();
    abortRef.current = controller;

    let resolvedConvId = isNew ? undefined : conversationId;
    let resolvedAiId = tempAssistantId;

    await streamChatMessage(
      {
        conversationId: resolvedConvId,
        content,
        learningMode: activeLearningMode,
        provider: selectedProvider,
        modelId: selectedModel,
        documentIds: attachedDocs.map((d) => d.id),
        parentMessageId,
      },
      {
        onMeta: (meta) => {
          resolvedConvId = meta.conversationId;
          resolvedAiId = meta.assistantMessageId;
          if (meta.fallbackUsed) {
            addToast('warning', `Switched to fallback ${meta.provider} (${meta.modelId})`);
          }
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id === tempUserId) return { ...m, id: meta.userMessageId, conversationId: meta.conversationId };
              if (m.id === tempAssistantId)
                return {
                  ...m,
                  id: meta.assistantMessageId,
                  conversationId: meta.conversationId,
                  provider: meta.provider,
                  modelId: meta.modelId,
                };
              return m;
            })
          );
          if (isNew && meta.conversationId) {
            navigate(`/app/chat/${meta.conversationId}`, { replace: true });
          }
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        },
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === resolvedAiId ? { ...m, content: m.content + token } : m))
          );
        },
        onCitations: (citations) => {
          setLatestCitations(citations);
          setMessages((prev) =>
            prev.map((m) => (m.id === resolvedAiId ? { ...m, citations } : m))
          );
        },
        onDone: (done) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === resolvedAiId
                ? {
                    ...m,
                    status: 'completed',
                    tokenUsage: done.tokenUsage,
                    provider: done.provider,
                    modelId: done.modelId,
                  }
                : m
            )
          );
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
        },
        onError: (err) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === resolvedAiId
                ? { ...m, status: 'failed', errorMessage: err.message }
                : m
            )
          );
          addToast('error', err.message);
        },
      },
      controller.signal
    );

    setIsStreaming(false);
    abortRef.current = null;
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.status === 'streaming' ? { ...m, status: 'aborted' } : m))
    );
  };

  const handleRegenerate = async (messageId: string) => {
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx <= 0) return;
    const prevUser = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
    if (!prevUser) return;
    await handleSend(prevUser.content, prevUser.id);
  };

  const handleEditResend = async (messageId: string, newContent: string) => {
    try {
      await api.patch(`/messages/${messageId}`, { content: newContent });
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, content: newContent } : m)));
      await handleSend(newContent, messageId);
    } catch {
      addToast('error', 'Failed to edit message');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await api.delete(`/messages/${messageId}`);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch {
      addToast('error', 'Failed to delete message');
    }
  };

  const feedbackMutation = useMutation({
    mutationFn: async ({ id, rating }: { id: string; rating: 'up' | 'down' }) => {
      await api.post(`/messages/${id}/feedback`, { rating });
      return { id, rating };
    },
    onSuccess: ({ id, rating }) => {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: rating } : m)));
    },
  });

  const handleSaveToLibrary = async (msg: Message) => {
    try {
      await api.post('/knowledge', {
        title: msg.content.split('\n')[0].replace(/^#+\s*/, '').slice(0, 72) || 'Saved AI Response',
        content: msg.content,
        tags: [activeLearningMode],
        sourceType: 'chat',
      });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      addToast('success', 'Saved to Knowledge Library');
    } catch {
      addToast('error', 'Could not save note');
    }
  };

  const modeMeta = LEARNING_MODES.find((m) => m.id === activeLearningMode) || LEARNING_MODES[5];

  return (
    <div className="flex h-full w-full min-w-0">
      <div className="flex min-w-0 flex-1 flex-col bg-[var(--bg-primary)]">
        {/* Conversation Header */}
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 shrink-0" style={{ backgroundColor: modeMeta.accent }} />
            <h1 className="truncate font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {conversationData?.conversation?.title || `New ${modeMeta.shortTitle} Session`}
            </h1>
          </div>
          <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
            {messages.length} {messages.length === 1 ? 'TURN' : 'TURNS'}
          </span>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.length === 0 && (
              <div className="border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                  {modeMeta.shortTitle}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {modeMeta.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {modeMeta.description}
                </p>
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {modeMeta.starterPrompts.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(p)}
                      className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-left text-xs leading-relaxed text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                    >
                      <span className="mb-1 block font-mono text-[10px] text-[var(--text-secondary)]">
                        0{i + 1}
                      </span>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onRegenerate={handleRegenerate}
                onEditResend={handleEditResend}
                onDelete={handleDeleteMessage}
                onFeedback={(id, rating) => feedbackMutation.mutate({ id, rating })}
                onSaveToLibrary={handleSaveToLibrary}
                onRetry={handleRegenerate}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-3">
          <MessageComposer
            onSend={(text) => handleSend(text)}
            onStop={handleStop}
            onUploadFile={handleUploadFile}
            attachedDocs={attachedDocs}
            onDetachDoc={(id) => setAttachedDocs((prev) => prev.filter((d) => d.id !== id))}
            isStreaming={isStreaming}
          />
        </div>
      </div>

      <AnimatePresence>
        <RightContextPanel
          conversationId={isNew ? undefined : conversationId}
          citations={latestCitations}
          onQuickPrompt={(p) => handleSend(p)}
        />
      </AnimatePresence>
    </div>
  );
}
