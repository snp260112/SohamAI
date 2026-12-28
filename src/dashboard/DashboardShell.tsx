import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  ChevronDown,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import type {
  DashboardSection,
  OrganizationMembership,
  UserProfile,
} from '../types/app.ts';

interface DashboardShellProps {
  profile: UserProfile;
  organizations: OrganizationMembership[];
  activeOrg: OrganizationMembership;
  activeSection: DashboardSection;
  activeTitle: string;
  onSelectSection: (section: DashboardSection) => void;
  onSwitchOrg: (orgId: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: DashboardSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'industries', label: 'My Industries', icon: Layers },
  { id: 'conversations', label: 'All Conversations', icon: MessageSquare },
  { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { id: 'organization', label: 'Organization', icon: Building2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

export const DashboardShell: React.FC<DashboardShellProps> = ({
  profile,
  organizations,
  activeOrg,
  activeSection,
  activeTitle,
  onSelectSection,
  onSwitchOrg,
  onSignOut,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (section: DashboardSection) => {
    onSelectSection(section);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)]">
      {/* Non-clickable dashboard logo */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border-subtle)] shrink-0">
        <div aria-label="SohamAI">
          <BrandLogo size="sm" />
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Organization Switcher */}
      <div className="px-3.5 pt-4 pb-2">
        <label
          htmlFor="org-switcher"
          className="block px-1.5 text-[11px] font-medium text-[var(--text-muted)] mb-1.5"
        >
          Organization
        </label>
        <div className="relative">
          <select
            id="org-switcher"
            value={activeOrg.organizationId}
            onChange={(e) => onSwitchOrg(e.target.value)}
            className="w-full appearance-none pl-3 pr-8 py-2 text-sm font-medium rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] truncate focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] cursor-pointer"
          >
            {organizations.map((org) => (
              <option key={org.organizationId} value={org.organizationId}>
                {org.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[var(--text-muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        <p className="px-1.5 mt-1 text-xs text-[var(--text-muted)] capitalize">
          Role · {activeOrg.role}
        </p>
      </div>

      {/* Primary Sidebar Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="Dashboard navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive =
            activeSection === id || (activeSection === 'workspace' && id === 'industries');
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-cyan)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account Footer + Visible Sign Out */}
      <div className="p-3.5 border-t border-[var(--border-subtle)] space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-1.5">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-cyan)] flex items-center justify-center text-xs font-semibold shrink-0">
              {(profile.fullName || profile.email || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium text-[var(--text-primary)] truncate">
              {profile.fullName || 'SohamAI User'}
            </div>
            <div className="text-xs text-[var(--text-muted)] truncate">{profile.email}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-400 hover:border-red-400/40 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] glass-panel">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
              {activeTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[var(--text-muted)] truncate max-w-[180px]">
              {activeOrg.name}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
};
