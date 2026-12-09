create table if not exists public.energia_monitoraggi (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  commodity text not null check (commodity in ('E','G','D')),
  codice_offerta text not null,
  partita_iva_venditore text not null,
  ip_hash text,
  stato text not null default 'attivo' check (stato in ('attivo','in_pausa','disattivato')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists energia_monitoraggi_offer_idx on public.energia_monitoraggi(commodity,codice_offerta,partita_iva_venditore,stato);
create index if not exists energia_monitoraggi_ip_created_idx on public.energia_monitoraggi(ip_hash,created_at desc);
create table if not exists public.energia_monitoraggi_eventi (
  id uuid primary key default gen_random_uuid(),
  monitoraggio_id uuid not null references public.energia_monitoraggi(id) on delete cascade,
  tipo text not null default 'condizioni_modificate',
  data_fonte date not null,
  data_fonte_precedente date,
  dettagli jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(monitoraggio_id,data_fonte,tipo)
);
create index if not exists energia_monitoraggi_eventi_created_idx on public.energia_monitoraggi_eventi(monitoraggio_id,created_at desc);
alter table public.energia_monitoraggi enable row level security;
alter table public.energia_monitoraggi_eventi enable row level security;
create or replace function public.registra_eventi_monitoraggio_energia()
returns trigger language plpgsql security definer set search_path=public as $$
declare precedente public.energia_offerte_open_data%rowtype;
begin
  if tg_op <> 'INSERT' then return new; end if;
  select * into precedente from public.energia_offerte_open_data e
  where e.commodity=new.commodity and e.codice_offerta=new.codice_offerta
    and e.partita_iva_venditore=new.partita_iva_venditore and e.data_fonte < new.data_fonte
  order by e.data_fonte desc limit 1;
  if not found then return new; end if;
  if precedente.componenti is distinct from new.componenti or precedente.indici is distinct from new.indici
     or precedente.condizioni is distinct from new.condizioni or precedente.sconti is distinct from new.sconti
     or precedente.data_fine is distinct from new.data_fine then
    insert into public.energia_monitoraggi_eventi(monitoraggio_id,tipo,data_fonte,data_fonte_precedente,dettagli)
    select m.id,'condizioni_modificate',new.data_fonte,precedente.data_fonte,
      jsonb_build_object('commodity',new.commodity,'codice_offerta',new.codice_offerta,'nome_offerta',new.nome_offerta,
        'componenti_precedenti',precedente.componenti,'componenti_nuove',new.componenti,
        'data_fine_precedente',precedente.data_fine,'data_fine_nuova',new.data_fine)
    from public.energia_monitoraggi m where m.commodity=new.commodity and m.codice_offerta=new.codice_offerta
      and m.partita_iva_venditore=new.partita_iva_venditore and m.stato='attivo'
    on conflict (monitoraggio_id,data_fonte,tipo) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_energia_monitoraggi_change on public.energia_offerte_open_data;
create trigger trg_energia_monitoraggi_change after insert on public.energia_offerte_open_data
for each row execute function public.registra_eventi_monitoraggio_energia();
