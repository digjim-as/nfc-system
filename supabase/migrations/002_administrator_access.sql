alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.units enable row level security;
alter table public.tags enable row level security;
alter table public.tag_assignments enable row level security;
alter table public.production_orders enable row level security;
alter table public.production_order_units enable row level security;
alter table public.events enable row level security;

grant select, insert, update, delete on public.profiles, public.products, public.units,
  public.tags, public.tag_assignments, public.production_orders,
  public.production_order_units, public.events to authenticated;

drop policy if exists administrator_all_profiles on public.profiles;
create policy administrator_all_profiles on public.profiles
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_products on public.products;
create policy administrator_all_products on public.products
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_units on public.units;
create policy administrator_all_units on public.units
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_tags on public.tags;
create policy administrator_all_tags on public.tags
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_tag_assignments on public.tag_assignments;
create policy administrator_all_tag_assignments on public.tag_assignments
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_production_orders on public.production_orders;
create policy administrator_all_production_orders on public.production_orders
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_production_order_units on public.production_order_units;
create policy administrator_all_production_order_units on public.production_order_units
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');

drop policy if exists administrator_all_events on public.events;
create policy administrator_all_events on public.events
for all to authenticated
using (public.current_app_role() = 'administrator')
with check (public.current_app_role() = 'administrator');
