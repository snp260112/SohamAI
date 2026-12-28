import { and, asc, eq } from 'drizzle-orm';
import type { Response, NextFunction } from 'express';
import { db } from '../../src/db/index.ts';
import {
  industries,
  organizationMembers,
  organizations,
  organizationSettings,
  profiles,
} from '../../src/db/schema.ts';
import type { AuthRequest } from '../../src/middleware/auth.ts';
import { INDUSTRIES } from '../../src/shared/industries.ts';

let industriesSeeded = false;

export async function ensureIndustriesSeeded(): Promise<void> {
  if (industriesSeeded) return;
  try {
    for (const item of INDUSTRIES) {
      await db
        .insert(industries)
        .values({
          id: item.id,
          name: item.name,
          displayLabel: item.displayLabel,
          shortDescription: item.shortDescription,
          systemInstruction: item.systemInstruction,
          accentHex: item.accentHex,
          sortOrder: item.sortOrder,
          suggestedPrompts: item.suggestedPrompts,
          capabilities: item.capabilities,
        })
        .onConflictDoUpdate({
          target: industries.id,
          set: {
            name: item.name,
            displayLabel: item.displayLabel,
            shortDescription: item.shortDescription,
            systemInstruction: item.systemInstruction,
            accentHex: item.accentHex,
            sortOrder: item.sortOrder,
            suggestedPrompts: item.suggestedPrompts,
            capabilities: item.capabilities,
            updatedAt: new Date(),
          },
        });
    }
    industriesSeeded = true;
  } catch (error) {
    console.error('Failed to sync industries catalog:', error);
    throw new Error('Database initialization failed. Please try again later.', { cause: error });
  }
}

const WORKSPACE_CACHE_TTL_MS = 30_000;
const WORKSPACE_CACHE_MAX_ENTRIES = 300;

type CachedMembership = {
  organizationId: string;
  role: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  primaryIndustryId: string;
};

type CachedWorkspaceEntry = {
  expiresAt: number;
  profile: typeof profiles.$inferSelect;
  memberships: CachedMembership[];
};

const workspaceCache = new Map<string, CachedWorkspaceEntry>();

export function invalidateWorkspaceCache(options?: {
  firebaseUid?: string;
  organizationId?: string;
  profileId?: string;
}): void {
  if (!options || (!options.firebaseUid && !options.organizationId && !options.profileId)) {
    workspaceCache.clear();
    return;
  }

  if (options.firebaseUid) {
    workspaceCache.delete(options.firebaseUid);
  }

  if (options.organizationId || options.profileId) {
    for (const [uid, entry] of workspaceCache.entries()) {
      const matchesProfile = options.profileId && entry.profile.id === options.profileId;
      const matchesOrg =
        options.organizationId &&
        entry.memberships.some((m) => m.organizationId === options.organizationId);
      if (matchesProfile || matchesOrg) {
        workspaceCache.delete(uid);
      }
    }
  }
}

