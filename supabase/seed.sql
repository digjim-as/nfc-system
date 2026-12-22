insert into public.products (sku, name, model, warranty_months)
values ('DIG-SKUFF-001', 'Skuffetand', 'Standard', 24)
on conflict (sku) do nothing;

insert into public.production_orders (order_number, product_id, quantity)
select 'PROD-DEMO-001', id, 100
from public.products
where sku = 'DIG-SKUFF-001'
on conflict (order_number) do nothing;
