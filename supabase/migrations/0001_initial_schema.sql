-- RentSmart Dubai — initial schema
-- Tables: profiles, properties, tenancies, cheques, maintenance_requests,
--         ejari_tasks, contract_reviews, area_prices
-- All tables have Row Level Security enabled with tenant-owns-their-rows policies.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────
-- profiles
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en','ar','fa','hi','ru','de')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────
-- properties
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  address text not null,
  area text not null,
  unit_type text not null check (unit_type in ('apartment','villa','townhouse')),
  bedrooms text not null check (bedrooms in ('studio','1','2','3','4','5')),
  size_sqft numeric,
  created_at timestamptz not null default now()
);

alter table public.properties enable row level security;

create policy "properties_select_own" on public.properties
  for select using (auth.uid() = owner_id);
create policy "properties_insert_own" on public.properties
  for insert with check (auth.uid() = owner_id);
create policy "properties_update_own" on public.properties
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "properties_delete_own" on public.properties
  for delete using (auth.uid() = owner_id);

-- ─────────────────────────────────────────────────────────────────────────
-- tenancies
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.tenancies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  landlord_name text,
  annual_rent numeric not null check (annual_rent > 0),
  start_date date not null,
  end_date date not null,
  ejari_number text,
  created_at timestamptz not null default now(),
  constraint tenancies_dates_check check (end_date > start_date)
);

alter table public.tenancies enable row level security;

create policy "tenancies_select_own" on public.tenancies
  for select using (auth.uid() = tenant_id);
create policy "tenancies_insert_own" on public.tenancies
  for insert with check (auth.uid() = tenant_id);
create policy "tenancies_update_own" on public.tenancies
  for update using (auth.uid() = tenant_id) with check (auth.uid() = tenant_id);
create policy "tenancies_delete_own" on public.tenancies
  for delete using (auth.uid() = tenant_id);

-- ─────────────────────────────────────────────────────────────────────────
-- cheques
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.cheques (
  id uuid primary key default gen_random_uuid(),
  tenancy_id uuid not null references public.tenancies(id) on delete cascade,
  tenant_id uuid not null references auth.users(id) on delete cascade,
  cheque_number int not null check (cheque_number > 0),
  amount numeric not null check (amount > 0),
  due_date date not null,
  bank_name text,
  status text not null default 'upcoming' check (status in ('upcoming','due_soon','paid','overdue','bounced')),
  created_at timestamptz not null default now()
);

alter table public.cheques enable row level security;

create policy "cheques_select_own" on public.cheques
  for select using (auth.uid() = tenant_id);
create policy "cheques_insert_own" on public.cheques
  for insert with check (auth.uid() = tenant_id);
create policy "cheques_update_own" on public.cheques
  for update using (auth.uid() = tenant_id) with check (auth.uid() = tenant_id);
create policy "cheques_delete_own" on public.cheques
  for delete using (auth.uid() = tenant_id);

create index if not exists cheques_tenant_due_date_idx on public.cheques (tenant_id, due_date);

-- ─────────────────────────────────────────────────────────────────────────
-- maintenance_requests
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references auth.users(id) on delete cascade,
  tenancy_id uuid references public.tenancies(id) on delete set null,
  title text not null,
  description text,
  category text not null check (category in ('plumbing','electrical','ac','appliance','structural','pest','other')),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','done')),
  photo_urls text[] not null default '{}',
  sla_due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.maintenance_requests enable row level security;

create policy "maintenance_select_own" on public.maintenance_requests
  for select using (auth.uid() = tenant_id);
create policy "maintenance_insert_own" on public.maintenance_requests
  for insert with check (auth.uid() = tenant_id);
create policy "maintenance_update_own" on public.maintenance_requests
  for update using (auth.uid() = tenant_id) with check (auth.uid() = tenant_id);
create policy "maintenance_delete_own" on public.maintenance_requests
  for delete using (auth.uid() = tenant_id);

-- ─────────────────────────────────────────────────────────────────────────
-- ejari_tasks
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.ejari_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references auth.users(id) on delete cascade,
  tenancy_id uuid references public.tenancies(id) on delete set null,
  status text not null default 'not_started' check (status in ('not_started','in_progress','submitted','completed')),
  property_address text,
  landlord_name text,
  tenant_name text,
  rent_amount numeric,
  start_date date,
  end_date date,
  documents jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ejari_tasks enable row level security;

create policy "ejari_select_own" on public.ejari_tasks
  for select using (auth.uid() = tenant_id);
create policy "ejari_insert_own" on public.ejari_tasks
  for insert with check (auth.uid() = tenant_id);
create policy "ejari_update_own" on public.ejari_tasks
  for update using (auth.uid() = tenant_id) with check (auth.uid() = tenant_id);
create policy "ejari_delete_own" on public.ejari_tasks
  for delete using (auth.uid() = tenant_id);

-- ─────────────────────────────────────────────────────────────────────────
-- contract_reviews
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.contract_reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references auth.users(id) on delete cascade,
  file_url text not null,
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  overall_risk text check (overall_risk in ('low','medium','high')),
  clauses jsonb not null default '[]'::jsonb,
  risks jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.contract_reviews enable row level security;

create policy "contract_reviews_select_own" on public.contract_reviews
  for select using (auth.uid() = tenant_id);
create policy "contract_reviews_insert_own" on public.contract_reviews
  for insert with check (auth.uid() = tenant_id);
create policy "contract_reviews_update_own" on public.contract_reviews
  for update using (auth.uid() = tenant_id) with check (auth.uid() = tenant_id);
create policy "contract_reviews_delete_own" on public.contract_reviews
  for delete using (auth.uid() = tenant_id);

-- ─────────────────────────────────────────────────────────────────────────
-- area_prices — publicly readable reference data (RERA market averages)
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.area_prices (
  id uuid primary key default gen_random_uuid(),
  area text not null,
  unit_type text not null check (unit_type in ('apartment','villa','townhouse')),
  bedrooms text not null check (bedrooms in ('studio','1','2','3','4','5')),
  average_annual_rent numeric not null check (average_annual_rent > 0),
  updated_at timestamptz not null default now(),
  unique (area, unit_type, bedrooms)
);

alter table public.area_prices enable row level security;

-- Reference/pricing data is public read-only; writes are restricted to
-- the service role (used by admin scripts / future ingestion jobs).
create policy "area_prices_public_read" on public.area_prices
  for select using (true);

create index if not exists area_prices_lookup_idx
  on public.area_prices (area, unit_type, bedrooms);
