alter view public.watcher_latest set (security_invoker = true);

revoke execute on function public.log_tariff_document_change() from public, anon, authenticated;
revoke execute on function public.log_tariff_price_change() from public, anon, authenticated;
revoke execute on function public.registra_eventi_monitoraggio_energia() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
