-- Admin/staff roles + household role labels.

-- ── Admin/staff roles ─────────────────────────────────────────────────────
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- Same recursion-safe pattern as 0004: an admin-check helper in a
-- non-exposed schema, reused across every table that needs an
-- "admins can see everything" policy.
create or replace function private.current_user_is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create policy "users can view own profile" on profiles
  for select using (id = auth.uid());

create policy "admins can view all profiles" on profiles
  for select using (private.current_user_is_admin());

-- Auto-create a profile row (defaulting to 'customer') whenever a new
-- Supabase Auth user is created, so every user has exactly one profile row
-- without the app having to remember to insert one.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Let admins see all plans/orders (additive to the existing owner-only
-- policies — Postgres RLS OR's multiple policies for the same command).
create policy "admins can view all plans" on plans
  for select using (private.current_user_is_admin());

create policy "admins can view all orders" on orders
  for select using (private.current_user_is_admin());

-- ── Household role labels ────────────────────────────────────────────────
-- Schema prep only — no household invite/link flow exists yet
-- (WILLS_REQUIREMENTS.md §11 hybrid model isn't fully built). 'primary' is
-- the account that created the household; 'member' is a linked spouse.
alter table household_members add column role text not null default 'member' check (role in ('primary', 'member'));
