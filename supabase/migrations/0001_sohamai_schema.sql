-- SohamAI Complete PostgreSQL Schema with Row Level Security (Supabase Reference Migration)
-- Note: In Google AI Studio runtime, Cloud SQL for PostgreSQL is managed via src/db/schema.ts and Drizzle ORM.
-- Apply this file directly in Supabase SQL Editor if deploying standalone on Supabase.

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text unique,
  auth_user_id uuid unique, -- For Supabase auth.users(id) mapping
  email text not null,
  full_name text not null default '',
  avatar_url text,
  job_title text default '',
  theme_preference text not null default 'dark' check (theme_preference in ('dark', 'light')),
  compact_mode boolean not null default false,
  notifications_enabled boolean not null default true,
  weekly_digest_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Organizations
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text default '',
  logo_url text,
  primary_industry_id text not null default 'business-support',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Organization Members
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  invited_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, profile_id)
);

-- 4. Industries Catalog
create table if not exists public.industries (
  id text primary key,
  name text not null,
  display_label text not null,
  short_description text not null,
  system_instruction text not null,
  accent_hex text not null,
  sort_order integer not null default 0,
  suggested_prompts jsonb not null default '[]'::jsonb,
  capabilities jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  industry_id text not null references public.industries(id) on delete restrict,
  title text not null default 'New Conversation',
  summary text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  sources jsonb default '[]'::jsonb,
  model_used text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Knowledge Documents
create table if not exists public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  industry_id text not null references public.industries(id) on delete restrict,
  uploaded_by uuid references public.profiles(id) on delete set null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null,
  status text not null default 'processing' check (status in ('processing', 'indexed', 'failed')),
  error_message text,
  chunk_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Document Chunks
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  industry_id text not null references public.industries(id) on delete restrict,
  chunk_index integer not null,
  content text not null,
  token_estimate integer not null default 0,
  created_at timestamptz not null default now()
);

-- 9. Usage Logs
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  industry_id text references public.industries(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  event_type text not null,
  model_used text,
  prompt_chars integer not null default 0,
  completion_chars integer not null default 0,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  ttft_ms integer not null default 0,
  latency_ms integer not null default 0,
  status text not null default 'ok' check (status in ('ok', 'error', 'aborted')),
  error_code text,
  streaming boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10. Organization Settings
create table if not exists public.organization_settings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  enabled_industries jsonb not null default '[]'::jsonb,
  default_assistant_tone text not null default 'professional',
  allow_member_uploads boolean not null default true,
  retention_days integer not null default 365,
  custom_instructions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_org_members_profile on public.organization_members(profile_id);
create index if not exists idx_org_members_org on public.organization_members(organization_id);
create index if not exists idx_conversations_org_industry on public.conversations(organization_id, industry_id);
create index if not exists idx_messages_conv on public.messages(conversation_id);
create index if not exists idx_kb_docs_org_industry on public.knowledge_documents(organization_id, industry_id);
create index if not exists idx_doc_chunks_org_industry on public.document_chunks(organization_id, industry_id);
create index if not exists idx_usage_logs_org_created on public.usage_logs(organization_id, created_at desc);

-- Helper function for Supabase RLS membership verification
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.profiles p on p.id = m.profile_id
    where m.organization_id = target_org_id
      and p.auth_user_id = auth.uid()
  );
$$;

create or replace function public.is_org_admin(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.profiles p on p.id = m.profile_id
    where m.organization_id = target_org_id
      and p.auth_user_id = auth.uid()
      and m.role in ('owner', 'admin')
  );
$$;

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.industries enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.usage_logs enable row level security;
alter table public.organization_settings enable row level security;

-- Policies
create policy "Industries are readable by authenticated users"
  on public.industries for select to authenticated using (true);

create policy "Users can view and update own profile"
  on public.profiles for select to authenticated using (auth_user_id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update to authenticated using (auth_user_id = auth.uid());

create policy "Members can view their organizations"
  on public.organizations for select to authenticated using (public.is_org_member(id));

create policy "Admins can update their organizations"
  on public.organizations for update to authenticated using (public.is_org_admin(id));

create policy "Members can view org membership"
  on public.organization_members for select to authenticated using (public.is_org_member(organization_id));

create policy "Admins can manage org membership"
  on public.organization_members for all to authenticated using (public.is_org_admin(organization_id));

create policy "Members can access org conversations"
  on public.conversations for all to authenticated using (public.is_org_member(organization_id));

create policy "Members can access org messages"
  on public.messages for all to authenticated using (public.is_org_member(organization_id));

create policy "Members can view org documents"
  on public.knowledge_documents for select to authenticated using (public.is_org_member(organization_id));

create policy "Members can insert org documents"
  on public.knowledge_documents for insert to authenticated with check (public.is_org_member(organization_id));

create policy "Admins can delete org documents"
  on public.knowledge_documents for delete to authenticated using (public.is_org_admin(organization_id));

create policy "Members can view org chunks"
  on public.document_chunks for select to authenticated using (public.is_org_member(organization_id));

create policy "Members can view org usage logs"
  on public.usage_logs for select to authenticated using (public.is_org_member(organization_id));

create policy "Members can view org settings"
  on public.organization_settings for select to authenticated using (public.is_org_member(organization_id));

create policy "Admins can update org settings"
  on public.organization_settings for update to authenticated using (public.is_org_admin(organization_id));
