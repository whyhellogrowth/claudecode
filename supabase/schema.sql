-- Agency OS — Supabase Schema
-- Run this in your Supabase SQL editor on project: jflumzefurbvsvuuyliq

-- Clients (= Plusvibe workspaces)
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  plusvibe_workspace_id text unique not null,
  name text not null,
  slug text unique not null,
  status text default 'ACTIVE',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Campaigns
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  plusvibe_id text unique not null,
  client_id uuid references clients(id) on delete cascade,
  name text not null,
  status text,
  campaign_type text,
  parent_campaign_id uuid references campaigns(id),
  lead_count int default 0,
  sent_count int default 0,
  replied_count int default 0,
  positive_reply_count int default 0,
  bounced_count int default 0,
  unsubscribed_count int default 0,
  completed_lead_count int default 0,
  lead_contacted_count int default 0,
  plusvibe_created_at timestamptz,
  synced_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Email accounts (mailboxes)
create table if not exists email_accounts (
  id uuid primary key default gen_random_uuid(),
  plusvibe_id text unique not null,
  client_id uuid references clients(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  status text,
  warmup_status text,
  provider text,
  daily_limit int,
  sending_gap_minutes int,
  custom_domain text,
  health_7d float,
  bounce_rate_3d float,
  reply_rate_7d float,
  emails_sent_today int default 0,
  warmup_sent_today int default 0,
  synced_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Leads
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  plusvibe_id text,
  client_id uuid references clients(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  company text,
  domain text,
  mobile text,
  plusvibe_status text,
  plusvibe_label text,
  times_contacted int default 0,
  first_contacted_at timestamptz,
  last_contacted_at timestamptz,
  notes text,
  custom_fields jsonb default '{}',
  is_public bool default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(client_id, email)
);

-- Lead campaign history (new vs recycled tracking)
create table if not exists lead_campaign_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  campaign_id uuid references campaigns(id),
  client_id uuid references clients(id),
  first_contacted_at timestamptz,
  last_event_at timestamptz,
  emails_received int default 0,
  unique(lead_id, campaign_id)
);

-- Email events
create table if not exists email_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id),
  campaign_id uuid references campaigns(id),
  lead_id uuid references leads(id),
  email_account_id uuid references email_accounts(id),
  event_type text not null,
  plusvibe_lead_id text,
  lead_email text,
  subject text,
  sequence_step int,
  reply_label text,
  is_recycled_lead bool,
  occurred_at timestamptz,
  received_at timestamptz default now()
);

-- Daily campaign stats snapshots
create table if not exists campaign_stats_daily (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references campaigns(id) on delete cascade,
  client_id uuid references clients(id),
  date date not null,
  sent_count int default 0,
  replied_count int default 0,
  positive_reply_count int default 0,
  bounced_count int default 0,
  open_count int default 0,
  new_lead_sent int default 0,
  recycled_lead_sent int default 0,
  synced_at timestamptz default now(),
  unique(campaign_id, date)
);

-- Daily mailbox stats snapshots
create table if not exists mailbox_stats_daily (
  id uuid primary key default gen_random_uuid(),
  email_account_id uuid references email_accounts(id) on delete cascade,
  client_id uuid references clients(id),
  date date not null,
  sent_count int default 0,
  warmup_sent_count int default 0,
  reply_count int default 0,
  bounce_count int default 0,
  synced_at timestamptz default now(),
  unique(email_account_id, date)
);

-- Raw webhook log
create table if not exists webhook_events_raw (
  id uuid primary key default gen_random_uuid(),
  event_type text,
  plusvibe_workspace_id text,
  plusvibe_campaign_id text,
  payload jsonb not null,
  processed bool default false,
  received_at timestamptz default now()
);

-- Invoices
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  invoice_number text,
  status text default 'DRAFT',
  amount_cents int not null,
  currency text default 'USD',
  due_date date,
  sent_at timestamptz,
  paid_at timestamptz,
  line_items jsonb default '[]',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Prospects (Sales Room CRM)
create table if not exists prospects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id),
  contact_name text,
  company_name text,
  domain text,
  email text,
  status text default 'OUTREACH',
  public_slug text unique,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Proposals
create table if not exists proposals (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid references prospects(id) on delete cascade,
  ninety_day_plan text,
  strategy_overview text,
  pricing jsonb default '{}',
  roi_params jsonb default '{}',
  is_published bool default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes
create index if not exists idx_campaigns_client on campaigns(client_id, status);
create index if not exists idx_email_accounts_client on email_accounts(client_id, status);
create index if not exists idx_leads_client_label on leads(client_id, plusvibe_label);
create index if not exists idx_leads_client_email on leads(client_id, email);
create index if not exists idx_email_events_client on email_events(client_id, event_type, occurred_at);
create index if not exists idx_email_events_campaign on email_events(campaign_id, occurred_at);
create index if not exists idx_campaign_stats_daily on campaign_stats_daily(campaign_id, date);
create index if not exists idx_mailbox_stats_daily on mailbox_stats_daily(email_account_id, date);
create index if not exists idx_invoices_client on invoices(client_id, status);
