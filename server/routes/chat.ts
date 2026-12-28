import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../src/db/index.ts';
import {
  conversations,
  messages,
  organizationSettings,
  usageLogs,
} from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { INDUSTRIES, INDUSTRY_BY_ID, isValidIndustryId } from '../../src/shared/industries.ts';
import { attachWorkspace } from '../middleware/organizationMiddleware.ts';
import {
  AIProviderError,
  buildRollingSummary,
  generateIndustryReply,
  getAIStatus,
  streamIndustryReply,
} from '../services/aiService.ts';
import { retrieveOrgKnowledge } from '../services/retrievalService.ts';

const router = Router();

const sendChatSchema = z.object({
  industryId: z.string().min(1).max(60),
  message: z.string().trim().min(1, 'Please enter a message.').max(6000),
  conversationId: z.string().uuid().optional(),
});

router.get('/status', requireAuth, (_req, res) => {
  res.json(getAIStatus());
});

async function prepareChatContext(params: {
  orgId: string;
  profileId: string;
  industryId: string;
  message: string;
  conversationId?: string;
  persistUserMessageFirst?: boolean;
}) {
  const { orgId, profileId, industryId, message, conversationId, persistUserMessageFirst = true } = params;
  const industry = INDUSTRY_BY_ID[industryId as keyof typeof INDUSTRY_BY_ID];

  // Run independent pre-generation lookups in parallel for lowest TTFT
  const [settingsRows, existingConvRows, priorMsgRows, retrievedContext] = await Promise.all([
    db
      .select({
        enabledIndustries: organizationSettings.enabledIndustries,
        defaultAssistantTone: organizationSettings.defaultAssistantTone,
        customInstructions: organizationSettings.customInstructions,
      })
      .from(organizationSettings)
      .where(eq(organizationSettings.organizationId, orgId))
      .limit(1),
    conversationId
      ? db
          .select({
            id: conversations.id,
            industryId: conversations.industryId,
            summary: conversations.summary,
          })
          .from(conversations)
          .where(
            and(
              eq(conversations.id, conversationId),
              eq(conversations.organizationId, orgId),
              eq(conversations.profileId, profileId),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    conversationId
      ? db
          .select({ role: messages.role, content: messages.content })
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, conversationId),
              eq(messages.organizationId, orgId),
            ),
          )
          .orderBy(asc(messages.createdAt))
          .limit(24)
      : Promise.resolve([]),
    retrieveOrgKnowledge({
      organizationId: orgId,
      industryId,
      query: message,
      limit: 4,
    }),
  ]);

  const orgSetting = settingsRows[0];
  const enabledList = orgSetting?.enabledIndustries ?? INDUSTRIES.map((i) => i.id);
  if (!enabledList.includes(industryId)) {
    return {
      errorStatus: 403,
      errorMessage: `The ${industry.displayLabel} workspace is disabled for this organization.`,
    } as const;
  }

  let activeConversationId = conversationId;
  let existingSummary: string | null = null;
  let isNewConversation = false;

  if (activeConversationId) {
    if (existingConvRows.length === 0) {
      return {
        errorStatus: 404,
        errorMessage: 'Conversation not found in your organization.',
      } as const;
    }
    if (existingConvRows[0].industryId !== industryId) {
      return {
        errorStatus: 400,
        errorMessage: 'Conversation belongs to a different industry workspace.',
      } as const;
    }
    existingSummary = existingConvRows[0].summary;
  } else {
    const title = message.length > 56 ? `${message.slice(0, 56).trim()}...` : message;
    const inserted = await db
      .insert(conversations)
      .values({
        organizationId: orgId,
        profileId,
        industryId,
        title,
        lastMessageAt: new Date(),
      })
      .returning({ id: conversations.id });
    activeConversationId = inserted[0].id;
    isNewConversation = true;
  }

  // Optionally persist user message immediately (SSE stream), or parallelize with AI generation (POST /api/chat)
  const userMessage = persistUserMessageFirst
    ? (
        await db
          .insert(messages)
          .values({
            conversationId: activeConversationId,
            organizationId: orgId,
            role: 'user',
            content: message,
            sources: [],
            isDemo: false,
          })
          .returning()
      )[0]
    : null;

  // Compute updated summary when history grows past verbatim window
  const nextSummary =
    priorMsgRows.length > 8
      ? buildRollingSummary(
          existingSummary,
          priorMsgRows.slice(0, priorMsgRows.length - 6).map((m) => ({
            role: m.role as 'user' | 'assistant' | 'system',
            content: m.content,
          })),
        )
      : existingSummary;

  return {
    errorStatus: null,
    industry,
    activeConversationId,
    isNewConversation,
    userMessage,
    priorMessages: priorMsgRows.map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    })),
    retrievedContext,
    tone: orgSetting?.defaultAssistantTone || 'professional',
    customInstruction: orgSetting?.customInstructions?.[industryId],
    existingSummary,
    nextSummary,
  } as const;
}

