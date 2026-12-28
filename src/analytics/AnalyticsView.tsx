import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2 } from 'lucide-react';
import type { AnalyticsPayload } from '../types/app.ts';

interface AnalyticsViewProps {
  analytics: AnalyticsPayload | null;
  loading: boolean;
  onRefresh: () => void;
}

const EVENT_LABELS: Record<string, string> = {
  chat_request: 'AI chat request',
  document_upload: 'Document indexed',
  document_delete: 'Document removed',
  conversation_created: 'Conversation started',
};

function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return '—';
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`;
}

function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-US').format(val);
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analytics,
  loading,
  onRefresh,
}) => {
  if (loading && !analytics) {
    return (
      <div className="p-12 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading analytics...
      </div>
    );
  }

  const summary = analytics?.summary;
  const perf = analytics?.performance ?? null;
  const hasAnyConversations = (summary?.totalConversations ?? 0) > 0;
  const hasAnyRequests = (summary?.aiRequests ?? 0) > 0;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Real-time metrics computed directly from your organization’s stored conversations, documents, and usage logs.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
        >
          Refresh Metrics
        </button>
      </div>

      {/* Live Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl surface-card p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Total Conversations</div>
          <div className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.totalConversations ?? 0}
          </div>
        </div>
        <div className="rounded-xl surface-card p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Active Users</div>
          <div className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.activeUsers ?? 0}
          </div>
        </div>
        <div className="rounded-xl surface-card p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Knowledge Documents</div>
          <div className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.knowledgeDocuments ?? 0}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
            {summary?.indexedDocuments ?? 0} indexed
          </div>
        </div>
        <div className="rounded-xl surface-card p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">AI Requests</div>
          <div className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {summary?.aiRequests ?? 0}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
            {summary?.liveRequests ?? 0} live · {(summary?.aiRequests ?? 0) - (summary?.liveRequests ?? 0)} demo
          </div>
        </div>
      </div>

      {/* Admin-only AI Performance Metrics */}
      {perf && (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              AI Response Performance
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Organization-scoped latency, streaming reliability, and token measurements from completed requests.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl surface-card p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Avg First Token</div>
              <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatDuration(perf.avgTtftMs)}
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                P95 {formatDuration(perf.p95TtftMs)}
              </div>
            </div>
            <div className="rounded-xl surface-card p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Avg Total Response</div>
              <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatDuration(perf.avgLatencyMs)}
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                {perf.streamingRequests} streamed
              </div>
            </div>
            <div className="rounded-xl surface-card p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Error Rate</div>
              <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {perf.errorRatePct}%
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                {perf.failedRequests} failed · {perf.abortedRequests} stopped
              </div>
            </div>
            <div className="rounded-xl surface-card p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Recorded Tokens</div>
              <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatNumber(perf.totalInputTokens + perf.totalOutputTokens)}
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                {formatNumber(perf.totalInputTokens)} in · {formatNumber(perf.totalOutputTokens)} out
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Latency by Industry Workspace
                </h3>
              </div>
              {perf.byIndustry.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                  Send a message in any workspace to record response timings.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                        <th className="py-3 px-6">Workspace</th>
                        <th className="py-3 px-4 text-right">Requests</th>
                        <th className="py-3 px-4 text-right">Avg First Token</th>
                        <th className="py-3 px-4 text-right">Avg Total</th>
                        <th className="py-3 px-6 text-right">Errors</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                      {perf.byIndustry.map((row) => (
                        <tr key={row.industryId}>
                          <td className="py-3 px-6 text-[var(--text-primary)]">{row.name}</td>
                          <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                            {row.requests}
                          </td>
                          <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                            {formatDuration(row.avgTtftMs)}
                          </td>
                          <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                            {formatDuration(row.avgLatencyMs)}
                          </td>
                          <td className="py-3 px-6 text-right text-[var(--text-muted)]">
                            {row.errors}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Model Breakdown
                </h3>
              </div>
              {perf.byModel.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                  No model usage logged yet.
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {perf.byModel.map((entry) => (
                    <li
                      key={entry.model}
                      className="px-6 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="font-mono text-xs text-[var(--text-primary)] truncate">
                        {entry.model}
                      </span>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                        {entry.count} req
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl surface-card p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Usage Trend (Last 7 Days)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            AI requests and newly created conversations per day.
          </p>

          <div className="mt-5 h-64">
            {!hasAnyRequests && !hasAnyConversations ? (
              <div className="h-full flex items-center justify-center text-sm text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-lg">
                No activity recorded in the last 7 days yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics?.usageTrend || []}>
                  <defs>
                    <linearGradient id="sohamTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,179,232,0.12)" />
                  <XAxis dataKey="date" tick={{ fill: '#7f92b2', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#7f92b2', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111d34',
                      border: '1px solid rgba(148,179,232,0.2)',
                      borderRadius: '8px',
                      color: '#eaf0ff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="requests"
                    name="AI Requests"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#sohamTrendFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="conversations"
                    name="Conversations"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl surface-card p-6">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Conversations by Industry
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Distribution of threads across all 18 industry workspaces.
          </p>

          <div className="mt-5 h-64">
            {!hasAnyConversations ? (
              <div className="h-full flex items-center justify-center text-sm text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-lg">
                Start a conversation in any workspace to populate this chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.conversationsByIndustry || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,179,232,0.12)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#7f92b2', fontSize: 10 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis allowDecimals={false} tick={{ fill: '#7f92b2', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111d34',
                      border: '1px solid rgba(148,179,232,0.2)',
                      borderRadius: '8px',
                      color: '#eaf0ff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Conversations" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="rounded-xl surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Recent Activity
          </h2>
        </div>

        {(analytics?.recentActivity || []).length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-muted)]">
            No organization activity recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-3 px-6">Event</th>
                  <th className="py-3 px-4">Workspace</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  {perf && <th className="py-3 px-4 text-right">Timing</th>}
                  <th className="py-3 px-6 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {analytics?.recentActivity.map((item) => {
                  const statusLabel =
                    item.status === 'error'
                      ? item.errorCode
                        ? `Error (${item.errorCode})`
                        : 'Error'
                      : item.status === 'aborted'
                        ? 'Stopped'
                        : 'OK';

                  return (
                    <tr key={item.id}>
                      <td className="py-3 px-6 text-[var(--text-primary)]">
                        {EVENT_LABELS[item.eventType] || item.eventType}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">
                        {item.industryLabel}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-muted)]">
                        {item.eventType === 'chat_request'
                          ? item.isDemo
                            ? 'Demo mode'
                            : 'Live AI'
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {item.eventType === 'chat_request' ? (
                          <span
                            className={
                              item.status === 'error'
                                ? 'text-red-500 dark:text-red-300'
                                : item.status === 'aborted'
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : 'text-[var(--text-secondary)]'
                            }
                          >
                            {perf ? statusLabel : item.status === 'error' ? 'Error' : item.status === 'aborted' ? 'Stopped' : 'OK'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      {perf && (
                        <td className="py-3 px-4 text-right text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {item.eventType === 'chat_request' && (item.latencyMs ?? 0) > 0
                            ? `${(item.ttftMs ?? 0) > 0 ? `${formatDuration(item.ttftMs)} / ` : ''}${formatDuration(item.latencyMs)}`
                            : '—'}
                        </td>
                      )}
                      <td className="py-3 px-6 text-right text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
