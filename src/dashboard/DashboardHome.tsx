import React from 'react';
import { ArrowRight } from 'lucide-react';
import { IndustryIcon } from '../components/IndustryIcon.tsx';
import { INDUSTRIES, type IndustryId } from '../shared/industries.ts';
import type { AIStatus, AnalyticsPayload } from '../types/app.ts';

interface DashboardHomeProps {
  analytics: AnalyticsPayload | null;
  analyticsLoading: boolean;
  aiStatus: AIStatus | null;
  enabledIndustries: string[];
  mode?: 'dashboard' | 'industries';
  onOpenWorkspace: (industryId: IndustryId) => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  analytics,
  analyticsLoading,
  aiStatus,
  enabledIndustries,
  mode = 'dashboard',
  onOpenWorkspace,
}) => {
  const stats = analytics?.summary;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-8">
      {/* Welcome Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {mode === 'industries' ? 'My Industries' : 'Welcome to SohamAI'}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">
            {mode === 'industries'
              ? 'Select any specialized industry workspace to start or continue a conversation.'
              : 'Your intelligent workspace for industry-specific AI assistance.'}
          </p>
        </div>

        {aiStatus && !aiStatus.liveConfigured && (
          <div className="text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 max-w-sm">
            Demo mode active — responses are clearly labelled until a live server AI key is configured.
          </div>
        )}
      </div>

      {/* Dashboard Statistics (real live DB values) */}
      {mode === 'dashboard' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl surface-card p-5 compact-pad">
            <div className="text-xs font-medium text-[var(--text-muted)]">Total Conversations</div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {analyticsLoading ? '—' : (stats?.totalConversations ?? 0)}
            </div>
          </div>

          <div className="rounded-xl surface-card p-5 compact-pad">
            <div className="text-xs font-medium text-[var(--text-muted)]">Active Industries</div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {analyticsLoading ? '—' : enabledIndustries.length}
            </div>
          </div>

          <div className="rounded-xl surface-card p-5 compact-pad">
            <div className="text-xs font-medium text-[var(--text-muted)]">Knowledge Documents</div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {analyticsLoading ? '—' : (stats?.knowledgeDocuments ?? 0)}
            </div>
          </div>

          <div className="rounded-xl surface-card p-5 compact-pad">
            <div className="text-xs font-medium text-[var(--text-muted)]">AI Usage</div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {analyticsLoading ? '—' : (stats?.aiRequests ?? 0)}
            </div>
            <div className="mt-0.5 text-xs text-[var(--text-muted)]">Total requests</div>
          </div>
        </div>
      )}

      {/* 18 Industry Cards Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Industry Workspaces
          </h2>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {enabledIndustries.length} of {INDUSTRIES.length} enabled
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 compact-gap">
          {INDUSTRIES.map((industry) => {
            const isEnabled = enabledIndustries.includes(industry.id);
            const convCount =
              analytics?.conversationsByIndustry.find((c) => c.industryId === industry.id)?.count ??
              0;

            return (
              <div
                key={industry.id}
                className={`rounded-xl surface-card p-5 compact-pad flex flex-col justify-between transition-all duration-200 ${
                  isEnabled
                    ? 'hover:-translate-y-0.5 hover:border-[var(--accent-blue)]/60'
                    : 'opacity-55'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-10 h-10 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] shrink-0"
                      style={{
                        backgroundColor: `${industry.accentHex}18`,
                        color: industry.accentHex,
                      }}
                    >
                      <IndustryIcon name={industry.iconName} className="w-5 h-5" />
                    </span>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      {convCount} {convCount === 1 ? 'chat' : 'chats'}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
                    {industry.displayLabel}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {industry.shortDescription}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!isEnabled}
                  onClick={() => onOpenWorkspace(industry.id)}
                  className="mt-5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--accent-blue)] text-[var(--text-primary)] hover:text-white border border-[var(--border-subtle)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-[var(--bg-secondary)] disabled:hover:text-[var(--text-primary)]"
                >
                  {isEnabled ? (
                    <>
                      Open Workspace
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    'Disabled by Admin'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