// Real-time Server-Sent Events streaming endpoint
router.post('/stream', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const parsed = sendChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat payload.' });
    return;
  }

  const { industryId, message, conversationId } = parsed.data;
  if (!isValidIndustryId(industryId)) {
    res.status(400).json({ error: 'Selected industry workspace does not exist.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const requestStartMs = Date.now();
  const abortController = new AbortController();
  let clientClosed = false;

  const onClose = () => {
    if (!res.writableEnded) {
      clientClosed = true;
      abortController.abort();
    }
  };
  res.on('close', onClose);

  const sendEvent = (event: string, payload: unknown) => {
    if (clientClosed || res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const prep = await prepareChatContext({
      orgId,
      profileId,
      industryId,
      message,
      conversationId,
    });

    if (prep.errorStatus !== null) {
      res.off('close', onClose);
      res.status(prep.errorStatus).json({ error: prep.errorMessage });
      return;
    }

    // Open SSE stream immediately before invoking AI provider
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const aiStatus = getAIStatus();
    sendEvent('meta', {
      conversationId: prep.activeConversationId,
      isNewConversation: prep.isNewConversation,
      userMessage: prep.userMessage,
      sources: prep.retrievedContext,
      provider: aiStatus.provider,
      modelUsed: aiStatus.model,
      isDemo: !aiStatus.liveConfigured,
    });

    const aiResult = await streamIndustryReply(
      {
        industryId,
        industryName: prep.industry.name,
        systemInstruction: prep.industry.systemInstruction,
        tone: prep.tone,
        customInstruction: prep.customInstruction,
        conversationSummary: prep.existingSummary,
        history: prep.priorMessages,
        userMessage: message,
        retrievedContext: prep.retrievedContext,
        abortSignal: abortController.signal,
      },
      {
        onDelta: (text) => {
          sendEvent('delta', { text });
        },
      },
    );

    // Save completed assistant response and update conversation + usage logs in parallel
    const assistantInsert = db
      .insert(messages)
      .values({
        conversationId: prep.activeConversationId,
        organizationId: orgId,
        role: 'assistant',
        content: aiResult.reply,
        sources: prep.retrievedContext,
        modelUsed: aiResult.modelUsed,
        isDemo: aiResult.isDemo,
      })
      .returning();

    const convUpdate = db
      .update(conversations)
      .set({
        summary: prep.nextSummary,
        lastMessageAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(conversations.id, prep.activeConversationId),
          eq(conversations.organizationId, orgId),
        ),
      );

    const logInserts = [
      db.insert(usageLogs).values({
        organizationId: orgId,
        profileId,
        industryId,
        conversationId: prep.activeConversationId,
        eventType: 'chat_request',
        modelUsed: aiResult.modelUsed,
        promptChars: message.length,
        completionChars: aiResult.reply.length,
        inputTokens: aiResult.inputTokens,
        outputTokens: aiResult.outputTokens,
        ttftMs: aiResult.ttftMs,
        latencyMs: aiResult.latencyMs,
        status: 'ok',
        streaming: true,
        isDemo: aiResult.isDemo,
      }),
    ];

    if (prep.isNewConversation) {
      logInserts.push(
        db.insert(usageLogs).values({
          organizationId: orgId,
          profileId,
          industryId,
          conversationId: prep.activeConversationId,
          eventType: 'conversation_created',
          modelUsed: aiResult.modelUsed,
          status: 'ok',
          streaming: true,
          isDemo: aiResult.isDemo,
        }),
      );
    }

    const [assistantMsgRows] = await Promise.all([assistantInsert, convUpdate, ...logInserts]);

    sendEvent('done', {
      conversationId: prep.activeConversationId,
      assistantMessage: assistantMsgRows[0],
      ttftMs: aiResult.ttftMs,
      latencyMs: aiResult.latencyMs,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      modelUsed: aiResult.modelUsed,
      isDemo: aiResult.isDemo,
      completed: true,
    });
    res.end();
  } catch (error) {
    const isAborted =
      clientClosed || (error instanceof AIProviderError && error.errorCode === 'aborted');
    const classified =
      error instanceof AIProviderError
        ? error
        : new AIProviderError('Unable to stream AI response right now.', 502, 'unknown_error', false);

    // Record failure telemetry (never log API keys or raw user text)
    void db
      .insert(usageLogs)
      .values({
        organizationId: orgId,
        profileId,
        industryId,
        eventType: 'chat_request',
        modelUsed: getAIStatus().model,
        promptChars: message.length,
        latencyMs: Date.now() - requestStartMs,
        status: isAborted ? 'aborted' : 'error',
        errorCode: isAborted ? 'aborted' : classified.errorCode,
        streaming: true,
        isDemo: !getAIStatus().liveConfigured,
      })
      .catch(() => undefined);

    if (!res.headersSent) {
      res.status(classified.statusCode).json({
        error: classified.message,
        errorCode: classified.errorCode,
        retryable: classified.retryable,
      });
    } else if (!clientClosed && !res.writableEnded) {
      sendEvent('error', {
        error: classified.message,
        errorCode: classified.errorCode,
        retryable: classified.retryable,
      });
      res.end();
    }
  } finally {
    res.off('close', onClose);
  }
});

// Standard non-streaming endpoint preserved for API compatibility
router.post('/', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const parsed = sendChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat payload.' });
    return;
  }

  const { industryId, message, conversationId } = parsed.data;
  if (!isValidIndustryId(industryId)) {
    res.status(400).json({ error: 'Selected industry workspace does not exist.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const requestStartMs = Date.now();

  try {
    const prep = await prepareChatContext({
      orgId,
      profileId,
      industryId,
      message,
      conversationId,
      persistUserMessageFirst: false,
    });

    if (prep.errorStatus !== null) {
      res.status(prep.errorStatus).json({ error: prep.errorMessage });
      return;
    }

    // Run user message insert in parallel with AI generation to eliminate a sequential DB round-trip
    const [userMsgRows, aiResult] = await Promise.all([
      db
        .insert(messages)
        .values({
          conversationId: prep.activeConversationId,
          organizationId: orgId,
          role: 'user',
          content: message,
          sources: [],
          isDemo: false,
        })
        .returning(),
      generateIndustryReply({
        industryId,
        industryName: prep.industry.name,
        systemInstruction: prep.industry.systemInstruction,
        tone: prep.tone,
        customInstruction: prep.customInstruction,
        conversationSummary: prep.existingSummary,
        history: prep.priorMessages,
        userMessage: message,
        retrievedContext: prep.retrievedContext,
      }),
    ]);

    const [assistantMsgRows] = await db
      .insert(messages)
      .values({
        conversationId: prep.activeConversationId,
        organizationId: orgId,
        role: 'assistant',
        content: aiResult.reply,
        sources: prep.retrievedContext,
        modelUsed: aiResult.modelUsed,
        isDemo: aiResult.isDemo,
      })
      .returning();

    // Return response immediately; persist metadata and usage telemetry asynchronously
    res.json({
      conversationId: prep.activeConversationId,
      isNewConversation: prep.isNewConversation,
      userMessage: userMsgRows[0],
      assistantMessage: assistantMsgRows,
      provider: aiResult.provider,
      modelUsed: aiResult.modelUsed,
      isDemo: aiResult.isDemo,
      ttftMs: aiResult.ttftMs,
      latencyMs: aiResult.latencyMs,
    });

    void Promise.all([
      db
        .update(conversations)
        .set({
          summary: prep.nextSummary,
          lastMessageAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(conversations.id, prep.activeConversationId),
            eq(conversations.organizationId, orgId),
          ),
        ),
      db.insert(usageLogs).values({
        organizationId: orgId,
        profileId,
        industryId,
        conversationId: prep.activeConversationId,
        eventType: 'chat_request',
        modelUsed: aiResult.modelUsed,
        promptChars: message.length,
        completionChars: aiResult.reply.length,
        inputTokens: aiResult.inputTokens,
        outputTokens: aiResult.outputTokens,
        ttftMs: aiResult.ttftMs,
        latencyMs: aiResult.latencyMs,
        status: 'ok',
        streaming: false,
        isDemo: aiResult.isDemo,
      }),
      prep.isNewConversation
        ? db.insert(usageLogs).values({
            organizationId: orgId,
            profileId,
            industryId,
            conversationId: prep.activeConversationId,
            eventType: 'conversation_created',
            modelUsed: aiResult.modelUsed,
            status: 'ok',
            streaming: false,
            isDemo: aiResult.isDemo,
          })
        : Promise.resolve(null),
    ]).catch((err) => {
      console.error('Background chat metadata save failed:', err);
    });
  } catch (error) {
    const classified =
      error instanceof AIProviderError
        ? error
        : new AIProviderError('Unable to process your chat message right now.', 502, 'unknown_error', false);

    void db
      .insert(usageLogs)
      .values({
        organizationId: orgId,
        profileId,
        industryId,
        eventType: 'chat_request',
        modelUsed: getAIStatus().model,
        promptChars: message.length,
        latencyMs: Date.now() - requestStartMs,
        status: 'error',
        errorCode: classified.errorCode,
        streaming: false,
        isDemo: !getAIStatus().liveConfigured,
      })
      .catch(() => undefined);

    res.status(classified.statusCode).json({
      error: classified.message,
      errorCode: classified.errorCode,
      retryable: classified.retryable,
    });
  }
});

export default router;
