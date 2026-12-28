import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../src/db/index.ts';
import { profiles } from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import {
  invalidateWorkspaceCache,
  syncUserProfileAndDefaultOrg,
} from '../middleware/organizationMiddleware.ts';
import { getAIStatus } from '../services/aiService.ts';

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.').max(120).optional(),
  jobTitle: z.string().trim().max(120).optional(),
  themePreference: z.enum(['dark', 'light']).optional(),
  compactMode: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
  weeklyDigestEnabled: z.boolean().optional(),
});

router.get('/bootstrap', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { profile, memberships } = await syncUserProfileAndDefaultOrg(
      {
        uid: req.user!.uid,
        email: req.user!.email,
        name: typeof req.user!.name === 'string' ? req.user!.name : undefined,
        picture: typeof req.user!.picture === 'string' ? req.user!.picture : undefined,
      },
      { bypassCache: true },
    );

    res.json({
      profile,
      organizations: memberships,
      aiStatus: getAIStatus(),
    });
  } catch (error) {
    console.error('Bootstrap failed:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to initialize your account.',
    });
  }
});

router.patch('/', requireAuth, async (req: AuthRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    return;
  }

  try {
    const { profile } = await syncUserProfileAndDefaultOrg({
      uid: req.user!.uid,
      email: req.user!.email,
      name: typeof req.user!.name === 'string' ? req.user!.name : undefined,
      picture: typeof req.user!.picture === 'string' ? req.user!.picture : undefined,
    });

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.fullName !== undefined) updates.fullName = parsed.data.fullName;
    if (parsed.data.jobTitle !== undefined) updates.jobTitle = parsed.data.jobTitle;
    if (parsed.data.themePreference !== undefined) updates.themePreference = parsed.data.themePreference;
    if (parsed.data.compactMode !== undefined) updates.compactMode = parsed.data.compactMode;
    if (parsed.data.notificationsEnabled !== undefined) {
      updates.notificationsEnabled = parsed.data.notificationsEnabled;
    }
    if (parsed.data.weeklyDigestEnabled !== undefined) {
      updates.weeklyDigestEnabled = parsed.data.weeklyDigestEnabled;
    }

    const updated = await db
      .update(profiles)
      .set(updates)
      .where(eq(profiles.id, profile.id))
      .returning();

    invalidateWorkspaceCache({ firebaseUid: req.user!.uid });

    res.json({ profile: updated[0] });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Failed to update profile settings.' });
  }
});

export default router;
