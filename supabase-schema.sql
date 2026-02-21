-- DEEPSEEK VOID v2 — RASA CALM TRACKER SCHEMA
-- Run in Supabase SQL Editor → New query → Run

-- EVENTS: append-only tracker log
create table if not exists events (
  id          bigserial primary key,
  sender_id   text        not null,
  event_type  text        not null,
  data        jsonb       not null default '{}',
  timestamp   timestamptz not null default now()
);
create index if not exists events_sender_ts on events(sender_id, timestamp asc);
create index if not exists events_type      on events(event_type);

-- SLOTS: persistent cross-session memory (never expires)
create table if not exists slots (
  sender_id   text        not null,
  name        text        not null,
  value       jsonb,
  updated_at  timestamptz not null default now(),
  primary key (sender_id, name)
);
create index if not exists slots_sender on slots(sender_id);

-- SESSIONS: user preference metadata
create table if not exists sessions (
  user_id    text primary key,
  data       jsonb,
  updated_at timestamptz default now()
);

-- LOGS: forensic audit trail (separate from conversation events)
create table if not exists logs (
  id          bigserial primary key,
  user_id     text        not null default 'system',
  event_type  text        not null,
  level       text        not null default 'info',
  payload     jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists logs_user_ts on logs(user_id, created_at desc);
create index if not exists logs_level   on logs(level) where level in ('warn','error','fatal');

-- VIEW: current slot state per user
create or replace view current_slots as
  select sender_id, name, value, updated_at from slots order by sender_id, name;

-- VIEW: conversation summary
create or replace view conversation_summary as
  select
    sender_id,
    count(*) as total_events,
    count(*) filter (where event_type = 'user_message') as user_turns,
    count(*) filter (where event_type = 'bot_response') as bot_turns,
    min(timestamp) as first_event,
    max(timestamp) as last_event
  from events group by sender_id;
