import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../src/db/index.ts';
import {
  organizationMembers,
  organizations,
  organizationSettings,
  profiles,
} from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { INDUSTRIES, isValidIndustryId } from '../../src/shared/industries.ts';
import {
  attachWorkspace,
  invalidateWorkspaceCache,
  requireOrgAdmin,
  syncUserProfileAndDefaultOrg,
} from '../middleware/organizationMiddleware.ts';

const router = Router();
const uuidSchema = z.string().uuid();

const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters.').max(100),
  description: z.string().trim().max(400).optional(),
  primaryIndustryId: z.string().optional(),
});

const updateOrgSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => !val || val.startsWith('https://') || val.startsWith('http://'),
      'Logo URL must use http:// or https://',
    )
    .optional()
    .nullable(),
  primaryIndustryId: z.string().optional(),
});

const updateSettingsSchema = z.object({
  enabledIndustries: z.array(z.string()).min(1, 'At least one industry must remain enabled.').optional(),
  defaultAssistantTone: z.enum(['professional', 'friendly', 'concise', 'technical']).optional(),
  allowMemberUploads: z.boolean().optional(),
  retentionDays: z.number().int().min(30).max(3650).optional(),
  customInstructions: z.record(z.string(), z.string().max(1500)).optional(),
});

const addMemberSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.'),
  role: z.enum(['admin', 'member']).default('member'),
});

const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { memberships } = await syncUserProfileAndDefaultOrg(
      {
        uid: req.user!.uid,
        email: req.user!.email,
        name: typeof req.user!.name === 'string' ? req.user!.name : undefined,
        picture: typeof req.user!.picture === 'string' ? req.user!.picture : undefined,
      },
      { bypassCache: true },
    );
    res.json({ organizations: memberships });
  } catch (error) {
    console.error('List organizations failed:', error);
    res.status(500).json({ error: 'Failed to load organizations.' });
  }
});

router.post('/', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const parsed = createOrgSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid organization details.' });
    return;
  }

  const profileId = req.profileId!;
  const primary = parsed.data.primaryIndustryId && isValidIndustryId(parsed.data.primaryIndustryId)
    ? parsed.data.primaryIndustryId
    : 'business-support';

  const slugBase = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'org';
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    const created = await db
      .insert(organizations)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || '',
        primaryIndustryId: primary,
        createdBy: profileId,
      })
      .returning();

    const org = created[0];

    await db.insert(organizationMembers).values({
      organizationId: org.id,
      profileId,
      role: 'owner',
      invitedEmail: req.user?.email || '',
    });

    await db.insert(organizationSettings).values({
      organizationId: org.id,
      enabledIndustries: INDUSTRIES.map((i) => i.id),
      defaultAssistantTone: 'professional',
      allowMemberUploads: true,
      retentionDays: 365,
      customInstructions: {},
    });

    invalidateWorkspaceCache({ firebaseUid: req.user!.uid });

    res.status(201).json({
      organization: {
        organizationId: org.id,
        role: 'owner',
        name: org.name,
        slug: org.slug,
        description: org.description,
        logoUrl: org.logoUrl,
        primaryIndustryId: org.primaryIndustryId,
      },
    });
  } catch (error) {
    console.error('Create organization failed:', error);
    res.status(500).json({ error: 'Failed to create organization.' });
  }
});

router.get('/current', requireAuth, attachWorkspace, async (req: AuthRequest, res) => {
  const orgId = req.organizationId!;
  try {
    const orgRows = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1);

    const settingsRows = await db
      .select()
      .from(organizationSettings)
      .where(eq(organizationSettings.organizationId, orgId))
      .limit(1);

    const memberRows = await db
      .select({
        id: organizationMembers.id,
        profileId: organizationMembers.profileId,
        role: organizationMembers.role,
        invitedEmail: organizationMembers.invitedEmail,
        createdAt: organizationMembers.createdAt,
        fullName: profiles.fullName,
        email: profiles.email,
        avatarUrl: profiles.avatarUrl,
      })
      .from(organizationMembers)
      .innerJoin(profiles, eq(organizationMembers.profileId, profiles.id))
      .where(eq(organizationMembers.organizationId, orgId))
      .orderBy(asc(organizationMembers.createdAt));

    res.json({
      organization: orgRows[0],
      role: req.orgRole,
      settings: settingsRows[0] || null,
      members: memberRows,
    });
  } catch (error) {
    console.error('Get current organization failed:', error);
    res.status(500).json({ error: 'Failed to load organization details.' });
  }
});

