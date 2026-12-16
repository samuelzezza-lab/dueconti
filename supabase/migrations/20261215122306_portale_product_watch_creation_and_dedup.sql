create unique index if not exists pi_products_identity_unique
on public.pi_products (coalesce(lower(brand),''), normalized_title);

create or replace function public.pi_product_create_watch(
 p_query jsonb,p_ip_hash text,p_access_token_hash text,
 p_interval_minutes integer default 60,p_expires_at timestamptz default now()+interval '365 days'
)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp
as $$
declare
 v_title text:=left(trim(coalesce(p_query->>'product','')),80);
 v_city text:=left(trim(coalesce(p_query->>'city','')),60);
 v_brand text:=nullif(left(trim(coalesce(p_query->>'brand','')),80),'');
 v_model text:=nullif(left(trim(coalesce(p_query->>'model','')),100),'');
 v_gtin text:=nullif(regexp_replace(coalesce(p_query->>'gtin',''),'[^0-9]','','g'),'');
 v_mpn text:=nullif(left(trim(coalesce(p_query->>'mpn','')),80),'');
 v_category text:=coalesce(nullif(p_query->>'category',''),'other');
 v_normalized text:=left(trim(coalesce(p_query->>'normalized_title',lower(regexp_replace(v_title,'[^a-zA-Z0-9]+',' ','g')))),240);
 v_target bigint:=nullif(p_query->>'target_price_minor','')::bigint;
 v_drop numeric(5,2):=nullif(p_query->>'minimum_drop_percent','')::numeric;
 v_scope text:=coalesce(nullif(p_query->>'condition_scope',''),'new');
 v_product_id uuid; v_monitor public.pi_engine_monitors;
begin
 if v_title is null or char_length(v_title)<2 or v_normalized='' then raise exception using errcode='22023',message='invalid_product_title'; end if;
 if v_gtin is not null and char_length(v_gtin) not in (8,12,13,14) then raise exception using errcode='22023',message='invalid_gtin'; end if;
 if v_mpn is not null and v_brand is null then raise exception using errcode='22023',message='mpn_requires_brand'; end if;
 if v_gtin is not null then perform pg_advisory_xact_lock(hashtext('gtin:'||v_gtin)); end if;
 if v_mpn is not null then perform pg_advisory_xact_lock(hashtext('mpn:'||lower(v_brand)||'|'||lower(v_mpn))); end if;
 if v_gtin is null and v_mpn is null then perform pg_advisory_xact_lock(hashtext('title:'||coalesce(lower(v_brand),'')||'|'||v_normalized)); end if;
 perform pg_advisory_xact_lock(hashtext(coalesce(p_ip_hash,'no-ip')));
 if (select count(*) from public.pi_engine_monitors where ip_hash=p_ip_hash and status='active')>=5 then raise exception using errcode='P0001',message='monitor_limit_reached'; end if;
 if v_target is null or v_target<=0 or v_target>100000000 then raise exception using errcode='22023',message='invalid_target_price'; end if;
 if v_drop is not null and (v_drop<=0 or v_drop>=100) then raise exception using errcode='22023',message='invalid_drop_threshold'; end if;
 if v_scope not in ('new','new_refurbished','all') then raise exception using errcode='22023',message='invalid_condition_scope'; end if;
 if v_gtin is not null then select product_id into v_product_id from public.pi_product_identifiers where scheme='GTIN' and normalized_value=v_gtin; end if;
 if v_product_id is null and v_mpn is not null then select product_id into v_product_id from public.pi_product_identifiers where scheme='MPN' and normalized_value=lower(v_brand)||'|'||lower(v_mpn); end if;
 if v_product_id is null then select id into v_product_id from public.pi_products where normalized_title=v_normalized and coalesce(lower(brand),'')=coalesce(lower(v_brand),'') limit 1; end if;
 if v_product_id is null then insert into public.pi_products(title,brand,model,category,normalized_title) values(v_title,v_brand,v_model,v_category,v_normalized) returning id into v_product_id; end if;
 if v_gtin is not null then
  insert into public.pi_product_identifiers(product_id,scheme,value,normalized_value,brand) values(v_product_id,'GTIN',v_gtin,v_gtin,v_brand) on conflict(scheme,normalized_value) do nothing;
  select product_id into v_product_id from public.pi_product_identifiers where scheme='GTIN' and normalized_value=v_gtin;
 end if;
 if v_mpn is not null then
  insert into public.pi_product_identifiers(product_id,scheme,value,normalized_value,brand) values(v_product_id,'MPN',v_mpn,lower(v_brand)||'|'||lower(v_mpn),v_brand) on conflict(scheme,normalized_value) do nothing;
  select product_id into v_product_id from public.pi_product_identifiers where scheme='MPN' and normalized_value=lower(v_brand)||'|'||lower(v_mpn);
 end if;
 insert into public.pi_engine_monitors(access_token_hash,ip_hash,monitor_type,query,interval_minutes,next_check_at,expires_at)
 values(p_access_token_hash,p_ip_hash,'price',jsonb_build_object('product',v_title,'city',v_city,'target_price',v_target::numeric/100,'target_price_minor',v_target,'product_id',v_product_id,'brand',v_brand,'model',v_model,'gtin',v_gtin,'mpn',v_mpn),greatest(60,least(coalesce(p_interval_minutes,60),1440)),now()+interval '365 days',p_expires_at)
 returning * into v_monitor;
 insert into public.pi_product_watch_rules(monitor_id,product_id,target_price_minor,minimum_drop_percent,condition_scope) values(v_monitor.id,v_product_id,v_target,v_drop,v_scope);
 insert into public.pi_product_refresh_schedule(product_id,source_id,interval_minutes)
 select v_product_id,s.id,greatest(360,s.interval_minutes) from public.pi_engine_sources s
 where s.category='price_watch' and s.enabled=true and s.permission_status='approved_limited' and s.connector in ('ebay_browse','keepa_api','kelkoo_search')
 on conflict(product_id,source_id) do nothing;
 return jsonb_build_object('product_id',v_product_id,'monitor',jsonb_build_object('id',v_monitor.id,'monitor_type',v_monitor.monitor_type,'query',v_monitor.query,'status',v_monitor.status,'interval_minutes',v_monitor.interval_minutes,'created_at',v_monitor.created_at));
end $$;

revoke all on function public.pi_product_create_watch(jsonb,text,text,integer,timestamptz) from public,anon,authenticated;
grant execute on function public.pi_product_create_watch(jsonb,text,text,integer,timestamptz) to service_role;

create or replace function public.pi_engine_claim_due_monitors(p_limit integer default 25)
returns setof public.pi_engine_monitors language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 return query
 with due as (
  select id from public.pi_engine_monitors
  where status='active' and next_check_at<=now() and (expires_at is null or expires_at>now())
   and not (query ? 'product_id')
  order by next_check_at asc for update skip locked
  limit greatest(1,least(coalesce(p_limit,25),100))
 )
 update public.pi_engine_monitors m
 set next_check_at=now()+make_interval(mins=>greatest(5,least(m.interval_minutes,1440))),updated_at=now()
 from due where m.id=due.id returning m.*;
end $$;
revoke all on function public.pi_engine_claim_due_monitors(integer) from public,anon,authenticated;
grant execute on function public.pi_engine_claim_due_monitors(integer) to service_role;
