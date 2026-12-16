alter table public.pi_product_offers add column if not exists shipping_known boolean not null default true;
alter table public.pi_product_price_history add column if not exists shipping_known boolean not null default true;

create or replace function public.pi_product_capture_price_history()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
begin
 if tg_op='INSERT' or new.price_minor is distinct from old.price_minor
  or new.shipping_minor is distinct from old.shipping_minor
  or new.shipping_known is distinct from old.shipping_known
  or new.list_price_minor is distinct from old.list_price_minor
  or new.currency is distinct from old.currency
  or new.condition is distinct from old.condition then
  insert into public.pi_product_price_history(product_id,offer_id,source_id,observed_at,price_minor,shipping_minor,shipping_known,list_price_minor,currency,condition)
  values(new.product_id,new.id,new.source_id,new.observed_at,new.price_minor,new.shipping_minor,new.shipping_known,new.list_price_minor,new.currency,new.condition);
 end if;
 return new;
end $$;

create or replace function public.pi_product_enqueue_alert_on_price_change()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
begin
 if tg_op='INSERT' or new.price_minor is distinct from old.price_minor
  or new.shipping_minor is distinct from old.shipping_minor
  or new.shipping_known is distinct from old.shipping_known
  or new.currency is distinct from old.currency
  or new.condition is distinct from old.condition then
  perform pgmq.send('pi_product_alerts',jsonb_build_object('offer_id',new.id,'product_id',new.product_id,'previous_price_minor',case when tg_op='INSERT' then null else old.price_minor end,'price_minor',new.price_minor,'observed_at',new.observed_at));
 end if;
 return new;
end $$;
