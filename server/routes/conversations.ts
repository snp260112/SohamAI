import { Router } from 'express';
import { and, asc, desc, eq, ilike } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../src/db/index.ts';
import { conversations, messages } from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { isValidIndustryId } from '../../src/shared/industries.ts';
import { attachWorkspace } from '../middleware/organizationMiddleware.ts';

const router = Router();
const uuidSchema = z.string().uuid();

const renameSchema = z.object({
  title: z.string().trim().min(1, 'Title cannot be empty.').max(120),
});

router.get('/', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';
  const industryId = typeof req.query.industryId === 'string' ? req.query.industryId.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const scope = req.query.scope === 'org' && isAdmin ? 'org' : 'mine';

  try {
    const conditions = [eq(conversations.organizationId, orgId)];
    if (scope === 'mine') {
      conditions.push(eq(conversations.profileId, profileId));
    }
    if (industryId && industryId !== 'all') {
      if (!isValidIndustryId(industryId)) {
        res.status(400).json({ error: 'Invalid industry filter.' });
        return;
      }
      conditions.push(eq(conversations.industryId, industryId));
    }
    if (search) {
      conditions.push(ilike(conversations.title, `%${search}%`));
    }

    const rows = await db
      .select({
        id: conversations.id,
        organizationId: conversations.organizationId,
        profileId: conversations.profileId,
        industryId: conversations.industryId,
        title: conversations.title,
        lastMessageAt: conversations.lastMessageAt,
        createdAt: conversations.createdAt,
        updatedAt: conversations.updatedAt,
      })
      .from(conversations)
      .where(and(...conditions))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(100);

    res.json({ conversations: rows });
  } catch (error) {
    console.error('List conversations failed:', error);
    res.status(500).json({ error: 'Failed to load conversations.' });
  }
});

router.get('/:id', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const convRows = await db
      .select()
      .from(conversations)
      .where(
        and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)),
      )
      .limit(1);

    if (convRows.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const conv = convRows[0];
    if (conv.profileId !== profileId && !isAdmin) {
      res.status(403).json({ error: 'You do not have permission to view this conversation.' });
      return;
    }

    const msgRows = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conv.id),
          eq(messages.organizationId, orgId),
        ),
      )
      .orderBy(asc(messages.createdAt));

    res.json({ conversation: conv, messages: msgRows });
  } catch (error) {
    console.error('Fetch conversation failed:', error);
    res.status(500).json({ error: 'Failed to load conversation messages.' });
  }
});

router.patch('/:id', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }
  const bodyCheck = renameSchema.safeParse(req.body);
  if (!bodyCheck.success) {
    res.status(400).json({ error: bodyCheck.error.issues[0]?.message || 'Invalid title.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const existing = await db
      .select({ id: conversations.id, profileId: conversations.profileId })
      .from(conversations)
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)))
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if (existing[0].profileId !== profileId && !isAdmin) {
      res.status(403).json({ error: 'You cannot rename this conversation.' });
      return;
    }

    const updated = await db
      .update(conversations)
      .set({ title: bodyCheck.data.title, updatedAt: new Date() })
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)))
      .returning();

    res.json({ conversation: updated[0] });
  } catch (error) {
    console.error('Rename conversation failed:', error);
    res.status(500).json({ error: 'Failed to rename conversation.' });
  }
});

router.delete('/:id/messages', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const existing = await db
      .select({ id: conversations.id, profileId: conversations.profileId })
      .from(conversations)
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)))
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if (existing[0].profileId !== profileId && !isAdmin) {
      res.status(403).json({ error: 'You cannot clear this conversation.' });
      return;
    }

    await db
      .delete(messages)
      .where(and(eq(messages.conversationId, idCheck.data), eq(messages.organizationId, orgId)));

    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)));

    res.json({ cleared: true });
  } catch (error) {
    console.error('Clear conversation messages failed:', error);
    res.status(500).json({ error: 'Failed to clear conversation.' });
  }
});

router.delete('/:id', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }

  const orgId = req.organizationId!;
  const profileId = req.profileId!;
  const isAdmin = req.orgRole === 'owner' || req.orgRole === 'admin';

  try {
    const existing = await db
      .select({ id: conversations.id, profileId: conversations.profileId })
      .from(conversations)
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)))
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    if (existing[0].profileId !== profileId && !isAdmin) {
      res.status(403).json({ error: 'You cannot delete this conversation.' });
      return;
    }

    await db
      .delete(conversations)
      .where(and(eq(conversations.id, idCheck.data), eq(conversations.organizationId, orgId)));

    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete conversation failed:', error);
    res.status(500).json({ error: 'Failed to delete conversation.' });
  }
});

export default router;
