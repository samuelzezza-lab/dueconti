-- Product-price monitoring foundation. Additive only; existing Portale Italia monitors remain intact.
create extension if not exists pgmq;
do $$
begin
  if not exists (select 1 from pgmq.list_queues() where queue_name='pi_product_refresh') then
    perform pgmq.create('pi_product_refresh');
  end if;
  if not exists (select 1 from pgmq.list_queues() where queue_name='pi_product_alerts') then
    perform pgmq.create('pi_product_alerts');
  end if;
end $$;

alter table public.pi_engine_sources drop constraint if exists pi_engine_sources_connector_check;
alter table public.pi_engine_sources add constraint pi_engine_sources_connector_check
check (connector = any (array['prezzi_in_vista','official_directory','json_feed','public_search','manual','ebay_browse','keepa_api','awin_feed','tradetracker_soap','kelkoo_search','kelkoo_feed']));

create table if not exists public.pi_products (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 2 and 240),
 brand text, model text,
 category text not null default 'other' check (category in ('computers','components','phones','tv_audio','home_appliances','furniture','sofas','home','other')),
 normalized_title text not null,
 image_url text check (image_url is null or image_url ~ '^https://'),
 attributes jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists pi_products_normalized_title_idx on public.pi_products using gin (to_tsvector('simple', normalized_title));
create index if not exists pi_products_brand_model_idx on public.pi_products (lower(brand), lower(model)) where brand is not null and model is not null;

create table if not exists public.pi_product_identifiers (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.pi_products(id) on delete cascade,
 scheme text not null check (scheme in ('GTIN','EAN','UPC','ASIN','MPN','EPID')),
 value text not null check (char_length(value) between 2 and 80),
 normalized_value text not null check (char_length(normalized_value) between 2 and 120),
 brand text,
 created_at timestamptz not null default now(),
 unique (scheme, normalized_value)
);
create index if not exists pi_product_identifiers_product_idx on public.pi_product_identifiers(product_id);
create index if not exists pi_product_identifiers_gtin_idx on public.pi_product_identifiers(normalized_value) where scheme in ('GTIN','EAN','UPC');

create table if not exists public.pi_product_offers (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.pi_products(id) on delete cascade,
 source_id uuid not null references public.pi_engine_sources(id) on delete restrict,
 external_offer_key text not null check (char_length(external_offer_key) between 2 and 240),
 merchant_key text,
 merchant_name text not null check (char_length(merchant_name) between 1 and 160),
 offer_title text not null check (char_length(offer_title) between 2 and 300),
 condition text not null default 'unknown' check (condition in ('new','used','refurbished','open_box','unknown')),
 price_minor bigint not null check (price_minor > 0),
 shipping_minor bigint not null default 0 check (shipping_minor >= 0),
 list_price_minor bigint check (list_price_minor is null or list_price_minor > 0),
 currency char(3) not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
 availability text not null default 'unknown' check (availability in ('in_stock','out_of_stock','preorder','unknown')),
 product_url text not null check (product_url ~ '^https://'),
 affiliate_url text check (affiliate_url is null or affiliate_url ~ '^https://'),
 image_url text check (image_url is null or image_url ~ '^https://'),
 observed_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now(),
 source_updated_at timestamptz,
 is_active boolean not null default true,
 payload jsonb not null default '{}'::jsonb,
 checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (source_id, external_offer_key)
);
create index if not exists pi_product_offers_product_price_idx on public.pi_product_offers(product_id, condition, price_minor) where is_active;
create index if not exists pi_product_offers_source_seen_idx on public.pi_product_offers(source_id, last_seen_at desc);
create index if not exists pi_product_offers_active_merchant_idx on public.pi_product_offers(merchant_key, is_active);

