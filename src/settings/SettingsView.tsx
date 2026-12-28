import React, { useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { authFetch, requestPasswordReset } from '../lib/firebase.ts';
import type { OrganizationMembership, UserProfile } from '../types/app.ts';

interface SettingsViewProps {
  profile: UserProfile;
  activeOrg: OrganizationMembership;
  onProfileUpdated: (next: UserProfile) => void;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  activeOrg,
  onProfileUpdated,
  onSignOut,
}) => {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [jobTitle, setJobTitle] = useState(profile.jobTitle || '');
  const [themePreference, setThemePreference] = useState<'dark' | 'light'>(profile.themePreference || 'dark');
  const [compactMode, setCompactMode] = useState(Boolean(profile.compactMode));
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile.notificationsEnabled ?? true);
  const [weeklyDigestEnabled, setWeeklyDigestEnabled] = useState(Boolean(profile.weeklyDigestEnabled));
  const [saving, setSaving] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const persistUpdates = async (payload: Partial<UserProfile>) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save settings.');
        return;
      }
      onProfileUpdated(data.profile);
      setMessage('Settings saved.');
    } catch {
      setError('Network error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    setResetBusy(true);
    setError('');
    setMessage('');
    try {
      await requestPasswordReset(profile.email);
      setMessage(`Password reset email dispatched to ${profile.email}.`);
    } catch {
      setError(
        'If you signed in with Google, manage your password inside your Google Account security settings.',
      );
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage your profile, appearance, notification preferences, and account access.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      {/* Profile */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void persistUpdates({ fullName: fullName.trim(), jobTitle: jobTitle.trim() });
        }}
        className="rounded-xl surface-card p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">Profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Full Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
              required
            />
          </div>
          <div>
            <label htmlFor="settings-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Role / Job Title
            </label>
            <input
              id="settings-title"
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Operations Manager"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="settings-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              value={profile.email}
              disabled
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)]/60 border border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Appearance */}
      <div className="rounded-xl surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Appearance
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setThemePreference('dark');
              void persistUpdates({ themePreference: 'dark' });
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
              themePreference === 'dark'
                ? 'bg-[var(--accent-soft)] border-[var(--accent-blue)] text-[var(--accent-cyan)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Mode
          </button>
          <button
            type="button"
            onClick={() => {
              setThemePreference('light');
              void persistUpdates({ themePreference: 'light' });
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
              themePreference === 'light'
                ? 'bg-[var(--accent-soft)] border-[var(--accent-blue)] text-[var(--accent-blue)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Mode
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] px-4 py-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Compact Mode</div>
            <div className="text-xs text-[var(--text-muted)]">
              Slightly tighter card spacing for denser dashboard views.
            </div>
          </div>
          <input
            type="checkbox"
            checked={compactMode}
            onChange={(e) => {
              const next = e.target.checked;
              setCompactMode(next);
              void persistUpdates({ compactMode: next });
            }}
            className="w-4 h-4 accent-[var(--accent-blue)]"
          />
        </label>
      </div>

      {/* Notifications */}
      <div className="rounded-xl surface-card p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Notifications
        </h2>
        <label className="flex items-center justify-between gap-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] px-4 py-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Workspace updates</div>
            <div className="text-xs text-[var(--text-muted)]">
              Alerts for document indexing completion and organization changes.
            </div>
          </div>
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => {
              const next = e.target.checked;
              setNotificationsEnabled(next);
              void persistUpdates({ notificationsEnabled: next });
            }}
            className="w-4 h-4 accent-[var(--accent-blue)]"
          />
        </label>
        <label className="flex items-center justify-between gap-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] px-4 py-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Weekly summary digest</div>
            <div className="text-xs text-[var(--text-muted)]">
              Opt in to periodic activity summaries across active industries.
            </div>
          </div>
          <input
            type="checkbox"
            checked={weeklyDigestEnabled}
            onChange={(e) => {
              const next = e.target.checked;
              setWeeklyDigestEnabled(next);
              void persistUpdates({ weeklyDigestEnabled: next });
            }}
            className="w-4 h-4 accent-[var(--accent-blue)]"
          />
        </label>
      </div>

      {/* Organization Summary */}
      <div className="rounded-xl surface-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Active Organization
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {activeOrg.name} · Role: <span className="capitalize">{activeOrg.role}</span>
          </p>
        </div>
      </div>

      {/* Account Actions */}
      <div className="rounded-xl surface-card p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">Account</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={resetBusy}
            onClick={() => void handlePasswordReset()}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-60"
          >
            {resetBusy ? 'Sending...' : 'Send Password Reset Email'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
