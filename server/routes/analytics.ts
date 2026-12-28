import { Router } from 'express';
import { count, desc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  conversations,
  knowledgeDocuments,
  organizationMembers,
  organizationSettings,
  usageLogs,
} from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { INDUSTRIES, INDUSTRY_BY_ID, type IndustryId } from '../../src/shared/industries.ts';
import { attachWorkspace } from '../middleware/organizationMiddleware.ts';

const router = Router();

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

router.get('/', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const orgId = req.organizationId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const [convRows, docRows, memberRows, logRows, settingsRows] = await Promise.all([
      db
        .select({
          id: conversations.id,
          industryId: conversations.industryId,
          createdAt: conversations.createdAt,
        })
        .from(conversations)
        .where(eq(conversations.organizationId, orgId)),
      db
        .select({
          id: knowledgeDocuments.id,
          industryId: knowledgeDocuments.industryId,
          status: knowledgeDocuments.status,
          chunkCount: knowledgeDocuments.chunkCount,
        })
        .from(knowledgeDocuments)
        .where(eq(knowledgeDocuments.organizationId, orgId)),
      db
        .select({ total: count() })
        .from(organizationMembers)
        .where(eq(organizationMembers.organizationId, orgId)),
      db
        .select({
          id: usageLogs.id,
          eventType: usageLogs.eventType,
          industryId: usageLogs.industryId,
          modelUsed: usageLogs.modelUsed,
          inputTokens: usageLogs.inputTokens,
          outputTokens: usageLogs.outputTokens,
          ttftMs: usageLogs.ttftMs,
          latencyMs: usageLogs.latencyMs,
          status: usageLogs.status,
          errorCode: usageLogs.errorCode,
          streaming: usageLogs.streaming,
          isDemo: usageLogs.isDemo,
          createdAt: usageLogs.createdAt,
        })
        .from(usageLogs)
        .where(eq(usageLogs.organizationId, orgId))
        .orderBy(desc(usageLogs.createdAt))
        .limit(350),
      db
        .select({ enabledIndustries: organizationSettings.enabledIndustries })
        .from(organizationSettings)
        .where(eq(organizationSettings.organizationId, orgId))
        .limit(1),
    ]);

    const enabledIndustries =
      settingsRows[0]?.enabledIndustries ?? INDUSTRIES.map((i) => i.id);

    const byIndustryMap = new Map<string, number>();
    for (const c of convRows) {
      byIndustryMap.set(c.industryId, (byIndustryMap.get(c.industryId) || 0) + 1);
    }

    const conversationsByIndustry = INDUSTRIES.map((ind) => ({
      industryId: ind.id,
      name: ind.displayLabel,
      count: byIndustryMap.get(ind.id) || 0,
      accentHex: ind.accentHex,
    }));

    const chatLogs = logRows.filter((l) => l.eventType === 'chat_request');
    const okChats = chatLogs.filter((l) => l.status === 'ok' || !l.status);
    const failedChats = chatLogs.filter((l) => l.status === 'error');
    const abortedChats = chatLogs.filter((l) => l.status === 'aborted');

    const ttftValues = okChats.filter((l) => l.ttftMs > 0).map((l) => l.ttftMs);
    const latencyValues = okChats.filter((l) => l.latencyMs > 0).map((l) => l.latencyMs);

    const avgTtftMs =
      ttftValues.length > 0
        ? Math.round(ttftValues.reduce((s, v) => s + v, 0) / ttftValues.length)
        : 0;
    const p95TtftMs = percentile(ttftValues, 95);

    const avgLatencyMs =
      latencyValues.length > 0
        ? Math.round(latencyValues.reduce((s, v) => s + v, 0) / latencyValues.length)
        : 0;

    const totalInputTokens = okChats.reduce((s, l) => s + (l.inputTokens || 0), 0);
    const totalOutputTokens = okChats.reduce((s, l) => s + (l.outputTokens || 0), 0);
    const streamingRequests = chatLogs.filter((l) => l.streaming).length;
    const errorRatePct =
      chatLogs.length > 0 ? Math.round((failedChats.length / chatLogs.length) * 1000) / 10 : 0;

    // 7-day real usage trend
    const trendMap = new Map<string, { date: string; requests: number; conversations: number }>();
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      trendMap.set(key, { date: label, requests: 0, conversations: 0 });
    }

    for (const log of chatLogs) {
      const key = new Date(log.createdAt).toISOString().slice(0, 10);
      const bucket = trendMap.get(key);
      if (bucket) bucket.requests += 1;
    }

    for (const conv of convRows) {
      const key = new Date(conv.createdAt).toISOString().slice(0, 10);
      const bucket = trendMap.get(key);
      if (bucket) bucket.conversations += 1;
    }

    // Per-industry performance breakdown (admin view)
    const industryPerfMap = new Map<
      string,
      { requests: number; errors: number; ttftSum: number; ttftCount: number; latSum: number; latCount: number }
    >();
    for (const l of chatLogs) {
      const key = l.industryId || 'other';
      const entry = industryPerfMap.get(key) || {
        requests: 0,
        errors: 0,
        ttftSum: 0,
        ttftCount: 0,
        latSum: 0,
        latCount: 0,
      };
      entry.requests += 1;
      if (l.status === 'error') entry.errors += 1;
      if (l.status === 'ok' && l.ttftMs > 0) {
        entry.ttftSum += l.ttftMs;
        entry.ttftCount += 1;
      }
      if (l.status === 'ok' && l.latencyMs > 0) {
        entry.latSum += l.latencyMs;
        entry.latCount += 1;
      }
      industryPerfMap.set(key, entry);
    }

    const modelCountsMap = new Map<string, number>();
    for (const l of chatLogs) {
      const key = l.modelUsed || 'unknown';
      modelCountsMap.set(key, (modelCountsMap.get(key) || 0) + 1);
    }

    const recentActivity = logRows.slice(0, 14).map((entry) => ({
      id: entry.id,
      eventType: entry.eventType,
      industryLabel:
        entry.industryId && entry.industryId in INDUSTRY_BY_ID
          ? INDUSTRY_BY_ID[entry.industryId as IndustryId].displayLabel
          : 'Organization',
      modelUsed: entry.modelUsed,
      ttftMs: isAdmin ? entry.ttftMs : 0,
      latencyMs: isAdmin ? entry.latencyMs : 0,
      status: entry.status || 'ok',
      errorCode: isAdmin ? entry.errorCode : null,
      isDemo: entry.isDemo,
      createdAt: entry.createdAt,
    }));

    res.json({
      summary: {
        totalConversations: convRows.length,
        activeIndustries: enabledIndustries.length,
        knowledgeDocuments: docRows.length,
        indexedDocuments: docRows.filter((d) => d.status === 'indexed').length,
        aiRequests: chatLogs.length,
        liveRequests: chatLogs.filter((l) => !l.isDemo).length,
        activeUsers: Number(memberRows[0]?.total || 1),
        avgLatencyMs: isAdmin ? avgLatencyMs : 0,
      },
      performance: isAdmin
        ? {
            avgTtftMs,
            p95TtftMs,
            avgLatencyMs,
            failedRequests: failedChats.length,
            abortedRequests: abortedChats.length,
            errorRatePct,
            streamingRequests,
            totalInputTokens,
            totalOutputTokens,
            byModel: Array.from(modelCountsMap.entries()).map(([model, count]) => ({
              model,
              count,
            })),
            byIndustry: INDUSTRIES.filter((ind) => industryPerfMap.has(ind.id)).map((ind) => {
              const p = industryPerfMap.get(ind.id)!;
              return {
                industryId: ind.id,
                name: ind.displayLabel,
                requests: p.requests,
                errors: p.errors,
                avgTtftMs: p.ttftCount > 0 ? Math.round(p.ttftSum / p.ttftCount) : 0,
                avgLatencyMs: p.latCount > 0 ? Math.round(p.latSum / p.latCount) : 0,
              };
            }),
          }
        : null,
      conversationsByIndustry,
      usageTrend: Array.from(trendMap.values()),
      recentActivity,
    });
  } catch (error) {
    console.error('Analytics fetch failed:', error);
    res.status(500).json({ error: 'Failed to load analytics data.' });
  }
});

export default router;