create table if not exists public.pi_product_price_history (
 id bigint generated always as identity primary key,
 product_id uuid not null references public.pi_products(id) on delete cascade,
 offer_id uuid not null references public.pi_product_offers(id) on delete cascade,
 source_id uuid not null references public.pi_engine_sources(id) on delete restrict,
 observed_at timestamptz not null,
 price_minor bigint not null check (price_minor > 0),
 shipping_minor bigint not null default 0 check (shipping_minor >= 0),
 list_price_minor bigint,
 currency char(3) not null default 'EUR',
 condition text not null,
 total_minor bigint generated always as (price_minor + shipping_minor) stored
);
create index if not exists pi_product_price_history_product_time_idx on public.pi_product_price_history(product_id, observed_at desc);
create index if not exists pi_product_price_history_offer_time_idx on public.pi_product_price_history(offer_id, observed_at desc);
create index if not exists pi_product_price_history_source_time_idx on public.pi_product_price_history(source_id, observed_at desc);

create or replace function public.pi_product_capture_price_history()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $$
begin
 if tg_op='INSERT'
   or new.price_minor is distinct from old.price_minor
   or new.shipping_minor is distinct from old.shipping_minor
   or new.list_price_minor is distinct from old.list_price_minor
   or new.currency is distinct from old.currency
   or new.condition is distinct from old.condition then
  insert into public.pi_product_price_history(product_id,offer_id,source_id,observed_at,price_minor,shipping_minor,list_price_minor,currency,condition)
  values(new.product_id,new.id,new.source_id,new.observed_at,new.price_minor,new.shipping_minor,new.list_price_minor,new.currency,new.condition);
 end if;
 return new;
end $$;
drop trigger if exists pi_product_offer_price_history on public.pi_product_offers;
create trigger pi_product_offer_price_history
after insert or update of price_minor,shipping_minor,list_price_minor,currency,condition
on public.pi_product_offers for each row execute function public.pi_product_capture_price_history();

create table if not exists public.pi_product_feed_imports (
 id uuid primary key default gen_random_uuid(),
 source_id uuid not null references public.pi_engine_sources(id) on delete restrict,
 status text not null default 'queued' check (status in ('queued','running','succeeded','partial','failed')),
 feed_format text not null check (feed_format in ('csv','xml','json','jsonl','api','soap')),
 feed_checksum text,
 records_seen integer not null default 0 check (records_seen >= 0),
 records_inserted integer not null default 0 check (records_inserted >= 0),
 records_updated integer not null default 0 check (records_updated >= 0),
 records_rejected integer not null default 0 check (records_rejected >= 0),
 started_at timestamptz not null default now(),
 completed_at timestamptz,
 error_code text,
 diagnostics jsonb not null default '{}'::jsonb
);
create index if not exists pi_product_feed_imports_source_time_idx on public.pi_product_feed_imports(source_id,started_at desc);

create table if not exists public.pi_product_watch_rules (
 id uuid primary key default gen_random_uuid(),
 monitor_id uuid not null unique references public.pi_engine_monitors(id) on delete cascade,
 product_id uuid not null references public.pi_products(id) on delete cascade,
 target_price_minor bigint check (target_price_minor is null or target_price_minor > 0),
 minimum_drop_percent numeric(5,2) check (minimum_drop_percent is null or minimum_drop_percent between 0.01 and 99.99),
 condition_scope text not null default 'new' check (condition_scope in ('new','new_refurbished','all')),
 cooldown_minutes integer not null default 1440 check (cooldown_minutes between 15 and 10080),
 last_alerted_at timestamptz,
 last_alerted_price_minor bigint,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (target_price_minor is not null or minimum_drop_percent is not null)
);
create index if not exists pi_product_watch_rules_product_idx on public.pi_product_watch_rules(product_id);

create table if not exists public.pi_product_refresh_schedule (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.pi_products(id) on delete cascade,
 source_id uuid not null references public.pi_engine_sources(id) on delete restrict,
 status text not null default 'active' check (status in ('active','paused')),
 interval_minutes integer not null default 360 check (interval_minutes between 60 and 10080),
 next_refresh_at timestamptz not null default now(),
 last_refresh_at timestamptz,
 consecutive_failures integer not null default 0 check (consecutive_failures >= 0),
 last_error_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (product_id,source_id)
);
create index if not exists pi_product_refresh_due_idx on public.pi_product_refresh_schedule(next_refresh_at,source_id) where status='active';

