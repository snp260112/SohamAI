import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { IndustryWorkspace } from './chat/IndustryWorkspace.tsx';
import { StartupScreen } from './components/StartupScreen.tsx';
import { DashboardHome } from './dashboard/DashboardHome.tsx';
import { DashboardShell } from './dashboard/DashboardShell.tsx';
import { auth, authFetch, logOut } from './lib/firebase.ts';
import { AuthPage } from './pages/AuthPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { INDUSTRIES, INDUSTRY_BY_ID, type IndustryId } from './shared/industries.ts';

const AnalyticsView = React.lazy(() =>
  import('./analytics/AnalyticsView.tsx').then((m) => ({ default: m.AnalyticsView })),
);
const ConversationsView = React.lazy(() =>
  import('./dashboard/ConversationsView.tsx').then((m) => ({ default: m.ConversationsView })),
);
const HelpSupportView = React.lazy(() =>
  import('./dashboard/HelpSupportView.tsx').then((m) => ({ default: m.HelpSupportView })),
);
const OrganizationView = React.lazy(() =>
  import('./dashboard/OrganizationView.tsx').then((m) => ({ default: m.OrganizationView })),
);
const KnowledgeBaseView = React.lazy(() =>
  import('./knowledge/KnowledgeBaseView.tsx').then((m) => ({ default: m.KnowledgeBaseView })),
);
const SettingsView = React.lazy(() =>
  import('./settings/SettingsView.tsx').then((m) => ({ default: m.SettingsView })),
);
import type {
  AIStatus,
  AnalyticsPayload,
  DashboardSection,
  OrganizationMembership,
  UserProfile,
} from './types/app.ts';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [startupMinDone, setStartupMinDone] = useState(false);
  const [startupExiting, setStartupExiting] = useState(false);
  const [startupHidden, setStartupHidden] = useState(false);

  const [publicView, setPublicView] = useState<'home' | 'auth'>('home');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [pendingIndustryId, setPendingIndustryId] = useState<IndustryId | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationMembership[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [bootstrapError, setBootstrapError] = useState('');

  const [activeSection, setActiveSection] = useState<DashboardSection>('dashboard');
  const [workspaceIndustryId, setWorkspaceIndustryId] = useState<IndustryId>('hospitality');
  const [workspaceConvId, setWorkspaceConvId] = useState<string | null>(null);
  const [kbFilterIndustry, setKbFilterIndustry] = useState<IndustryId | 'all'>('all');

  const [enabledIndustries, setEnabledIndustries] = useState<string[]>(
    INDUSTRIES.map((i) => i.id),
  );
  const [allowMemberUploads, setAllowMemberUploads] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Apply persisted Dark / Light theme & Compact mode cleanly
  useEffect(() => {
    const html = document.documentElement;
    const isLight = profile?.themePreference === 'light';
    if (isLight) {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }

    if (profile?.compactMode) {
      html.classList.add('compact-mode');
    } else {
      html.classList.remove('compact-mode');
    }
  }, [profile?.themePreference, profile?.compactMode]);

  // Brief branded startup showcase while auth initializes in parallel
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStartupMinDone(true);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (startupMinDone && authChecked) {
      setStartupExiting(true);
    }
  }, [startupMinDone, authChecked]);

  useEffect(() => {
    if (!startupExiting) return undefined;
    const hideTimer = window.setTimeout(() => {
      setStartupHidden(true);
    }, 520);
    return () => window.clearTimeout(hideTimer);
  }, [startupExiting]);

  // Listen to Firebase Auth session state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthChecked(true);
      if (!user) {
        setProfile(null);
        setOrganizations([]);
        setActiveOrgId(null);
        setAnalytics(null);
        setActiveSection('dashboard');
        setPublicView('home');
      }
    });
    return () => unsubscribe();
  }, []);

  const loadAnalytics = useCallback(async (orgId: string) => {
    setAnalyticsLoading(true);
    try {
      const res = await authFetch('/api/analytics', {}, orgId);
      if (res.ok) {
        const data: AnalyticsPayload = await res.json();
        setAnalytics(data);
      }
    } catch {
      // Handled gracefully with empty/previous state
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const loadOrgWorkspaceConfig = useCallback(async (orgId: string) => {
    try {
      const res = await authFetch('/api/organizations/current', {}, orgId);
      if (res.ok) {
        const data = await res.json();
        const enabled = data.settings?.enabledIndustries;
        if (Array.isArray(enabled) && enabled.length > 0) {
          setEnabledIndustries(enabled);
        } else {
          setEnabledIndustries(INDUSTRIES.map((i) => i.id));
        }
        setAllowMemberUploads(data.settings?.allowMemberUploads ?? true);
      }
    } catch {
      // Keep default list if unreachable temporarily
    }
  }, []);

  const bootstrapSession = useCallback(
    async (preferredOrgId?: string) => {
      setBootstrapping(true);
      setBootstrapError('');
      try {
        const res = await authFetch('/api/profile/bootstrap');
        const data = await res.json();
        if (!res.ok) {
          setBootstrapError(data.error || 'Could not initialize your workspace.');
          return;
        }

        const nextOrgs: OrganizationMembership[] = data.organizations || [];
        setProfile(data.profile);
        setOrganizations(nextOrgs);
        setAiStatus(data.aiStatus || null);

        const targetOrg =
          nextOrgs.find((o) => o.organizationId === preferredOrgId) ||
          nextOrgs.find((o) => o.organizationId === activeOrgId) ||
          nextOrgs[0];

        if (targetOrg) {
          setActiveOrgId(targetOrg.organizationId);
          void loadOrgWorkspaceConfig(targetOrg.organizationId);
          void loadAnalytics(targetOrg.organizationId);
        }

        if (pendingIndustryId) {
          setWorkspaceIndustryId(pendingIndustryId);
          setWorkspaceConvId(null);
          setActiveSection('workspace');
          setPendingIndustryId(null);
        }
      } catch {
        setBootstrapError('Unable to reach the SohamAI server. Please try again.');
      } finally {
        setBootstrapping(false);
      }
    },
    [activeOrgId, pendingIndustryId, loadAnalytics, loadOrgWorkspaceConfig],
  );

  // Trigger bootstrap immediately after sign-in
  useEffect(() => {
    if (authUser && !profile && !bootstrapping && !bootstrapError) {
      void bootstrapSession();
    }
  }, [authUser, profile, bootstrapping, bootstrapError, bootstrapSession]);

  const handleSwitchOrg = (nextOrgId: string) => {
    if (nextOrgId === activeOrgId) return;
    setActiveOrgId(nextOrgId);
    setWorkspaceConvId(null);
    setActiveSection('dashboard');
    void loadOrgWorkspaceConfig(nextOrgId);
    void loadAnalytics(nextOrgId);
  };

  const handleSignOut = async () => {
    await logOut();
    setPublicView('home');
    setPendingIndustryId(null);
  };

  const handleOpenWorkspace = (industryId: IndustryId, conversationId: string | null = null) => {
    setWorkspaceIndustryId(industryId);
    setWorkspaceConvId(conversationId);
    setActiveSection('workspace');
  };

  const handleOpenKnowledge = (industryId: IndustryId | 'all' = 'all') => {
    setKbFilterIndustry(industryId);
    setActiveSection('knowledge');
  };

  const startupOverlay = !startupHidden ? (
    <StartupScreen
      exiting={startupExiting}
      subtitle="One Platform. Multiple Industries. Intelligent AI Assistance."
    />
  ) : null;

  // Hold render only until Firebase determines initial auth state
  if (!authChecked) {
    return startupOverlay;
  }

  // Unauthenticated views
  if (!authUser) {
    return (
      <>
        {publicView === 'auth' ? (
          <AuthPage
            initialMode={authMode}
            onBack={() => setPublicView('home')}
          />
        ) : (
          <HomePage
            onOpenAuth={(mode, targetIndustryId) => {
              setAuthMode(mode);
              setPendingIndustryId(targetIndustryId || null);
              setPublicView('auth');
            }}
          />
        )}
        {startupOverlay}
      </>
    );
  }

  // Authenticated bootstrap state
  const activeOrg =
    organizations.find((o) => o.organizationId === activeOrgId) || organizations[0] || null;

  if (bootstrapError) {
    return (
      <>
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center px-5">
          <div className="max-w-md w-full rounded-xl surface-card p-6 text-center space-y-4">
            <h1 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Unable to load workspace
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">{bootstrapError}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void bootstrapSession()}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] text-white cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
        {startupOverlay}
      </>
    );
  }

  if (!profile || !activeOrg || bootstrapping) {
    return <StartupScreen subtitle="Opening your SohamAI workspace..." />;
  }

  const isAdmin = activeOrg.role === 'owner' || activeOrg.role === 'admin';
  const canUpload = isAdmin || allowMemberUploads;

  const sectionTitles: Record<DashboardSection, string> = {
    dashboard: 'Dashboard',
    industries: 'My Industries',
    conversations: 'All Conversations',
    knowledge: 'Knowledge Base',
    organization: 'Organization',
    analytics: 'Analytics',
    settings: 'Settings',
    help: 'Help & Support',
    workspace: INDUSTRY_BY_ID[workspaceIndustryId]?.name || 'Workspace',
  };

  return (
    <>
    <DashboardShell
      profile={profile}
      organizations={organizations}
      activeOrg={activeOrg}
      activeSection={activeSection}
      activeTitle={sectionTitles[activeSection]}
      onSelectSection={(sec) => {
        if (sec === 'knowledge') setKbFilterIndustry('all');
        setActiveSection(sec);
        if (sec === 'dashboard' || sec === 'analytics') {
          void loadAnalytics(activeOrg.organizationId);
        }
      }}
      onSwitchOrg={handleSwitchOrg}
      onSignOut={() => void handleSignOut()}
    >
      {(activeSection === 'dashboard' || activeSection === 'industries') && (
        <DashboardHome
          analytics={analytics}
          analyticsLoading={analyticsLoading}
          aiStatus={aiStatus}
          enabledIndustries={enabledIndustries}
          mode={activeSection}
          onOpenWorkspace={(id) => handleOpenWorkspace(id)}
        />
      )}

      {activeSection === 'workspace' && (
        <IndustryWorkspace
          industryId={workspaceIndustryId}
          organizationId={activeOrg.organizationId}
          initialConversationId={workspaceConvId}
          aiStatus={aiStatus}
          onBackToDashboard={() => setActiveSection('dashboard')}
          onOpenKnowledgeBase={(id) => handleOpenKnowledge(id)}
          onDataMutated={() => void loadAnalytics(activeOrg.organizationId)}
        />
      )}

      <Suspense
        fallback={
          <div className="p-12 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-cyan)]" />
            Loading view...
          </div>
        }
      >
        {activeSection === 'conversations' && (
          <ConversationsView
            organizationId={activeOrg.organizationId}
            orgRole={activeOrg.role}
            onOpenConversation={(indId, convId) => handleOpenWorkspace(indId, convId)}
            onDataMutated={() => void loadAnalytics(activeOrg.organizationId)}
          />
        )}

        {activeSection === 'knowledge' && (
          <KnowledgeBaseView
            organizationId={activeOrg.organizationId}
            initialIndustryFilter={kbFilterIndustry}
            canUpload={canUpload}
            isAdmin={isAdmin}
            currentProfileId={profile.id}
            onDataMutated={() => void loadAnalytics(activeOrg.organizationId)}
          />
        )}

        {activeSection === 'organization' && (
          <OrganizationView
            organizationId={activeOrg.organizationId}
            currentProfileId={profile.id}
            organizations={organizations}
            onSwitchOrg={handleSwitchOrg}
            onOrganizationsUpdated={(nextId) => {
              void bootstrapSession(nextId || activeOrg.organizationId);
            }}
          />
        )}

        {activeSection === 'analytics' && (
          <AnalyticsView
            analytics={analytics}
            loading={analyticsLoading}
            onRefresh={() => void loadAnalytics(activeOrg.organizationId)}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            profile={profile}
            activeOrg={activeOrg}
            onProfileUpdated={(next) => setProfile(next)}
            onSignOut={() => void handleSignOut()}
          />
        )}

        {activeSection === 'help' && <HelpSupportView aiStatus={aiStatus} />}
      </Suspense>
    </DashboardShell>
    {startupOverlay}
    </>
  );
}
