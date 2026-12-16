-- Zero-budget product price sources: only eBay Browse remains eligible for refresh scheduling.
update public.pi_engine_sources
set enabled=false, permission_status='pending_review', updated_at=now()
where source_key in ('keepa-amazon-it','kelkoo-shopping-search','kelkoo-shopping-feeds');

do $$
declare v_definition text;
begin
 select pg_get_functiondef('public.pi_product_create_watch(jsonb,text,text,integer,timestamp with time zone)'::regprocedure) into v_definition;
 v_definition := replace(v_definition, $needle$('ebay_browse','keepa_api','kelkoo_search')$needle$, $needle$('ebay_browse')$needle$);
 execute v_definition;
end $$;
