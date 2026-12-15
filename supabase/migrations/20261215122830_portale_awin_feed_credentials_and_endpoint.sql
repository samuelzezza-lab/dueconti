update public.pi_engine_sources
set base_url='https://ui.awin.com/productdata-darwin-download/publisher',
    config=jsonb_set(config,'{required_vault_secrets}','["pi_awin_publisher_id","pi_awin_product_feed_key"]'::jsonb,true),
    updated_at=now()
where source_key='awin-product-feeds';

create or replace function public.pi_product_get_provider_secret(p_name text)
returns text language plpgsql security definer set search_path=pg_catalog,vault
as $$
declare v_secret text;
begin
 if p_name not in (
  'pi_ebay_client_id','pi_ebay_client_secret','pi_ebay_campaign_id',
  'pi_keepa_api_key','pi_awin_publisher_id','pi_awin_product_feed_key',
  'pi_tradetracker_username','pi_tradetracker_password','pi_kelkoo_publisher_jwt'
 ) then
  raise exception using errcode='42501',message='provider_secret_not_allowed';
 end if;
 select decrypted_secret into v_secret from vault.decrypted_secrets where name=p_name limit 1;
 return v_secret;
end $$;
revoke all on function public.pi_product_get_provider_secret(text) from public,anon,authenticated;
grant execute on function public.pi_product_get_provider_secret(text) to service_role;
