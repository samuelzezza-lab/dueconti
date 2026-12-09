update public.categorie_servizi
set attiva = false
where codice not in ('sanita','dentisti','veterinari','auto','casa','energia')
  and attiva = true;
