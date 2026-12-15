do $$
begin
 if not exists (select 1 from pgmq.list_queues() where queue_name='pi_product_feeds') then perform pgmq.create('pi_product_feeds'); end if;
end $$;

create or replace function public.pi_product_enqueue_due_feed_imports(p_limit integer default 10)
returns integer language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
declare r record; v_count integer:=0;
begin
 for r in
  select id,source_key,connector,interval_minutes from public.pi_engine_sources
  where category='price_watch' and enabled=true and permission_status='approved_limited'
   and connector in ('awin_feed','tradetracker_soap','kelkoo_feed') and next_check_at<=now()
  order by next_check_at for update skip locked
  limit greatest(1,least(coalesce(p_limit,10),50))
 loop
  update public.pi_engine_sources set next_check_at=now()+make_interval(mins=>greatest(360,r.interval_minutes)),updated_at=now() where id=r.id;
  perform pgmq.send('pi_product_feeds',jsonb_build_object('source_id',r.id,'source_key',r.source_key,'connector',r.connector));
  v_count:=v_count+1;
 end loop;
 return v_count;
end $$;
create or replace function public.pi_product_read_feed_jobs(p_limit integer default 5)
returns table(msg_id bigint,read_ct integer,enqueued_at timestamptz,vt timestamptz,message jsonb)
language sql security definer set search_path=pg_catalog,public,pgmq
as $$ select q.msg_id,q.read_ct,q.enqueued_at,q.vt,q.message from pgmq.read('pi_product_feeds',300,greatest(1,least(coalesce(p_limit,5),20))) q; $$;
create or replace function public.pi_product_delete_feed_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.delete('pi_product_feeds',p_msg_id); $$;
create or replace function public.pi_product_archive_feed_job(p_msg_id bigint)
returns boolean language sql security definer set search_path=pg_catalog,pgmq as $$ select pgmq.archive('pi_product_feeds',p_msg_id); $$;

create or replace function public.pi_product_get_provider_secret(p_name text)
returns text language plpgsql security definer set search_path=pg_catalog,vault
as $$
declare v_secret text;
begin
 if p_name not in ('pi_ebay_client_id','pi_ebay_client_secret','pi_ebay_campaign_id','pi_keepa_api_key','pi_awin_product_feed_key','pi_tradetracker_username','pi_tradetracker_password','pi_kelkoo_publisher_jwt') then
  raise exception using errcode='42501',message='provider_secret_not_allowed';
 end if;
 select decrypted_secret into v_secret from vault.decrypted_secrets where name=p_name limit 1;
 return v_secret;
end $$;
revoke all on function public.pi_product_enqueue_due_feed_imports(integer) from public,anon,authenticated;
revoke all on function public.pi_product_read_feed_jobs(integer) from public,anon,authenticated;
revoke all on function public.pi_product_delete_feed_job(bigint) from public,anon,authenticated;
revoke all on function public.pi_product_archive_feed_job(bigint) from public,anon,authenticated;
revoke all on function public.pi_product_get_provider_secret(text) from public,anon,authenticated;
grant execute on function public.pi_product_enqueue_due_feed_imports(integer) to service_role;
grant execute on function public.pi_product_read_feed_jobs(integer) to service_role;
grant execute on function public.pi_product_delete_feed_job(bigint) to service_role;
grant execute on function public.pi_product_archive_feed_job(bigint) to service_role;
grant execute on function public.pi_product_get_provider_secret(text) to service_role;

update public.pi_engine_sources set base_url='https://api.kelkoogroup.net/publisher/shopping/v2/feeds/offers',updated_at=now() where source_key='kelkoo-shopping-feeds';
