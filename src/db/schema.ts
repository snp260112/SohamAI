import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// 1. User profiles synced from Firebase Authentication
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    firebaseUid: text('firebase_uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull().default(''),
    avatarUrl: text('avatar_url'),
    jobTitle: text('job_title').default(''),
    themePreference: text('theme_preference').notNull().default('dark'),
    compactMode: boolean('compact_mode').notNull().default(false),
    notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
    weeklyDigestEnabled: boolean('weekly_digest_enabled').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('profiles_email_idx').on(table.email)],
);

// 2. Organizations (strict multi-tenant boundary)
export const organizations = pgTable(
  'organizations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').default(''),
    logoUrl: text('logo_url'),
    primaryIndustryId: text('primary_industry_id').notNull().default('business-support'),
    createdBy: uuid('created_by')
      .references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('organizations_slug_idx').on(table.slug)],
);

// 3. Organization Members & Role-Based Access (owner | admin | member)
export const organizationMembers = pgTable(
  'organization_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('member'), // 'owner' | 'admin' | 'member'
    invitedEmail: text('invited_email'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('org_members_unique_idx').on(table.organizationId, table.profileId),
    index('org_members_profile_idx').on(table.profileId),
    index('org_members_org_idx').on(table.organizationId),
  ],
);

// 4. Industry Definitions Catalog
export const industries = pgTable('industries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  displayLabel: text('display_label').notNull(),
  shortDescription: text('short_description').notNull(),
  systemInstruction: text('system_instruction').notNull(),
  accentHex: text('accent_hex').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  suggestedPrompts: jsonb('suggested_prompts').$type<string[]>().notNull().default([]),
  capabilities: jsonb('capabilities').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 5. Conversations scoped by organization, user, and industry
export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    industryId: text('industry_id')
      .notNull()
      .references(() => industries.id, { onDelete: 'restrict' }),
    title: text('title').notNull().default('New Conversation'),
    summary: text('summary'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('conversations_org_idx').on(table.organizationId),
    index('conversations_org_industry_idx').on(table.organizationId, table.industryId),
    index('conversations_profile_idx').on(table.profileId),
  ],
);

// 6. Messages within a conversation
export interface MessageSourceRef {
  documentId: string;
  fileName: string;
  chunkIndex: number;
  excerpt: string;
}

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'assistant' | 'system'
    content: text('content').notNull(),
    sources: jsonb('sources').$type<MessageSourceRef[]>().default([]),
    modelUsed: text('model_used'),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('messages_conversation_idx').on(table.conversationId),
    index('messages_org_idx').on(table.organizationId),
  ],
);

// 7. Knowledge Base documents metadata
export const knowledgeDocuments = pgTable(
  'knowledge_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    industryId: text('industry_id')
      .notNull()
      .references(() => industries.id, { onDelete: 'restrict' }),
    uploadedBy: uuid('uploaded_by')
      .references(() => profiles.id, { onDelete: 'set null' }),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull(),
    status: text('status').notNull().default('processing'), // 'processing' | 'indexed' | 'failed'
    errorMessage: text('error_message'),
    chunkCount: integer('chunk_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('kb_docs_org_idx').on(table.organizationId),
    index('kb_docs_org_industry_idx').on(table.organizationId, table.industryId),
  ],
);

// 8. Extracted document chunks for retrieval
export const documentChunks = pgTable(
  'document_chunks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => knowledgeDocuments.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    industryId: text('industry_id')
      .notNull()
      .references(() => industries.id, { onDelete: 'restrict' }),
    chunkIndex: integer('chunk_index').notNull(),
    content: text('content').notNull(),
    tokenEstimate: integer('token_estimate').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('doc_chunks_org_industry_idx').on(table.organizationId, table.industryId),
    index('doc_chunks_document_idx').on(table.documentId),
  ],
);

// 9. Usage logs for real analytics
export const usageLogs = pgTable(
  'usage_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .references(() => profiles.id, { onDelete: 'set null' }),
    industryId: text('industry_id')
      .references(() => industries.id, { onDelete: 'set null' }),
    conversationId: uuid('conversation_id')
      .references(() => conversations.id, { onDelete: 'set null' }),
    eventType: text('event_type').notNull(), // 'chat_request' | 'document_upload' | 'document_delete' | 'conversation_created'
    modelUsed: text('model_used'),
    promptChars: integer('prompt_chars').notNull().default(0),
    completionChars: integer('completion_chars').notNull().default(0),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    ttftMs: integer('ttft_ms').notNull().default(0),
    latencyMs: integer('latency_ms').notNull().default(0),
    status: text('status').notNull().default('ok'), // 'ok' | 'error' | 'aborted'
    errorCode: text('error_code'),
    streaming: boolean('streaming').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('usage_logs_org_idx').on(table.organizationId),
    index('usage_logs_org_created_idx').on(table.organizationId, table.createdAt),
  ],
);

// 10. Organization workspace settings
export const organizationSettings = pgTable('organization_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  organizationId: uuid('organization_id')
    .notNull()
    .unique()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  enabledIndustries: jsonb('enabled_industries')
    .$type<string[]>()
    .notNull()
    .default([
      'hospitality',
      'education',
      'healthcare',
      'business-support',
      'travel-tourism',
      'ecommerce',
      'manufacturing',
      'robotics-drones',
      'restaurants',
      'career-guider',
      'agriculture-ai',
      'architecture-design',
      'finance-accounting',
      'legal-assistance',
      'logistics-supply-chain',
      'energy-environment',
      'media-entertainment',
      'sports-fitness',
    ]),
  defaultAssistantTone: text('default_assistant_tone').notNull().default('professional'),
  allowMemberUploads: boolean('allow_member_uploads').notNull().default(true),
  retentionDays: integer('retention_days').notNull().default(365),
  customInstructions: jsonb('custom_instructions')
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
