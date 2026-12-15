create or replace function public.pi_product_dispatch_alert_for_offer(p_offer_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_result jsonb;
begin
 with offer_ctx as (
  select o.id as offer_id,o.product_id,o.source_id,o.merchant_name,o.offer_title,o.condition,o.price_minor,o.shipping_minor,o.shipping_known,o.currency,o.product_url,o.affiliate_url,o.availability,o.is_active,o.observed_at,p.title as product_title,s.name as source_name,
   h.id as history_id,
   case when h.shipping_known then h.price_minor+h.shipping_minor else h.price_minor end as current_total,
   h.shipping_known as current_shipping_known,
   prev.total_minor as previous_total
  from public.pi_product_offers o
  join public.pi_products p on p.id=o.product_id
  join public.pi_engine_sources s on s.id=o.source_id
  join lateral (select id,price_minor,shipping_minor,shipping_known from public.pi_product_price_history where offer_id=o.id order by observed_at desc,id desc limit 1) h on true
  left join lateral (select case when shipping_known then price_minor+shipping_minor else price_minor end as total_minor from public.pi_product_price_history where offer_id=o.id and id<>h.id order by observed_at desc,id desc limit 1) prev on true
  where o.id=p_offer_id and o.is_active and o.availability<>'out_of_stock'
 ),
 candidates as (
  select wr.id as rule_id,wr.monitor_id,wr.target_price_minor,wr.minimum_drop_percent,wr.cooldown_minutes,
   oc.offer_id,oc.product_id,oc.source_id,oc.merchant_name,oc.offer_title,oc.condition,oc.price_minor,oc.shipping_minor,oc.current_shipping_known,oc.currency,oc.product_url,oc.affiliate_url,oc.product_title,oc.source_name,oc.history_id,oc.current_total,oc.previous_total,
   case when oc.current_shipping_known and wr.target_price_minor is not null and oc.current_total<=wr.target_price_minor then true else false end as target_hit,
   case when oc.previous_total is not null and oc.previous_total>oc.current_total then ((oc.previous_total-oc.current_total)::numeric/oc.previous_total::numeric)*100 else 0 end as drop_percent,
   'product-price:'||oc.offer_id::text||':'||oc.history_id::text as event_key
  from offer_ctx oc
  join public.pi_product_watch_rules wr on wr.product_id=oc.product_id
  join public.pi_engine_monitors m on m.id=wr.monitor_id and m.status='active'
  where (wr.condition_scope='all' or (wr.condition_scope='new' and oc.condition='new') or (wr.condition_scope='new_refurbished' and oc.condition in ('new','refurbished')))
   and (wr.last_alerted_at is null or wr.last_alerted_at<now()-make_interval(mins=>wr.cooldown_minutes))
   and (wr.last_alerted_price_minor is null or wr.last_alerted_price_minor<>oc.current_total)
 ),
 eligible as (select * from candidates where target_hit or (minimum_drop_percent is not null and drop_percent>=minimum_drop_percent)),
 inserted_events as (
  insert into public.pi_engine_events(monitor_id,event_key,title,message,payload)
  select monitor_id,event_key,
   case when target_hit then 'Prezzo obiettivo raggiunto' else 'Nuovo ribasso di prezzo' end,
   product_title||' — '||replace(round(current_total::numeric/100,2)::text,'.',',')||' € da '||merchant_name||
    case when target_hit then ' (sotto il tuo prezzo obiettivo).' else ' (ribasso del '||round(drop_percent,1)::text||'%).' end||
    case when current_shipping_known then '' else ' Spedizione da verificare.' end,
   jsonb_build_object('type','product_price_drop','product_id',product_id,'offer_id',offer_id,'price_minor',price_minor,'shipping_minor',shipping_minor,'shipping_known',current_shipping_known,'total_minor',current_total,'previous_total_minor',previous_total,'target_price_minor',target_price_minor,'drop_percent',round(drop_percent,2),'currency',currency,'merchant',merchant_name,'condition',condition,'url',coalesce(affiliate_url,product_url),'source',source_name,'observed_at',now())
  from eligible on conflict(monitor_id,event_key) do nothing returning id,monitor_id,event_key
 ),
 in_app_notifications as (
  insert into public.pi_engine_notifications(event_id,channel,status) select id,'in_app','queued' from inserted_events
  on conflict(event_id,channel) do nothing returning id
 ),
 push_notifications as (
  insert into public.pi_engine_notifications(event_id,channel,status)
  select ie.id,'push','queued' from inserted_events ie
  where exists(select 1 from public.pi_engine_push_subscriptions ps where ps.monitor_id=ie.monitor_id)
  on conflict(event_id,channel) do nothing returning id,event_id
 ),
 push_deliveries as (
  insert into public.pi_engine_push_deliveries(notification_id,subscription_id,status)
  select pn.id,ps.id,'queued' from push_notifications pn
  join inserted_events ie on ie.id=pn.event_id
  join public.pi_engine_push_subscriptions ps on ps.monitor_id=ie.monitor_id
  on conflict(notification_id,subscription_id) do nothing returning id
 ),
 updated_rules as (
  update public.pi_product_watch_rules wr set last_alerted_at=now(),last_alerted_price_minor=e.current_total,updated_at=now()
  from eligible e join inserted_events ie on ie.monitor_id=e.monitor_id and ie.event_key=e.event_key
  where wr.id=e.rule_id returning wr.id
 )
 select jsonb_build_object('events',(select count(*) from inserted_events),'in_app',(select count(*) from in_app_notifications),'push_notifications',(select count(*) from push_notifications),'push_deliveries',(select count(*) from push_deliveries),'rules_updated',(select count(*) from updated_rules)) into v_result;
 return coalesce(v_result,'{"events":0,"in_app":0,"push_notifications":0,"push_deliveries":0,"rules_updated":0}'::jsonb);
end $$;
revoke all on function public.pi_product_dispatch_alert_for_offer(uuid) from public,anon,authenticated;
grant execute on function public.pi_product_dispatch_alert_for_offer(uuid) to service_role;
