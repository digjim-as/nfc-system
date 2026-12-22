create extension if not exists pgcrypto;

create type public.app_role as enum ('production', 'warehouse', 'office', 'service', 'dealer', 'administrator');
create type public.unit_status as enum ('produced', 'in_stock', 'picked', 'shipped', 'warranty_registered', 'service', 'discarded');
create type public.event_type as enum ('produced', 'tag_assigned', 'tag_replaced', 'tag_discarded', 'stock_registered', 'picked', 'ready_to_ship', 'shipped', 'warranty_registered', 'service', 'copy_detected', 'scanned');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  model text not null,
  warranty_months integer not null check (warranty_months > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  serial_number text not null unique,
  status public.unit_status not null default 'produced',
  production_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  uid text not null unique,
  written_url text,
  locked boolean not null default false,
  discarded boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.tag_assignments (
  id uuid primary key default gen_random_uuid(),
  tag_id uuid not null references public.tags(id) on delete restrict,
  unit_id uuid not null references public.units(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz,
  reason text,
  check (unassigned_at is null or unassigned_at >= assigned_at)
);

create table public.production_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  status text not null default 'open' check (status in ('open', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.production_order_units (
  production_order_id uuid not null references public.production_orders(id) on delete restrict,
  unit_id uuid not null unique references public.units(id) on delete restrict,
  primary key (production_order_id, unit_id)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete restrict,
  type public.event_type not null,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  order_id uuid,
  location text,
  note text,
  created_at timestamptz not null default now()
);

create unique index tags_written_url_unique on public.tags(written_url) where written_url is not null;
create unique index tag_assignments_one_active_unit on public.tag_assignments(unit_id) where unassigned_at is null;
create unique index tag_assignments_one_active_tag on public.tag_assignments(tag_id) where unassigned_at is null;
create index units_product_idx on public.units(product_id);
create index events_unit_time_idx on public.events(unit_id, occurred_at desc);

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid() and p.active
  limit 1;
$$;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.units enable row level security;
alter table public.tags enable row level security;
alter table public.tag_assignments enable row level security;
alter table public.production_orders enable row level security;
alter table public.production_order_units enable row level security;
alter table public.events enable row level security;

create policy profiles_select_own_or_admin on public.profiles
for select to authenticated
using (id = auth.uid() or public.current_app_role() = 'administrator');

create policy authenticated_read_products on public.products
for select to authenticated
using (public.current_app_role() is not null);

create policy authenticated_read_units on public.units
for select to authenticated
using (public.current_app_role() in ('production', 'warehouse', 'office', 'service', 'administrator'));

create policy authenticated_read_tags on public.tags
for select to authenticated
using (public.current_app_role() in ('production', 'warehouse', 'office', 'service', 'administrator'));

create policy authenticated_read_tag_assignments on public.tag_assignments
for select to authenticated
using (public.current_app_role() in ('production', 'warehouse', 'office', 'service', 'administrator'));

create policy production_read_production_orders on public.production_orders
for select to authenticated
using (public.current_app_role() in ('production', 'administrator'));

create policy production_read_production_order_units on public.production_order_units
for select to authenticated
using (public.current_app_role() in ('production', 'administrator'));

create policy authenticated_read_events on public.events
for select to authenticated
using (public.current_app_role() in ('production', 'warehouse', 'office', 'service', 'administrator'));

revoke all on public.profiles, public.products, public.units, public.tags,
  public.tag_assignments, public.production_orders, public.production_order_units,
  public.events from anon, authenticated;

grant select on public.profiles, public.products, public.units, public.tags,
  public.tag_assignments, public.production_orders, public.production_order_units,
  public.events to authenticated;

create or replace function public.list_products()
returns table (id uuid, sku text, name text, model text, warranty_months integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.sku, p.name, p.model, p.warranty_months
  from public.products p
  where p.active and public.current_app_role() is not null;
$$;

create or replace function public.list_production_orders()
returns table (id uuid, order_number text, product_id uuid, quantity integer, status text, produced_count integer)
language sql
stable
security definer
set search_path = public
as $$
  select po.id, po.order_number, po.product_id, po.quantity, po.status,
    count(pou.unit_id)::integer as produced_count
  from public.production_orders po
  left join public.production_order_units pou on pou.production_order_id = po.id
  where public.current_app_role() in ('production', 'administrator')
  group by po.id;
$$;

create or replace function public.register_production(
  p_uid text,
  p_unit_id uuid,
  p_customer_url text,
  p_product_id uuid,
  p_serial_number text,
  p_production_order_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role public.app_role := public.current_app_role();
  v_tag_id uuid;
  v_quantity integer;
  v_produced integer;
begin
  if v_role is null or v_role not in ('production', 'administrator') then
    raise exception 'utilstrekkelig_rolle';
  end if;
  if p_uid is null or length(trim(p_uid)) = 0 then
    raise exception 'mangler_brik_uid';
  end if;
  if p_unit_id is null or p_customer_url is null or p_customer_url !~ '^https://'
    or position(p_unit_id::text in p_customer_url) = 0 then
    raise exception 'ugyldig_kundeside_url';
  end if;
  if p_serial_number is null or length(trim(p_serial_number)) = 0 then
    raise exception 'mangler_serienummer';
  end if;
  if not exists (select 1 from public.products where id = p_product_id and active) then
    raise exception 'ukjent_produkt';
  end if;
  if exists (select 1 from public.units where serial_number = p_serial_number and id <> p_unit_id) then
    raise exception 'serienummer_finnes';
  end if;
  if exists (select 1 from public.tags where written_url = p_customer_url and uid <> p_uid) then
    raise exception 'mulig_kopi';
  end if;
  if p_production_order_id is not null then
    select po.quantity into v_quantity
    from public.production_orders po
    where po.id = p_production_order_id and po.product_id = p_product_id and po.status = 'open';
    if v_quantity is null then
      raise exception 'ugyldig_produktionsordre';
    end if;
    select count(*)::integer into v_produced
    from public.production_order_units pou
    where pou.production_order_id = p_production_order_id;
    if v_produced >= v_quantity then
      raise exception 'produktionsordre_fuld';
    end if;
  end if;
  if exists (select 1 from public.units where id = p_unit_id) then
    if exists (
      select 1
      from public.units u
      join public.tag_assignments ta on ta.unit_id = u.id and ta.unassigned_at is null
      join public.tags t on t.id = ta.tag_id
      where u.id = p_unit_id and u.product_id = p_product_id and u.serial_number = p_serial_number
        and t.uid = p_uid and t.written_url = p_customer_url
    ) then
      return p_unit_id;
    end if;
    raise exception 'enhed_id_finnes';
  end if;

  select t.id into v_tag_id from public.tags t where t.uid = p_uid;
  if v_tag_id is null then
    v_tag_id := gen_random_uuid();
    insert into public.tags (id, uid, written_url, locked)
    values (v_tag_id, p_uid, p_customer_url, true);
  else
    if exists (select 1 from public.tags where id = v_tag_id and discarded) then
      raise exception 'brikken_er_kasseret';
    end if;
    if exists (select 1 from public.tags where id = v_tag_id and written_url is not null and written_url <> p_customer_url) then
      raise exception 'mulig_kopi';
    end if;
    if exists (select 1 from public.tag_assignments where tag_id = v_tag_id and unassigned_at is null) then
      raise exception 'brikken_er_tilknyttet';
    end if;
    update public.tags set written_url = p_customer_url, locked = true where id = v_tag_id;
  end if;

  insert into public.units (id, product_id, serial_number, status, production_date)
  values (p_unit_id, p_product_id, p_serial_number, 'produced', current_date);
  insert into public.tag_assignments (tag_id, unit_id, reason)
  values (v_tag_id, p_unit_id, 'production');
  insert into public.events (unit_id, type, actor_id, order_id, note)
  values (p_unit_id, 'produced', auth.uid(), p_production_order_id, 'Produktion registreret');

  if p_production_order_id is not null then
    insert into public.production_order_units (production_order_id, unit_id)
    values (p_production_order_id, p_unit_id);
  end if;

  return p_unit_id;
end;
$$;

create or replace function public.register_stock(p_unit_id uuid, p_location text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role public.app_role := public.current_app_role();
  v_updated uuid;
begin
  if v_role is null or v_role not in ('warehouse', 'administrator') then
    raise exception 'utilstrekkelig_rolle';
  end if;
  if p_location is null or length(trim(p_location)) = 0 then
    raise exception 'mangler_placering';
  end if;
  update public.units
  set status = 'in_stock'
  where id = p_unit_id and status in ('produced', 'in_stock')
  returning id into v_updated;
  if v_updated is null then
    if exists (select 1 from public.units where id = p_unit_id) then
      raise exception 'enheden_kan_ikke_registreres_pa_lager';
    end if;
    raise exception 'ukendt_enhed';
  end if;
  insert into public.events (unit_id, type, actor_id, location, note)
  values (p_unit_id, 'stock_registered', auth.uid(), p_location, 'Registreret på lager');
  return p_unit_id;
end;
$$;

create or replace function public.lookup_unit(p_uid text)
returns table (
  unit_id uuid,
  serial_number text,
  product_sku text,
  product_name text,
  unit_status public.unit_status,
  production_date date,
  tag_uid text,
  written_url text,
  location text,
  last_event_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.current_app_role() is null or public.current_app_role() not in ('production', 'warehouse', 'service', 'office', 'administrator') then
    raise exception 'utilstrekkelig_rolle';
  end if;
  if not exists (select 1 from public.tags where uid = p_uid) then
    raise exception 'ukendt_brik';
  end if;
  return query
  select u.id, u.serial_number, p.sku, p.name, u.status, u.production_date,
    t.uid, t.written_url,
    (select e.location from public.events e
      where e.unit_id = u.id and e.location is not null
      order by e.occurred_at desc limit 1),
    (select max(e.occurred_at) from public.events e where e.unit_id = u.id)
  from public.units u
  join public.products p on p.id = u.product_id
  join public.tag_assignments ta on ta.unit_id = u.id and ta.unassigned_at is null
  join public.tags t on t.id = ta.tag_id
  where t.uid = p_uid;
end;
$$;

create or replace function public.list_unit_events(p_unit_id uuid)
returns table (event_id uuid, type public.event_type, occurred_at timestamptz, actor_name text, location text, note text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.current_app_role() is null or public.current_app_role() not in ('production', 'warehouse', 'service', 'office', 'administrator') then
    raise exception 'utilstrekkelig_rolle';
  end if;
  return query
  select e.id, e.type, e.occurred_at, coalesce(pr.full_name, 'System'), e.location, e.note
  from public.events e
  left join public.profiles pr on pr.id = e.actor_id
  where e.unit_id = p_unit_id
  order by e.occurred_at desc;
end;
$$;

revoke all on function public.current_app_role() from public, anon, authenticated;
revoke all on function public.list_products() from public, anon, authenticated;
revoke all on function public.list_production_orders() from public, anon, authenticated;
revoke all on function public.register_production(text, uuid, text, uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.register_stock(uuid, text) from public, anon, authenticated;
revoke all on function public.lookup_unit(text) from public, anon, authenticated;
revoke all on function public.list_unit_events(uuid) from public, anon, authenticated;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.list_products() to authenticated;
grant execute on function public.list_production_orders() to authenticated;
grant execute on function public.register_production(text, uuid, text, uuid, text, uuid) to authenticated;
grant execute on function public.register_stock(uuid, text) to authenticated;
grant execute on function public.lookup_unit(text) to authenticated;
grant execute on function public.list_unit_events(uuid) to authenticated;