create or replace function public.pi_product_enqueue_due_refreshes(p_limit integer default 100)
returns integer language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
declare r record; v_count integer:=0;
begin
 for r in
  select s.id,s.product_id,s.source_id,s.interval_minutes
  from public.pi_product_refresh_schedule s
  join public.pi_engine_sources src on src.id=s.source_id
  where s.status='active' and s.next_refresh_at<=now()
    and src.enabled=true and src.permission_status='approved_limited'
  order by s.next_refresh_at
  for update of s skip locked
  limit greatest(1,least(coalesce(p_limit,100),500))
 loop
  update public.pi_product_refresh_schedule set next_refresh_at=now()+make_interval(mins=>r.interval_minutes),updated_at=now() where id=r.id;
  perform pgmq.send('pi_product_refresh',jsonb_build_object('product_id',r.product_id,'source_id',r.source_id,'schedule_id',r.id));
  v_count:=v_count+1;
 end loop;
 return v_count;
end $$;

create or replace function public.pi_product_read_refresh_jobs(p_limit integer default 25)
returns table(msg_id bigint,read_ct integer,enqueued_at timestamptz,vt timestamptz,message jsonb)
language sql security definer set search_path=pg_catalog,public,pgmq
as $$ select q.msg_id,q.read_ct,q.enqueued_at,q.vt,q.message from pgmq.read('pi_product_refresh',120,greatest(1,least(coalesce(p_limit,25),100))) q; $$;
create or replace function public.pi_product_delete_refresh_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.delete('pi_product_refresh',p_msg_id); $$;
create or replace function public.pi_product_archive_refresh_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.archive('pi_product_refresh',p_msg_id); $$;

create or replace function public.pi_product_read_alert_jobs(p_limit integer default 50)
returns table(msg_id bigint,read_ct integer,enqueued_at timestamptz,vt timestamptz,message jsonb)
language sql security definer set search_path=pg_catalog,public,pgmq
as $$ select q.msg_id,q.read_ct,q.enqueued_at,q.vt,q.message from pgmq.read('pi_product_alerts',120,greatest(1,least(coalesce(p_limit,50),200))) q; $$;
create or replace function public.pi_product_delete_alert_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.delete('pi_product_alerts',p_msg_id); $$;
create or replace function public.pi_product_archive_alert_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.archive('pi_product_alerts',p_msg_id); $$;

create or replace function public.pi_product_enqueue_alert_on_price_change()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
begin
 if tg_op='INSERT'
   or new.price_minor is distinct from old.price_minor
   or new.shipping_minor is distinct from old.shipping_minor
   or new.currency is distinct from old.currency
   or new.condition is distinct from old.condition then
  perform pgmq.send('pi_product_alerts',jsonb_build_object('offer_id',new.id,'product_id',new.product_id,'previous_price_minor',case when tg_op='INSERT' then null else old.price_minor end,'price_minor',new.price_minor,'observed_at',new.observed_at));
 end if;
 return new;
end $$;
drop trigger if exists pi_product_offer_alert_queue on public.pi_product_offers;
create trigger pi_product_offer_alert_queue
after insert or update of price_minor,shipping_minor,currency,condition
on public.pi_product_offers for each row execute function public.pi_product_enqueue_alert_on_price_change();