router.patch('/current', requireAuth, attachWorkspace, requireOrgAdmin, async (req: AuthRequest, res) => {
  const parsed = updateOrgSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid organization updates.' });
    return;
  }

  const orgId = req.organizationId!;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.logoUrl !== undefined) updates.logoUrl = parsed.data.logoUrl || null;
  if (parsed.data.primaryIndustryId !== undefined) {
    if (!isValidIndustryId(parsed.data.primaryIndustryId)) {
      res.status(400).json({ error: 'Invalid primary industry selected.' });
      return;
    }
    updates.primaryIndustryId = parsed.data.primaryIndustryId;
  }

  try {
    const updated = await db
      .update(organizations)
      .set(updates)
      .where(eq(organizations.id, orgId))
      .returning();

    invalidateWorkspaceCache({ organizationId: orgId });

    res.json({ organization: updated[0] });
  } catch (error) {
    console.error('Update organization failed:', error);
    res.status(500).json({ error: 'Failed to update organization profile.' });
  }
});

router.patch('/current/settings', requireAuth, attachWorkspace, requireOrgAdmin, async (req: AuthRequest, res) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload.' });
    return;
  }

  const orgId = req.organizationId!;
  const updates: Record<string, unknown> = { updatedAt: new Date() };

  if (parsed.data.enabledIndustries !== undefined) {
    const valid = parsed.data.enabledIndustries.filter((id) => isValidIndustryId(id));
    if (valid.length === 0) {
      res.status(400).json({ error: 'Keep at least one industry workspace enabled.' });
      return;
    }
    updates.enabledIndustries = Array.from(new Set(valid));
  }
  if (parsed.data.defaultAssistantTone !== undefined) {
    updates.defaultAssistantTone = parsed.data.defaultAssistantTone;
  }
  if (parsed.data.allowMemberUploads !== undefined) {
    updates.allowMemberUploads = parsed.data.allowMemberUploads;
  }
  if (parsed.data.retentionDays !== undefined) {
    updates.retentionDays = parsed.data.retentionDays;
  }
  if (parsed.data.customInstructions !== undefined) {
    const sanitized: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.data.customInstructions)) {
      if (isValidIndustryId(k) && typeof v === 'string') {
        sanitized[k] = v.trim();
      }
    }
    updates.customInstructions = sanitized;
  }

  try {
    const existing = await db
      .select({ id: organizationSettings.id })
      .from(organizationSettings)
      .where(eq(organizationSettings.organizationId, orgId))
      .limit(1);

    let saved;
    if (existing.length === 0) {
      const inserted = await db
        .insert(organizationSettings)
        .values({
          organizationId: orgId,
          enabledIndustries: (updates.enabledIndustries as string[]) || INDUSTRIES.map((i) => i.id),
          defaultAssistantTone: (updates.defaultAssistantTone as string) || 'professional',
          allowMemberUploads:
            updates.allowMemberUploads !== undefined ? Boolean(updates.allowMemberUploads) : true,
          retentionDays: (updates.retentionDays as number) || 365,
          customInstructions: (updates.customInstructions as Record<string, string>) || {},
        })
        .returning();
      saved = inserted[0];
    } else {
      const updated = await db
        .update(organizationSettings)
        .set(updates)
        .where(eq(organizationSettings.organizationId, orgId))
        .returning();
      saved = updated[0];
    }

    res.json({ settings: saved });
  } catch (error) {
    console.error('Update org settings failed:', error);
    res.status(500).json({ error: 'Failed to update organization settings.' });
  }
});

