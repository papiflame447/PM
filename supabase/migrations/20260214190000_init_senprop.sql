-- SenProp Phase 1 schema + RLS
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','worker')),
  full_name text,
  phone text unique,
  created_at timestamptz default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  address text not null,
  rent_amount numeric(12,2),
  ai_knowledge text,
  house_rules text,
  worker_limit int not null default 2,
  created_at timestamptz default now()
);

create table if not exists public.worker_access (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique (owner_id, worker_id)
);

create table if not exists public.leases (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  tenant_full_name text not null,
  tenant_phone text not null,
  lease_type text not null check (lease_type in ('short','long')),
  status text not null check (status in ('pending_approval','active','inactive','rejected')),
  check_in_code text not null,
  start_date date not null,
  end_date date null,
  contract_url text null,
  approved_at timestamptz null,
  approved_by uuid null references public.profiles(id),
  created_by uuid null references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  amount numeric(12,2) not null,
  method text not null check (method in ('wave','orange_money','cash','bank')),
  proof_url text null,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.audit_media (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  media_type text not null check (media_type in ('id_card','checkin_video','checkout_video','receipt')),
  file_url text not null,
  duration_seconds int null,
  gps_lat float null,
  gps_long float null,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.leases(id) on delete cascade,
  role text not null check (role in ('guest','assistant','system')),
  content text not null,
  created_at timestamptz default now()
);

create index if not exists idx_properties_owner on public.properties(owner_id);
create index if not exists idx_worker_access_owner on public.worker_access(owner_id);
create index if not exists idx_worker_access_worker on public.worker_access(worker_id);
create index if not exists idx_leases_property on public.leases(property_id);
create index if not exists idx_leases_code_phone on public.leases(check_in_code, tenant_phone);
create index if not exists idx_payments_lease on public.payments(lease_id);
create index if not exists idx_audit_media_lease on public.audit_media(lease_id);
create index if not exists idx_ai_logs_lease on public.ai_logs(lease_id);

create or replace function public.enforce_worker_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.worker_access where owner_id = new.owner_id) >= 2 then
    raise exception 'WORKER_LIMIT_REACHED';
  end if;
  return new;
end;
$$;

create trigger trg_worker_limit
before insert on public.worker_access
for each row execute procedure public.enforce_worker_limit();

-- Keep profiles synced for new auth users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, role, full_name)
  values (new.id, 'worker', coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.worker_access enable row level security;
alter table public.leases enable row level security;
alter table public.payments enable row level security;
alter table public.audit_media enable row level security;
alter table public.ai_logs enable row level security;

-- Profiles policies
create policy "profiles self select" on public.profiles for select using (id = auth.uid());
create policy "profiles self update" on public.profiles for update using (id = auth.uid());
create policy "profiles self insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles owner sees worker relation" on public.profiles for select using (
  id = auth.uid() or exists (
    select 1 from public.worker_access wa
    where wa.owner_id = auth.uid() and wa.worker_id = profiles.id
  )
);

-- Properties policies
create policy "owner properties full" on public.properties for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "worker properties read" on public.properties for select using (
  exists (select 1 from public.worker_access wa where wa.owner_id = properties.owner_id and wa.worker_id = auth.uid())
);

-- Worker access policies
create policy "owner worker access crud" on public.worker_access for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "worker read own access" on public.worker_access for select using (worker_id = auth.uid());

-- Leases policies
create policy "owner read owned leases" on public.leases for select using (
  exists (select 1 from public.properties p where p.id = leases.property_id and p.owner_id = auth.uid())
);
create policy "owner update lease status" on public.leases for update using (
  exists (select 1 from public.properties p where p.id = leases.property_id and p.owner_id = auth.uid())
) with check (
  exists (select 1 from public.properties p where p.id = leases.property_id and p.owner_id = auth.uid())
);
create policy "worker insert lease assigned" on public.leases for insert with check (
  created_by = auth.uid() and exists (
    select 1 from public.properties p
    join public.worker_access wa on wa.owner_id = p.owner_id
    where p.id = leases.property_id and wa.worker_id = auth.uid()
  ) and status = 'pending_approval'
);
create policy "worker read lease scope" on public.leases for select using (
  created_by = auth.uid() or exists (
    select 1 from public.properties p
    join public.worker_access wa on wa.owner_id = p.owner_id
    where p.id = leases.property_id and wa.worker_id = auth.uid()
  )
);

-- Workers cannot promote lease status to active
create or replace function public.prevent_worker_lease_activation()
returns trigger
language plpgsql
as $$
declare v_role text;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role = 'worker' and new.status in ('active','rejected') and old.status is distinct from new.status then
    raise exception 'WORKER_CANNOT_APPROVE';
  end if;
  return new;
end;
$$;

create trigger trg_worker_cannot_approve
before update on public.leases
for each row execute procedure public.prevent_worker_lease_activation();

-- shared visibility helper predicate for lease-related tables
create policy "payments read owner worker" on public.payments for select using (
  exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = payments.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);
create policy "payments insert owner worker" on public.payments for insert with check (
  created_by = auth.uid() and exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = payments.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);

create policy "audit media read owner worker" on public.audit_media for select using (
  exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = audit_media.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);
create policy "audit media insert owner worker" on public.audit_media for insert with check (
  created_by = auth.uid() and exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = audit_media.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);

create policy "ai logs read owner worker" on public.ai_logs for select using (
  exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = ai_logs.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);
create policy "ai logs insert owner worker" on public.ai_logs for insert with check (
  exists (
    select 1 from public.leases l
    join public.properties p on p.id = l.property_id
    left join public.worker_access wa on wa.owner_id = p.owner_id
    where l.id = ai_logs.lease_id and (p.owner_id = auth.uid() or wa.worker_id = auth.uid() or l.created_by = auth.uid())
  )
);
