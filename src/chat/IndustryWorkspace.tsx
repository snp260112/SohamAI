import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  FileText,
  Loader2,
  Mic,
  Plus,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { IndustryIcon } from '../components/IndustryIcon.tsx';
import { MarkdownText } from '../components/MarkdownText.tsx';
import { VOICE_LANGUAGES, useSpeechRecognition } from '../hooks/useSpeechRecognition.ts';
import { authFetch } from '../lib/firebase.ts';
import { INDUSTRY_BY_ID, type IndustryId } from '../shared/industries.ts';
import type { AIStatus, ChatMessage, ConversationSummary } from '../types/app.ts';

interface IndustryWorkspaceProps {
  industryId: IndustryId;
  organizationId: string;
  initialConversationId?: string | null;
  aiStatus: AIStatus | null;
  onBackToDashboard: () => void;
  onOpenKnowledgeBase: (industryId: IndustryId) => void;
  onDataMutated: () => void;
}

interface ChatMessageBubbleProps {
  msg: ChatMessage;
  isCopied: boolean;
  onCopy: (id: string, text: string) => void;
}

const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = React.memo(
  ({ msg, isCopied, onCopy }) => {
    const isUser = msg.role === 'user';

    return (
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-[var(--accent-blue)] text-white'
              : 'surface-card text-[var(--text-primary)]'
          }`}
        >
          {isUser ? (
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
              {msg.content}
            </p>
          ) : (
            <>
              {msg.isDemo && (
                <div className="mb-2 pb-2 border-b border-[var(--border-subtle)] text-xs font-medium text-amber-600 dark:text-amber-300">
                  Demo Mode Response (live AI key not configured)
                </div>
              )}
              <MarkdownText content={msg.content} />
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-1">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    Referenced knowledge base files
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {msg.sources.map((src, i) => (
                      <span
                        key={`${src.documentId}-${i}`}
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent-cyan)]"
                      >
                        <FileText className="w-3 h-3" />
                        {src.fileName} (excerpt {src.chunkIndex + 1})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="mt-1.5 px-1 flex items-center gap-3 text-[11px] text-[var(--text-muted)] tabular-nums">
          <span>
            {new Date(msg.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          {!isUser && (
            <button
              type="button"
              onClick={() => onCopy(msg.id, msg.content)}
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isCopied ? (
                <>
                  <Check className="w-3 h-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  },
);

ChatMessageBubble.displayName = 'ChatMessageBubble';

export const IndustryWorkspace: React.FC<IndustryWorkspaceProps> = ({
  industryId,
  organizationId,
  initialConversationId = null,
  aiStatus,
  onBackToDashboard,
  onOpenKnowledgeBase,
  onDataMutated,
}) => {
  const industry = INDUSTRY_BY_ID[industryId];
  const [recentConversations, setRecentConversations] = useState<ConversationSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationId,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleVoiceTranscript = useCallback((combinedText: string) => {
    setInputValue(combinedText);
  }, []);

  const voice = useSpeechRecognition({
    onTranscript: handleVoiceTranscript,
  });
  const isListening = voice.status === 'listening';
  const languageOptions = VOICE_LANGUAGES.some((item) => item.code === voice.language)
    ? VOICE_LANGUAGES
    : [{ code: voice.language, label: voice.language }, ...VOICE_LANGUAGES];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
      sendingRef.current = false;
      voice.stop();
    };
  }, [industryId, organizationId, voice.stop]);

  const loadRecent = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await authFetch(
        `/api/conversations?industryId=${encodeURIComponent(industryId)}`,
        {},
        organizationId,
      );
      const data = await res.json();
      if (res.ok) {
        setRecentConversations(data.conversations || []);
      }
    } catch {
      // Handled silently on sidebar refresh
    } finally {
      setLoadingList(false);
    }
  }, [industryId, organizationId]);

  const loadConversationMessages = useCallback(
    async (convId: string) => {
      abortRef.current?.abort();
      voice.stop();
      voice.clearError();
      setLoadingMessages(true);
      setError('');
      try {
        const res = await authFetch(`/api/conversations/${convId}`, {}, organizationId);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not load conversation.');
          return;
        }
        setActiveConversationId(convId);
        setMessages(data.messages || []);
      } catch {
        setError('Unable to load conversation messages.');
      } finally {
        setLoadingMessages(false);
      }
    },
    [organizationId, voice.clearError, voice.stop],
  );

  useEffect(() => {
    setActiveConversationId(initialConversationId);
    setMessages([]);
    setError('');
    setInputValue('');
    void loadRecent();
    if (initialConversationId) {
      void loadConversationMessages(initialConversationId);
    }
  }, [industryId, organizationId, initialConversationId, loadRecent, loadConversationMessages]);

  const handleNewChat = () => {
    abortRef.current?.abort();
    voice.stop();
    voice.clearError();
    setActiveConversationId(null);
    setMessages([]);
    setError('');
    setInputValue('');
    setShowMobileHistory(false);
  };

  const handleSend = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? inputValue).trim();
    if (!text || sendingRef.current) return;

    voice.stop();
    voice.clearError();
    sendingRef.current = true;
    setError('');
    setSending(true);
    if (!overridePrompt) setInputValue('');

    const optimisticUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      conversationId: activeConversationId || 'pending',
      role: 'user',
      content: text,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await authFetch(
        '/api/chat',
        {
          method: 'POST',
          body: JSON.stringify({
            industryId,
            message: text,
            conversationId: activeConversationId || undefined,
          }),
          signal: controller.signal,
        },
        organizationId,
      );
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
        if (!overridePrompt) setInputValue(text);
        setError(data.error || 'Failed to get a response. Please try again.');
        return;
      }

      setActiveConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUserMsg.id),
        data.userMessage,
        data.assistantMessage,
      ]);

      void loadRecent();
      onDataMutated();
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      if (!overridePrompt) setInputValue(text);
      setError('Network error while sending your message. Please try again.');
    } finally {
      abortRef.current = null;
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleCopy = useCallback(async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const handleClearConfirmed = async () => {
    if (!activeConversationId) {
      setMessages([]);
      setConfirmClearOpen(false);
      return;
    }

    setClearing(true);
    try {
      const res = await authFetch(
        `/api/conversations/${activeConversationId}/messages`,
        { method: 'DELETE' },
        organizationId,
      );
      if (res.ok) {
        setMessages([]);
        setError('');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to clear conversation.');
      }
    } catch {
      setError('Failed to clear conversation.');
    } finally {
      setClearing(false);
      setConfirmClearOpen(false);
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row overflow-hidden">
      {/* Left Workspace Panel */}
      <aside
        className={`${
          showMobileHistory ? 'flex' : 'hidden'
        } lg:flex w-full lg:w-72 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 max-h-[55vh] lg:max-h-none`}
      >
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3 shrink-0">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </button>

          <div className="flex items-start gap-3">
            <span
              className="w-9 h-9 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] shrink-0"
              style={{
                backgroundColor: `${industry.accentHex}18`,
                color: industry.accentHex,
              }}
            >
              <IndustryIcon name={industry.iconName} className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] leading-snug">
                {industry.name}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                {industry.shortDescription}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>

        {/* Recent Conversations */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
            Recent Conversations
          </div>
          {loadingList ? (
            <div className="px-2 py-3 text-xs text-[var(--text-muted)]">Loading history...</div>
          ) : recentConversations.length === 0 ? (
            <div className="px-2 py-3 text-xs text-[var(--text-muted)]">
              No saved conversations yet in this workspace.
            </div>
          ) : (
            recentConversations.map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    void loadConversationMessages(conv.id);
                    setShowMobileHistory(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/70'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{conv.title}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                    {new Date(conv.lastMessageAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Knowledge Base Shortcut */}
        <div className="p-3 border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={() => onOpenKnowledgeBase(industryId)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Manage Knowledge Base
          </button>
        </div>
      </aside>

      {/* Main Chat Canvas */}
      <section className="flex-1 min-w-0 flex flex-col bg-[var(--bg-canvas)]">
        {/* Workspace Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowMobileHistory((v) => !v)}
              className="lg:hidden px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer shrink-0"
            >
              {showMobileHistory ? 'Hide Panel' : 'History'}
            </button>
            <span className="text-xs text-[var(--text-muted)] truncate">
              {industry.displayLabel} Workspace
              {aiStatus && !aiStatus.liveConfigured ? ' · Demo Mode' : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              className="lg:hidden px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent-blue)] text-white cursor-pointer"
            >
              New Chat
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-400 hover:border-red-400/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Messages Feed or Welcome Screen */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {loadingMessages ? (
              <div className="flex items-center justify-center py-20 text-sm text-[var(--text-muted)] gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading conversation...
              </div>
            ) : messages.length === 0 ? (
              <div className="py-6 sm:py-10 space-y-7">
                <div className="space-y-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center border border-[var(--border-subtle)]"
                    style={{
                      backgroundColor: `${industry.accentHex}18`,
                      color: industry.accentHex,
                    }}
                  >
                    <IndustryIcon name={industry.iconName} className="w-6 h-6" />
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                    {industry.name} Assistant
                  </h1>
                  <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                    {industry.workspaceIntro}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{industry.safeguardNote}</p>
                </div>

                {/* Capabilities summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                  {industry.capabilities.map((cap) => (
                    <div key={cap} className="py-1">
                      · {cap}
                    </div>
                  ))}
                </div>

                {/* Suggested Prompts */}
                <div>
                  <h3 className="text-xs font-medium text-[var(--text-muted)] mb-3">
                    Suggested prompts
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {industry.suggestedPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={sending}
                        onClick={() => void handleSend(prompt)}
                        className="text-left p-4 rounded-xl surface-card hover:border-[var(--accent-blue)]/60 text-sm text-[var(--text-primary)] leading-relaxed transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  msg={msg}
                  isCopied={copiedId === msg.id}
                  onCopy={handleCopy}
                />
              ))
            )}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl surface-card px-4 py-3 text-sm text-[var(--text-secondary)] inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-cyan)]" />
                  Generating response in {industry.displayLabel}...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-600 dark:text-red-300">
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Message Composer */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 px-4 sm:px-8 py-3.5 shrink-0">
          <div className="max-w-3xl mx-auto space-y-2">
            {isListening && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-cyan)]/35"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1 h-4" aria-hidden="true">
                    <span className="sohamai-wave-bar bg-[var(--accent-cyan)] [animation-delay:0ms]" />
                    <span className="sohamai-wave-bar bg-[var(--accent-blue)] [animation-delay:140ms]" />
                    <span className="sohamai-wave-bar bg-[var(--accent-cyan)] [animation-delay:280ms]" />
                    <span className="sohamai-wave-bar bg-[var(--accent-blue)] [animation-delay:420ms]" />
                    <span className="sohamai-wave-bar bg-[var(--accent-cyan)] [animation-delay:560ms]" />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Listening... speak naturally, then edit or press Send
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="Voice recognition language"
                    value={voice.language}
                    onChange={(e) => voice.setLanguage(e.target.value)}
                    className="text-[11px] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-blue)] cursor-pointer"
                  >
                    {languageOptions.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      voice.stop();
                      textareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-300 border border-red-500/30 transition-colors cursor-pointer"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" />
                    Stop
                  </button>
                </div>
              </div>
            )}

            {voice.error && (
              <div
                className="flex items-center justify-between gap-3 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
                role="alert"
              >
                <span>{voice.error}</span>
                <button
                  type="button"
                  onClick={voice.clearError}
                  className="shrink-0 font-medium hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-2 focus-within:ring-2 focus-within:ring-[var(--accent-blue)]">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputValue}
                onChange={(e) => {
                  if (isListening) voice.stop();
                  if (voice.error) voice.clearError();
                  setInputValue(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  isListening
                    ? `Listening in ${industry.displayLabel}...`
                    : `Ask the ${industry.displayLabel} assistant...`
                }
                className="flex-1 bg-transparent resize-none px-2.5 py-2 text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none max-h-36"
              />
              <button
                type="button"
                onClick={() => {
                  voice.toggle(inputValue);
                  if (isListening) textareaRef.current?.focus();
                }}
                disabled={sending}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                aria-pressed={isListening}
                title={
                  !voice.isSupported
                    ? 'Voice input unavailable in this browser'
                    : isListening
                      ? 'Listening — click to stop voice recording'
                      : 'Voice input (Idle) — click to speak'
                }
                className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isListening
                    ? 'bg-red-500/15 border-red-500/50 text-red-500 hover:bg-red-500/25'
                    : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/50'
                }`}
              >
                {isListening ? (
                  <Square className="w-4 h-4 fill-current" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={sending || !inputValue.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
              <span>
                Voice: {isListening ? 'Listening' : voice.isSupported ? 'Idle' : 'Unavailable'}
              </span>
              {voice.isSupported && !isListening && (
                <label className="inline-flex items-center gap-1">
                  <span className="sr-only">Voice language</span>
                  <select
                    aria-label="Voice input language"
                    value={voice.language}
                    onChange={(e) => voice.setLanguage(e.target.value)}
                    className="bg-transparent text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer"
                  >
                    {languageOptions.map((lang) => (
                      <option
                        key={lang.code}
                        value={lang.code}
                        className="bg-[var(--bg-card)] text-[var(--text-primary)]"
                      >
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span>· Press Enter to send · Shift+Enter for a new line · Scoped to your organization</span>
            </div>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear conversation messages?"
        description="This removes all messages inside this conversation thread. This action cannot be undone."
        confirmLabel="Clear messages"
        destructive
        busy={clearing}
        onConfirm={() => void handleClearConfirmed()}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
