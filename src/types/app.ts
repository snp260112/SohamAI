import type { IndustryId } from '../shared/industries.ts';

export interface UserProfile {
  id: string;
  firebaseUid: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  jobTitle: string | null;
  themePreference: 'dark' | 'light';
  compactMode: boolean;
  notificationsEnabled: boolean;
  weeklyDigestEnabled: boolean;
}

export interface OrganizationMembership {
  organizationId: string;
  role: 'owner' | 'admin' | 'member';
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  primaryIndustryId: string;
}

export interface OrganizationDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  primaryIndustryId: string;
  createdAt: string;
}

export interface OrganizationSettings {
  id: string;
  organizationId: string;
  enabledIndustries: string[];
  defaultAssistantTone: 'professional' | 'friendly' | 'concise' | 'technical';
  allowMemberUploads: boolean;
  retentionDays: number;
  customInstructions: Record<string, string>;
}

export interface OrganizationMember {
  id: string;
  profileId: string;
  role: 'owner' | 'admin' | 'member';
  invitedEmail: string | null;
  createdAt: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
}

export interface AIStatus {
  provider: string;
  model: string;
  liveConfigured: boolean;
  streamingEnabled?: boolean;
}

export interface ConversationSummary {
  id: string;
  organizationId: string;
  profileId: string;
  industryId: IndustryId;
  title: string;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface SourceReference {
  documentId: string;
  fileName: string;
  chunkIndex: number;
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources?: SourceReference[] | null;
  modelUsed?: string | null;
  isDemo: boolean;
  createdAt: string;
  streaming?: boolean;
  interrupted?: boolean;
  ttftMs?: number;
  latencyMs?: number;
}

export interface KnowledgeDocument {
  id: string;
  organizationId: string;
  industryId: IndustryId;
  uploadedBy: string | null;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  status: 'processing' | 'indexed' | 'failed';
  errorMessage: string | null;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceMetrics {
  avgTtftMs: number;
  p95TtftMs: number;
  avgLatencyMs: number;
  failedRequests: number;
  abortedRequests: number;
  errorRatePct: number;
  streamingRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  byModel: Array<{
    model: string;
    count: number;
  }>;
  byIndustry: Array<{
    industryId: IndustryId;
    name: string;
    requests: number;
    errors: number;
    avgTtftMs: number;
    avgLatencyMs: number;
  }>;
}

export interface AnalyticsPayload {
  summary: {
    totalConversations: number;
    activeIndustries: number;
    knowledgeDocuments: number;
    indexedDocuments: number;
    aiRequests: number;
    liveRequests: number;
    activeUsers: number;
    avgLatencyMs: number;
  };
  performance?: PerformanceMetrics | null;
  conversationsByIndustry: Array<{
    industryId: IndustryId;
    name: string;
    count: number;
    accentHex: string;
  }>;
  usageTrend: Array<{
    date: string;
    requests: number;
    conversations: number;
  }>;
  recentActivity: Array<{
    id: string;
    eventType: string;
    industryLabel: string;
    modelUsed: string | null;
    ttftMs?: number;
    latencyMs?: number;
    status?: string;
    errorCode?: string | null;
    isDemo: boolean;
    createdAt: string;
  }>;
}

export type DashboardSection =
  | 'dashboard'
  | 'industries'
  | 'conversations'
  | 'knowledge'
  | 'organization'
  | 'analytics'
  | 'settings'
  | 'help'
  | 'workspace';