insert into public.pi_engine_sources(source_key,name,category,connector,base_url,terms_url,permission_status,enabled,interval_minutes,config)
values
 ('ebay-browse-it','eBay Browse API — Italia','price_watch','ebay_browse','https://api.ebay.com/buy/browse/v1/item_summary/search','https://developer.ebay.com/api-docs/buy/buy-requirements.html','pending_review',false,360,'{"marketplace":"EBAY_IT","identity_keys":["GTIN","MPN","brand"],"required_vault_secrets":["pi_ebay_client_id","pi_ebay_client_secret"],"optional_vault_secrets":["pi_ebay_campaign_id"],"production_access":"partner_approval_required","affiliate_url_field":"itemAffiliateWebUrl"}'::jsonb),
 ('keepa-amazon-it','Keepa API — Amazon Italia','price_watch','keepa_api','https://api.keepa.com/product','https://keepa.com/api-docs/plans-tokens.html','pending_review',false,360,'{"marketplace_domain_id":8,"identity_keys":["ASIN","EAN","GTIN"],"required_vault_secrets":["pi_keepa_api_key"],"subscription_required":true,"history_policy":"store_only_permitted_current_observations_until_terms_review"}'::jsonb),
 ('awin-product-feeds','Awin — Product Feeds','price_watch','awin_feed','https://productdata.awin.com/datafeed/list/','https://help.awin.com/developers/docs/product-feed-publisher-guide-intro','pending_review',false,720,'{"formats":["csv","jsonl"],"required_vault_secrets":["pi_awin_product_feed_key"],"download_strategy":"feed_list_then_only_changed_feeds","account_program_approval_required":true}'::jsonb),
 ('tradetracker-product-feed','TradeTracker — Web Services Product Feed','price_watch','tradetracker_soap','https://tradetracker.com/it/knowledge-centre/for-publishers/','https://tradetracker.com/it/knowledge-centre/for-publishers/','pending_review',false,720,'{"protocol":"SOAP","formats":["xml"],"required_vault_secrets":["pi_tradetracker_username","pi_tradetracker_password"],"account_api_access_required":true,"endpoint_must_be_confirmed_in_publisher_account":true}'::jsonb),
 ('kelkoo-shopping-search','Kelkoo Group — Shopping API Search','price_watch','kelkoo_search','https://api.kelkoogroup.net/publisher/shopping/v2/search/offers','https://docs.kelkoogroup.com/for-publishers','pending_review',false,360,'{"country":"IT","required_vault_secrets":["pi_kelkoo_publisher_jwt"],"publisher_account_required":true,"mode":"search"}'::jsonb),
 ('kelkoo-shopping-feeds','Kelkoo Group — Shopping API Feeds','price_watch','kelkoo_feed','https://api.kelkoogroup.net/publisher/shopping/v2/feeds','https://docs.kelkoogroup.com/for-publishers','pending_review',false,720,'{"country":"IT","required_vault_secrets":["pi_kelkoo_publisher_jwt"],"publisher_account_required":true,"mode":"asynchronous_feed"}'::jsonb)
on conflict (source_key) do nothing;

alter table public.pi_products enable row level security;
alter table public.pi_product_identifiers enable row level security;
alter table public.pi_product_offers enable row level security;
alter table public.pi_product_price_history enable row level security;
alter table public.pi_product_feed_imports enable row level security;
alter table public.pi_product_watch_rules enable row level security;
alter table public.pi_product_refresh_schedule enable row level security;
revoke all on public.pi_products,public.pi_product_identifiers,public.pi_product_offers,public.pi_product_price_history,public.pi_product_feed_imports,public.pi_product_watch_rules,public.pi_product_refresh_schedule from public,anon,authenticated;
grant all on public.pi_products,public.pi_product_identifiers,public.pi_product_offers,public.pi_product_price_history,public.pi_product_feed_imports,public.pi_product_watch_rules,public.pi_product_refresh_schedule to service_role;
grant usage,select on sequence public.pi_product_price_history_id_seq to service_role;

revoke all on function public.pi_product_capture_price_history() from public,anon,authenticated;
revoke all on function public.pi_product_enqueue_alert_on_price_change() from public,anon,authenticated;
revoke all on function public.pi_product_enqueue_due_refreshes(integer) from public,anon,authenticated;
revoke all on function public.pi_product_read_refresh_jobs(integer) from public,anon,authenticated;
revoke all on function public.pi_product_delete_refresh_job(bigint) from public,anon,authenticated;
revoke all on function public.pi_product_archive_refresh_job(bigint) from public,anon,authenticated;
revoke all on function public.pi_product_read_alert_jobs(integer) from public,anon,authenticated;
revoke all on function public.pi_product_delete_alert_job(bigint) from public,anon,authenticated;
revoke all on function public.pi_product_archive_alert_job(bigint) from public,anon,authenticated;
grant execute on function public.pi_product_enqueue_due_refreshes(integer) to service_role;
grant execute on function public.pi_product_read_refresh_jobs(integer) to service_role;
grant execute on function public.pi_product_delete_refresh_job(bigint) to service_role;
grant execute on function public.pi_product_archive_refresh_job(bigint) to service_role;
grant execute on function public.pi_product_read_alert_jobs(integer) to service_role;
grant execute on function public.pi_product_delete_alert_job(bigint) to service_role;
grant execute on function public.pi_product_archive_alert_job(bigint) to service_role;
