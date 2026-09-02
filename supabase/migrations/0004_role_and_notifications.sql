-- RentSmart Dubai — role column + notifications
-- Adds profiles.role (tenant|landlord) and a notifications table for
-- in-app reminders (cheques due/overdue, maintenance SLA at-risk/breached).
-- See ARCHITECTURE.md for why "derived in dashboard query" was NOT chosen
-- and a stored notifications table + on-demand refresh function was used
-- instead of pg_cron.

-- ─────────────────────────────────────────────────────────────────────────
-- profiles.role
-- ─────────────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists role text not null default 'tenant' check (role in ('tenant', 'landlord'));

-- Allow role to be captured at signup via auth metadata too.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    coalesce(new.raw_user_meta_data->>'role', 'tenant')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────
-- Landlord read-only visibility into tenancies/maintenance requests on
-- properties they own (additive policies; tenant-owns-their-rows policies
-- from 0001 are unaffected).
-- ─────────────────────────────────────────────────────────────────────────
create policy "tenancies_select_landlord" on public.tenancies
  for select using (
    property_id in (select id from public.properties where owner_id = auth.uid())
  );

create policy "maintenance_select_landlord" on public.maintenance_requests
  for select using (
    tenancy_id in (
      select t.id from public.tenancies t
      join public.properties p on p.id = t.property_id
      where p.owner_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────────────────
-- notifications
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('cheque_due_soon', 'cheque_overdue', 'maintenance_at_risk', 'maintenance_breached')),
  title text not null,
  body text,
  read boolean not null default false,
  related_id uuid,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "notifications_select_own" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications_insert_own" on public.notifications
  for insert with check (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications_delete_own" on public.notifications
  for delete using (auth.uid() = user_id);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

-- ─────────────────────────────────────────────────────────────────────────
-- refresh_notifications_for_user(uuid) — pragmatic "check and create"
-- routine (see ARCHITECTURE.md). Called from the app (server-side, on
-- dashboard/notifications load) for the current auth.uid() rather than via
-- pg_cron, so it works reliably without any scheduled-job configuration
-- and always reflects the latest cheque/maintenance state. It is
-- idempotent: it will not create a duplicate notification for the same
-- related_id + type.
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.refresh_notifications_for_user(p_user_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_user_id is null or p_user_id <> auth.uid() then
    raise exception 'not authorized';
  end if;

  -- Cheques due within 7 days (not yet paid/bounced).
  insert into public.notifications (user_id, type, title, body, related_id)
  select
    c.tenant_id,
    'cheque_due_soon',
    'Cheque #' || c.cheque_number || ' due soon',
    'Cheque #' || c.cheque_number || ' for AED ' || c.amount || ' is due on ' || to_char(c.due_date, 'YYYY-MM-DD') || '.',
    c.id
  from public.cheques c
  where c.tenant_id = p_user_id
    and c.status not in ('paid', 'bounced')
    and c.due_date >= current_date
    and c.due_date <= current_date + interval '7 days'
    and not exists (
      select 1 from public.notifications n
      where n.related_id = c.id and n.type = 'cheque_due_soon'
    );

  -- Overdue cheques.
  insert into public.notifications (user_id, type, title, body, related_id)
  select
    c.tenant_id,
    'cheque_overdue',
    'Cheque #' || c.cheque_number || ' is overdue',
    'Cheque #' || c.cheque_number || ' for AED ' || c.amount || ' was due on ' || to_char(c.due_date, 'YYYY-MM-DD') || ' and has not been marked paid.',
    c.id
  from public.cheques c
  where c.tenant_id = p_user_id
    and c.status not in ('paid', 'bounced')
    and c.due_date < current_date
    and not exists (
      select 1 from public.notifications n
      where n.related_id = c.id and n.type = 'cheque_overdue'
    );

  -- Maintenance requests approaching SLA (within 4 hours of sla_due_at).
  insert into public.notifications (user_id, type, title, body, related_id)
  select
    m.tenant_id,
    'maintenance_at_risk',
    'Maintenance request approaching SLA: ' || m.title,
    'Request "' || m.title || '" is due by ' || to_char(m.sla_due_at, 'YYYY-MM-DD HH24:MI') || '.',
    m.id
  from public.maintenance_requests m
  where m.tenant_id = p_user_id
    and m.status <> 'done'
    and m.sla_due_at is not null
    and m.sla_due_at >= now()
    and m.sla_due_at <= now() + interval '4 hours'
    and not exists (
      select 1 from public.notifications n
      where n.related_id = m.id and n.type = 'maintenance_at_risk'
    );

  -- Maintenance requests past SLA.
  insert into public.notifications (user_id, type, title, body, related_id)
  select
    m.tenant_id,
    'maintenance_breached',
    'Maintenance SLA breached: ' || m.title,
    'Request "' || m.title || '" missed its SLA target of ' || to_char(m.sla_due_at, 'YYYY-MM-DD HH24:MI') || '.',
    m.id
  from public.maintenance_requests m
  where m.tenant_id = p_user_id
    and m.status <> 'done'
    and m.sla_due_at is not null
    and m.sla_due_at < now()
    and not exists (
      select 1 from public.notifications n
      where n.related_id = m.id and n.type = 'maintenance_breached'
    );
end;
$$;

grant execute on function public.refresh_notifications_for_user(uuid) to authenticated;
