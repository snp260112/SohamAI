import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, UserPlus } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { authFetch } from '../lib/firebase.ts';
import { INDUSTRIES } from '../shared/industries.ts';
import type {
  OrganizationDetail,
  OrganizationMember,
  OrganizationMembership,
  OrganizationSettings,
} from '../types/app.ts';

interface OrganizationViewProps {
  organizationId: string;
  currentProfileId: string;
  organizations: OrganizationMembership[];
  onSwitchOrg: (orgId: string) => void;
  onOrganizationsUpdated: (nextActiveOrgId?: string) => void;
}

export const OrganizationView: React.FC<OrganizationViewProps> = ({
  organizationId,
  currentProfileId,
  organizations,
  onSwitchOrg,
  onOrganizationsUpdated,
}) => {
  const [org, setOrg] = useState<OrganizationDetail | null>(null);
  const [role, setRole] = useState<'owner' | 'admin' | 'member'>('member');
  const [settings, setSettings] = useState<OrganizationSettings | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [nameDraft, setNameDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [logoDraft, setLogoDraft] = useState('');
  const [primaryDraft, setPrimaryDraft] = useState('business-support');
  const [toneDraft, setToneDraft] = useState<'professional' | 'friendly' | 'concise' | 'technical'>('professional');
  const [allowUploadsDraft, setAllowUploadsDraft] = useState(true);
  const [enabledDraft, setEnabledDraft] = useState<string[]>([]);
  const [customDraft, setCustomDraft] = useState<Record<string, string>>({});
  const [customIndustry, setCustomIndustry] = useState<string>('hospitality');

  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgDesc, setNewOrgDesc] = useState('');
  const [creatingOrg, setCreatingOrg] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [inviting, setInviting] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<OrganizationMember | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const isAdmin = role === 'owner' || role === 'admin';

  const loadOrgDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/organizations/current', {}, organizationId);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load organization details.');
        return;
      }
      setOrg(data.organization);
      setRole(data.role);
      setSettings(data.settings);
      setMembers(data.members || []);

      setNameDraft(data.organization?.name || '');
      setDescDraft(data.organization?.description || '');
      setLogoDraft(data.organization?.logoUrl || '');
      setPrimaryDraft(data.organization?.primaryIndustryId || 'business-support');
      setToneDraft(data.settings?.defaultAssistantTone || 'professional');
      setAllowUploadsDraft(data.settings?.allowMemberUploads ?? true);
      setEnabledDraft(data.settings?.enabledIndustries || INDUSTRIES.map((i) => i.id));
      setCustomDraft(data.settings?.customInstructions || {});
    } catch {
      setError('Failed to fetch organization settings.');
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void loadOrgDetails();
  }, [loadOrgDetails]);

  const handleSaveOrgProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(
        '/api/organizations/current',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameDraft.trim(),
            description: descDraft.trim(),
            logoUrl: logoDraft.trim() || null,
            primaryIndustryId: primaryDraft,
          }),
        },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update organization.');
        return;
      }
      setOrg(data.organization);
      setNotice('Organization profile saved.');
      onOrganizationsUpdated();
    } catch {
      setError('Network error saving organization profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveWorkspaceSettings = async () => {
    if (!isAdmin) return;
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(
        '/api/organizations/current/settings',
        {
          method: 'PATCH',
          body: JSON.stringify({
            enabledIndustries: enabledDraft,
            defaultAssistantTone: toneDraft,
            allowMemberUploads: allowUploadsDraft,
            customInstructions: customDraft,
          }),
        },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update workspace settings.');
        return;
      }
      setSettings(data.settings);
      setNotice('Workspace configuration updated.');
      onOrganizationsUpdated();
    } catch {
      setError('Network error saving workspace settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newOrgName.trim().length < 2) {
      setError('Enter an organization name (at least 2 characters).');
      return;
    }
    setCreatingOrg(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(
        '/api/organizations',
        {
          method: 'POST',
          body: JSON.stringify({
            name: newOrgName.trim(),
            description: newOrgDesc.trim(),
          }),
        },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create organization.');
        return;
      }
      setNewOrgName('');
      setNewOrgDesc('');
      setNotice(`Created organization "${data.organization.name}".`);
      onOrganizationsUpdated(data.organization.organizationId);
    } catch {
      setError('Network error creating organization.');
    } finally {
      setCreatingOrg(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setInviting(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch(
        '/api/organizations/current/members',
        {
          method: 'POST',
          body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
        },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not add member.');
        return;
      }
      setMembers((prev) => [...prev, data.member]);
      setInviteEmail('');
      setNotice(`Added ${data.member.email} as ${data.member.role}.`);
    } catch {
      setError('Network error adding member.');
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: 'owner' | 'admin' | 'member') => {
    setError('');
    setNotice('');
    try {
      const res = await authFetch(
        `/api/organizations/current/members/${memberId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ role: nextRole }),
        },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update role.');
        return;
      }
      setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)));
      setNotice('Member role updated.');
    } catch {
      setError('Failed to update role.');
    }
  };

  const handleRemoveConfirmed = async () => {
    if (!removeTarget) return;
    try {
      const res = await authFetch(
        `/api/organizations/current/members/${removeTarget.id}`,
        { method: 'DELETE' },
        organizationId,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not remove member.');
      } else {
        setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
        setNotice(`Removed ${removeTarget.email} from this organization.`);
      }
    } catch {
      setError('Failed to remove member.');
    } finally {
      setRemoveTarget(null);
    }
  };

  const toggleIndustry = (id: string) => {
    setEnabledDraft((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading organization workspace...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Organization Management
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Switch organizations, create isolated workspaces, manage members, and configure industry access.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Your Organizations & Create New */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Your Organizations
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {organizations.map((item) => {
              const active = item.organizationId === organizationId;
              return (
                <div key={item.organizationId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] capitalize">
                      {item.role} · {item.slug}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={active}
                    onClick={() => onSwitchOrg(item.organizationId)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-cyan)] cursor-default'
                        : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                    }`}
                  >
                    {active ? 'Active' : 'Switch'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleCreateOrg} className="rounded-xl surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Create New Organization
          </h2>
          <div>
            <label htmlFor="new-org-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Organization Name
            </label>
            <input
              id="new-org-name"
              type="text"
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="e.g. Harborview Hotel Group"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
              required
            />
          </div>
          <div>
            <label htmlFor="new-org-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Description (Optional)
            </label>
            <input
              id="new-org-desc"
              type="text"
              value={newOrgDesc}
              onChange={(e) => setNewOrgDesc(e.target.value)}
              placeholder="Brief description of this organization's workspace"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>
          <button
            type="submit"
            disabled={creatingOrg}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {creatingOrg ? 'Creating...' : 'Create Organization'}
          </button>
        </form>
      </div>

      {/* Organization Profile (Admin / Owner editable) */}
      <form onSubmit={handleSaveOrgProfile} className="rounded-xl surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Organization Profile
          </h2>
          {!isAdmin && (
            <span className="text-xs text-[var(--text-muted)]">
              Read-only for member accounts
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="org-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Name
            </label>
            <input
              id="org-name"
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>
          <div>
            <label htmlFor="org-primary" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Primary Industry
            </label>
            <select
              id="org-primary"
              value={primaryDraft}
              onChange={(e) => setPrimaryDraft(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.displayLabel}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="org-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Description
            </label>
            <input
              id="org-desc"
              type="text"
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>
          <div>
            <label htmlFor="org-logo" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Logo URL (Optional)
            </label>
            <input
              id="org-logo"
              type="url"
              value={logoDraft}
              onChange={(e) => setLogoDraft(e.target.value)}
              disabled={!isAdmin}
              placeholder="https://example.com/logo.png"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>
        </div>

        {isAdmin && (
          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        )}
      </form>

      {/* Member Management */}
      <div className="rounded-xl surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Members ({members.length})
          </h2>
          {org && (
            <span className="text-xs text-[var(--text-muted)]">
              Workspace ID · <span className="font-mono">{org.slug}</span>
            </span>
          )}
        </div>

        {isAdmin && (
          <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Add existing SohamAI user by email..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
              required
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member')}
              className="px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="member">Member</option>
              <option value="admin">Administrator</option>
            </select>
            <button
              type="submit"
              disabled={inviting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              {inviting ? 'Adding...' : 'Add Member'}
            </button>
          </form>
        )}

        <div className="divide-y divide-[var(--border-subtle)]">
          {members.map((member) => {
            const canEditRow =
              isAdmin &&
              member.profileId !== currentProfileId &&
              (member.role !== 'owner' || role === 'owner');
            return (
              <div key={member.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {member.fullName || member.email}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{member.email}</div>
                </div>
                <div className="flex items-center gap-2.5">
                  {canEditRow ? (
                    <select
                      value={member.role}
                      onChange={(e) =>
                        void handleRoleChange(
                          member.id,
                          e.target.value as 'owner' | 'admin' | 'member',
                        )
                      }
                      aria-label={`Role for ${member.email}`}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Administrator</option>
                      {role === 'owner' && <option value="owner">Owner</option>}
                    </select>
                  ) : (
                    <span className="text-xs text-[var(--text-secondary)] capitalize">
                      {member.role}
                    </span>
                  )}

                  {canEditRow && member.role !== 'owner' && (
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(member)}
                      aria-label={`Remove ${member.email}`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workspace Configuration */}
      {settings && isAdmin && (
        <div className="rounded-xl surface-card p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Workspace Configuration
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="org-tone" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Default Assistant Tone
              </label>
              <select
                id="org-tone"
                value={toneDraft}
                onChange={(e) =>
                  setToneDraft(e.target.value as 'professional' | 'friendly' | 'concise' | 'technical')
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="concise">Concise</option>
                <option value="technical">Technical</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] px-4 py-3 cursor-pointer self-end">
              <span className="text-sm text-[var(--text-primary)]">
                Allow members to upload Knowledge Base documents
              </span>
              <input
                type="checkbox"
                checked={allowUploadsDraft}
                onChange={(e) => setAllowUploadsDraft(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-blue)]"
              />
            </label>
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-3">
              Enabled Industry Workspaces
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {INDUSTRIES.map((ind) => {
                const checked = enabledDraft.includes(ind.id);
                return (
                  <label
                    key={ind.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer text-sm text-[var(--text-primary)]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleIndustry(ind.id)}
                      className="w-4 h-4 accent-[var(--accent-blue)]"
                    />
                    <span className="truncate">{ind.displayLabel}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="custom-inst-ind" className="text-xs font-medium text-[var(--text-secondary)]">
                Organization-Specific Guidance (Optional)
              </label>
              <select
                id="custom-inst-ind"
                value={customIndustry}
                onChange={(e) => setCustomIndustry(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.displayLabel}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={customDraft[customIndustry] || ''}
              onChange={(e) =>
                setCustomDraft((prev) => ({ ...prev, [customIndustry]: e.target.value }))
              }
              placeholder="Add policy notes, brand voice reminders, or operating hours appended to this workspace's instructions..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>

          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void handleSaveWorkspaceSettings()}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            {savingSettings ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove member?"
        description={`Remove ${removeTarget?.email || ''} from this organization? They will immediately lose access to all conversations and documents here.`}
        confirmLabel="Remove member"
        destructive
        onConfirm={() => void handleRemoveConfirmed()}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
};
