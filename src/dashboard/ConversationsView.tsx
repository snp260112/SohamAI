import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  MessageSquare,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { authFetch } from '../lib/firebase.ts';
import { INDUSTRIES, INDUSTRY_BY_ID, type IndustryId } from '../shared/industries.ts';
import type { ConversationSummary } from '../types/app.ts';

interface ConversationsViewProps {
  organizationId: string;
  orgRole: 'owner' | 'admin' | 'member';
  onOpenConversation: (industryId: IndustryId, conversationId: string) => void;
  onDataMutated: () => void;
}

export const ConversationsView: React.FC<ConversationsViewProps> = ({
  organizationId,
  orgRole,
  onOpenConversation,
  onDataMutated,
}) => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [scope, setScope] = useState<'mine' | 'org'>('mine');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ConversationSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = orgRole === 'owner' || orgRole === 'admin';

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (industryFilter !== 'all') params.set('industryId', industryFilter);
      if (search.trim()) params.set('search', search.trim());
      if (scope === 'org' && isAdmin) params.set('scope', 'org');

      const res = await authFetch(`/api/conversations?${params.toString()}`, {}, organizationId);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load conversations.');
        return;
      }
      setConversations(data.conversations || []);
    } catch {
      setError('Failed to connect while loading conversations.');
    } finally {
      setLoading(false);
    }
  }, [organizationId, industryFilter, search, scope, isAdmin]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadConversations();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadConversations]);

  const handleRenameSave = async (convId: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    try {
      const res = await authFetch(
        `/api/conversations/${convId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ title: trimmed }),
        },
        organizationId,
      );
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: trimmed } : c)),
        );
        setEditingId(null);
      } else {
        const data = await res.json();
        setError(data.error || 'Rename failed.');
      }
    } catch {
      setError('Rename failed.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(
        `/api/conversations/${deleteTarget.id}`,
        { method: 'DELETE' },
        organizationId,
      );
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        onDataMutated();
      } else {
        const data = await res.json();
        setError(data.error || 'Delete failed.');
      }
    } catch {
      setError('Delete failed.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            All Conversations
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Search, filter by industry, rename, reopen, or delete saved threads.
          </p>
        </div>

        {isAdmin && (
          <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] self-start">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                scope === 'mine'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              My Threads
            </button>
            <button
              type="button"
              onClick={() => setScope('org')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                scope === 'org'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Org Threads
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations by title..."
            className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          aria-label="Filter by industry"
          className="px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
        >
          <option value="all">All Industries</option>
          {INDUSTRIES.map((ind) => (
            <option key={ind.id} value={ind.id}>
              {ind.displayLabel}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {/* List */}
      <div className="rounded-xl surface-card overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading conversations...
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <MessageSquare className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              No conversations found
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Open any industry workspace from the dashboard to start your first conversation.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {conversations.map((conv) => {
              const industry = INDUSTRY_BY_ID[conv.industryId];
              const isEditing = editingId === conv.id;

              return (
                <div
                  key={conv.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-secondary)]/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-2 max-w-md">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleRenameSave(conv.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="flex-1 px-2.5 py-1.5 text-sm rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameSave(conv.id)}
                          aria-label="Save title"
                          className="p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-card)] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.industryId, conv.id)}
                        className="text-left group cursor-pointer max-w-full"
                      >
                        <div className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)] transition-colors truncate">
                          {conv.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)]">
                          <span>{industry?.displayLabel || conv.industryId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Updated {new Date(conv.lastMessageAt).toLocaleDateString()}
                          </span>
                        </div>
                      </button>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.industryId, conv.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(conv.id);
                          setEditingTitle(conv.title);
                        }}
                        aria-label="Rename conversation"
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(conv)}
                        aria-label="Delete conversation"
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete conversation?"
        description={`"${deleteTarget?.title || ''}" and all of its messages will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