export async function syncUserProfileAndDefaultOrg(
  authUser: {
    uid: string;
    email?: string;
    name?: string;
    picture?: string;
  },
  options?: { bypassCache?: boolean },
) {
  await ensureIndustriesSeeded();

  if (!options?.bypassCache) {
    const cached = workspaceCache.get(authUser.uid);
    if (cached && cached.expiresAt > Date.now()) {
      return { profile: cached.profile, memberships: cached.memberships };
    }
    if (cached) {
      workspaceCache.delete(authUser.uid);
    }
  }

  const email = (authUser.email || '').toLowerCase();
  const displayName = authUser.name || email.split('@')[0] || 'SohamAI User';

  try {
    const upserted = await db
      .insert(profiles)
      .values({
        firebaseUid: authUser.uid,
        email,
        fullName: displayName,
        avatarUrl: authUser.picture || null,
      })
      .onConflictDoUpdate({
        target: profiles.firebaseUid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    const profile = upserted[0];

    // Check existing memberships
    let memberships: CachedMembership[] = await db
      .select({
        organizationId: organizationMembers.organizationId,
        role: organizationMembers.role,
        name: organizations.name,
        slug: organizations.slug,
        description: organizations.description,
        logoUrl: organizations.logoUrl,
        primaryIndustryId: organizations.primaryIndustryId,
      })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .where(eq(organizationMembers.profileId, profile.id))
      .orderBy(asc(organizationMembers.createdAt));

    if (memberships.length === 0) {
      const slugBase = `${displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'workspace'}-${profile.id.slice(0, 6)}`;

      const createdOrg = await db
        .insert(organizations)
        .values({
          name: `${displayName}'s Workspace`,
          slug: slugBase,
          description: 'Default private organization workspace on SohamAI.',
          primaryIndustryId: 'business-support',
          createdBy: profile.id,
        })
        .returning();

      const org = createdOrg[0];

      await db.insert(organizationMembers).values({
        organizationId: org.id,
        profileId: profile.id,
        role: 'owner',
        invitedEmail: email,
      });

      await db.insert(organizationSettings).values({
        organizationId: org.id,
        enabledIndustries: INDUSTRIES.map((i) => i.id),
        defaultAssistantTone: 'professional',
        allowMemberUploads: true,
        retentionDays: 365,
        customInstructions: {},
      });

      memberships = [
        {
          organizationId: org.id,
          role: 'owner',
          name: org.name,
          slug: org.slug,
          description: org.description,
          logoUrl: org.logoUrl,
          primaryIndustryId: org.primaryIndustryId,
        },
      ];
    }

    if (workspaceCache.size >= WORKSPACE_CACHE_MAX_ENTRIES) {
      const oldestKey = workspaceCache.keys().next().value;
      if (oldestKey) workspaceCache.delete(oldestKey);
    }
    workspaceCache.set(authUser.uid, {
      expiresAt: Date.now() + WORKSPACE_CACHE_TTL_MS,
      profile,
      memberships,
    });

    return { profile, memberships };
  } catch (error) {
    console.error('Failed to sync profile and organization:', error);
    throw new Error('Unable to load user workspace. Please try again later.', { cause: error });
  }
}

export const attachWorkspace = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const { profile, memberships } = await syncUserProfileAndDefaultOrg({
      uid: req.user.uid,
      email: req.user.email,
      name: typeof req.user.name === 'string' ? req.user.name : undefined,
      picture: typeof req.user.picture === 'string' ? req.user.picture : undefined,
    });

    const requestedOrgId =
      (typeof req.headers['x-organization-id'] === 'string'
        ? req.headers['x-organization-id'].trim()
        : '') ||
      (typeof req.query.organizationId === 'string' ? req.query.organizationId.trim() : '');

    if (requestedOrgId) {
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(requestedOrgId)) {
        res.status(400).json({ error: 'Invalid organization identifier.' });
        return;
      }

      let matched = memberships.find((m) => m.organizationId === requestedOrgId);
      if (!matched) {
        // Fallback DB check handles freshly added memberships before TTL expires
        const rows = await db
          .select({
            organizationId: organizationMembers.organizationId,
            role: organizationMembers.role,
          })
          .from(organizationMembers)
          .where(
            and(
              eq(organizationMembers.profileId, profile.id),
              eq(organizationMembers.organizationId, requestedOrgId),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          res.status(403).json({ error: 'You do not have access to this organization.' });
          return;
        }
        invalidateWorkspaceCache({ firebaseUid: req.user.uid });
        matched = {
          organizationId: rows[0].organizationId,
          role: rows[0].role,
          name: '',
          slug: '',
          description: null,
          logoUrl: null,
          primaryIndustryId: 'business-support',
        };
      }

      req.profileId = profile.id;
      req.organizationId = matched.organizationId;
      req.orgRole = matched.role as 'owner' | 'admin' | 'member';
      next();
      return;
    }

    req.profileId = profile.id;
    req.organizationId = memberships[0].organizationId;
    req.orgRole = memberships[0].role as 'owner' | 'admin' | 'member';
    next();
  } catch (error) {
    console.error('Workspace resolution error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to verify organization access.',
    });
  }
};

export const requireOrgAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (req.orgRole !== 'owner' && req.orgRole !== 'admin') {
    res.status(403).json({
      error: 'Only organization owners and administrators can perform this action.',
    });
    return;
  }
  next();
};
