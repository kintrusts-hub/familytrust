-- Logs public-tier Kira chat widget conversations (app/src/app/api/kira/chat/
-- route.ts), keyed by an anonymous per-browser-tab session id (sessionStorage
-- client-side — no user_id, this tier has no account access at all). Purpose
-- is purely to review what visitors actually ask, to inform whether an
-- account-aware tier is worth building later. Only the service role ever
-- reads or writes this table, so RLS is left with no policies (deny-all to
-- anon/authenticated; service role bypasses RLS entirely).
create table kira_conversations (
  id uuid primary key default gen_random_uuid(),
  session_id text not null unique,
  messages jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table kira_conversations enable row level security;

create or replace function public.set_kira_conversations_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger kira_conversations_set_updated_at
before update on kira_conversations
for each row execute function public.set_kira_conversations_updated_at();