router.post('/current/members', requireAuth, attachWorkspace, requireOrgAdmin, async (req: AuthRequest, res) => {
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid member details.' });
    return;
  }

  const orgId = req.organizationId!;
  const emailLower = parsed.data.email.toLowerCase();

  try {
    const targetProfiles = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, emailLower))
      .limit(1);

    if (targetProfiles.length === 0) {
      res.status(404).json({
        error:
          'No SohamAI account found for that email yet. Ask your teammate to sign in once, then add them here.',
      });
      return;
    }

    const target = targetProfiles[0];
    const existing = await db
      .select({ id: organizationMembers.id })
      .from(organizationMembers)
      .where(
        and(
          eq(organizationMembers.organizationId, orgId),
          eq(organizationMembers.profileId, target.id),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'This user is already a member of this organization.' });
      return;
    }

    const inserted = await db
      .insert(organizationMembers)
      .values({
        organizationId: orgId,
        profileId: target.id,
        role: parsed.data.role,
        invitedEmail: emailLower,
      })
      .returning();

    invalidateWorkspaceCache({ profileId: target.id, organizationId: orgId });

    res.status(201).json({
      member: {
        id: inserted[0].id,
        profileId: target.id,
        role: inserted[0].role,
        invitedEmail: inserted[0].invitedEmail,
        createdAt: inserted[0].createdAt,
        fullName: target.fullName,
        email: target.email,
        avatarUrl: target.avatarUrl,
      },
    });
  } catch (error) {
    console.error('Add org member failed:', error);
    res.status(500).json({ error: 'Failed to add organization member.' });
  }
});

router.patch('/current/members/:memberId', requireAuth, attachWorkspace, requireOrgAdmin, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.memberId);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid member ID.' });
    return;
  }
  const roleCheck = updateRoleSchema.safeParse(req.body);
  if (!roleCheck.success) {
    res.status(400).json({ error: 'Invalid role specified.' });
    return;
  }

  const orgId = req.organizationId!;

  try {
    const existing = await db
      .select()
      .from(organizationMembers)
      .where(
        and(
          eq(organizationMembers.id, idCheck.data),
          eq(organizationMembers.organizationId, orgId),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    if (existing[0].role === 'owner' && req.orgRole !== 'owner') {
      res.status(403).json({ error: 'Only an owner can modify another owner role.' });
      return;
    }

    if (roleCheck.data.role === 'owner' && req.orgRole !== 'owner') {
      res.status(403).json({ error: 'Only an owner can assign the owner role.' });
      return;
    }

    const updated = await db
      .update(organizationMembers)
      .set({ role: roleCheck.data.role, updatedAt: new Date() })
      .where(
        and(
          eq(organizationMembers.id, idCheck.data),
          eq(organizationMembers.organizationId, orgId),
        ),
      )
      .returning();

    invalidateWorkspaceCache({ profileId: existing[0].profileId, organizationId: orgId });

    res.json({ member: updated[0] });
  } catch (error) {
    console.error('Update member role failed:', error);
    res.status(500).json({ error: 'Failed to update member role.' });
  }
});

router.delete('/current/members/:memberId', requireAuth, attachWorkspace, requireOrgAdmin, async (req: AuthRequest, res) => {
  const idCheck = uuidSchema.safeParse(req.params.memberId);
  if (!idCheck.success) {
    res.status(400).json({ error: 'Invalid member ID.' });
    return;
  }

  const orgId = req.organizationId!;
  const currentProfileId = req.profileId!;

  try {
    const existing = await db
      .select()
      .from(organizationMembers)
      .where(
        and(
          eq(organizationMembers.id, idCheck.data),
          eq(organizationMembers.organizationId, orgId),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    if (existing[0].role === 'owner') {
      res.status(400).json({ error: 'Cannot remove an organization owner.' });
      return;
    }

    if (existing[0].profileId === currentProfileId) {
      res.status(400).json({ error: 'You cannot remove your own membership from here.' });
      return;
    }

    await db
      .delete(organizationMembers)
      .where(
        and(
          eq(organizationMembers.id, idCheck.data),
          eq(organizationMembers.organizationId, orgId),
        ),
      );

    invalidateWorkspaceCache({ profileId: existing[0].profileId, organizationId: orgId });

    res.json({ removed: true });
  } catch (error) {
    console.error('Remove member failed:', error);
    res.status(500).json({ error: 'Failed to remove organization member.' });
  }
});

export default router;
