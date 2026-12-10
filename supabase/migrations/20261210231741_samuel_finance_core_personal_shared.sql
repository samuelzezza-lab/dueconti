create table if not exists public.samuel_finance_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  owner_user_id uuid references auth.users(id) on delete cascade,
  household_id uuid references public.households(id) on delete cascade,
  account_type text not null check (account_type in ('personal','shared')),
  opening_balance numeric(14,2) not null default 0 check (opening_balance between -10000000 and 10000000),
  currency text not null default 'EUR' check (currency = 'EUR'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint samuel_finance_account_scope_check check (
    (account_type = 'personal' and owner_user_id is not null and household_id is null and owner_user_id = created_by)
    or (account_type = 'shared' and owner_user_id is null and household_id is not null)
  )
);
create unique index if not exists samuel_finance_personal_account_name_uq on public.samuel_finance_accounts(owner_user_id, lower(name)) where account_type = 'personal';
create unique index if not exists samuel_finance_shared_account_name_uq on public.samuel_finance_accounts(household_id, lower(name)) where account_type = 'shared';

create table if not exists public.samuel_finance_transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.samuel_finance_accounts(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('income','expense')),
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  category text not null check (char_length(trim(category)) between 1 and 60),
  description text not null check (char_length(trim(description)) between 1 and 160),
  occurred_on date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists samuel_finance_transactions_account_date_idx on public.samuel_finance_transactions(account_id, occurred_on desc, created_at desc);

create table if not exists public.samuel_finance_budgets (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.samuel_finance_accounts(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  period_start date not null check (extract(day from period_start) = 1),
  category text check (category is null or char_length(trim(category)) between 1 and 60),
  limit_amount numeric(14,2) not null check (limit_amount > 0 and limit_amount <= 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists samuel_finance_budgets_scope_uq on public.samuel_finance_budgets(account_id, period_start, coalesce(category, ''));

create table if not exists public.samuel_finance_goals (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.samuel_finance_accounts(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 2 and 100),
  target_amount numeric(14,2) not null check (target_amount > 0 and target_amount <= 10000000),
  saved_amount numeric(14,2) not null default 0 check (saved_amount >= 0 and saved_amount <= 10000000),
  target_date date,
  status text not null default 'active' check (status in ('active','completed','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists samuel_finance_goals_account_idx on public.samuel_finance_goals(account_id, status, target_date);

create table if not exists public.samuel_finance_recurring (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.samuel_finance_accounts(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('income','expense')),
  description text not null check (char_length(trim(description)) between 1 and 160),
  category text not null check (char_length(trim(category)) between 1 and 60),
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  frequency text not null check (frequency in ('weekly','monthly','yearly')),
  next_due_on date not null,
  active boolean not null default true,
  last_processed_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists samuel_finance_recurring_due_idx on public.samuel_finance_recurring(account_id, next_due_on) where active = true;

create or replace function private.samuel_finance_can_access_account(p_account_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select auth.uid() is not null and exists (
    select 1 from public.samuel_finance_accounts a
    where a.id = p_account_id
      and (a.owner_user_id = (select auth.uid()) or (a.household_id is not null and private.is_household_member(a.household_id)))
  );
$function$;
revoke all on function private.samuel_finance_can_access_account(uuid) from public;
grant execute on function private.samuel_finance_can_access_account(uuid) to authenticated;

alter table public.samuel_finance_accounts enable row level security;
alter table public.samuel_finance_transactions enable row level security;
alter table public.samuel_finance_budgets enable row level security;
alter table public.samuel_finance_goals enable row level security;
alter table public.samuel_finance_recurring enable row level security;

create policy "Finance members view accounts" on public.samuel_finance_accounts for select to authenticated using (owner_user_id = (select auth.uid()) or (household_id is not null and private.is_household_member(household_id)));
create policy "Finance members create accounts" on public.samuel_finance_accounts for insert to authenticated with check (created_by = (select auth.uid()) and ((account_type = 'personal' and owner_user_id = (select auth.uid()) and household_id is null) or (account_type = 'shared' and owner_user_id is null and household_id is not null and private.is_household_member(household_id))));
create policy "Finance owners update accounts" on public.samuel_finance_accounts for update to authenticated using (created_by = (select auth.uid()) or (household_id is not null and private.is_household_member(household_id))) with check (created_by = (select auth.uid()) and ((account_type = 'personal' and owner_user_id = (select auth.uid()) and household_id is null) or (account_type = 'shared' and owner_user_id is null and household_id is not null and private.is_household_member(household_id))));
create policy "Finance owners delete accounts" on public.samuel_finance_accounts for delete to authenticated using (created_by = (select auth.uid()));

create policy "Finance members view transactions" on public.samuel_finance_transactions for select to authenticated using (private.samuel_finance_can_access_account(account_id));
create policy "Finance members add transactions" on public.samuel_finance_transactions for insert to authenticated with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members edit transactions" on public.samuel_finance_transactions for update to authenticated using (private.samuel_finance_can_access_account(account_id)) with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members delete transactions" on public.samuel_finance_transactions for delete to authenticated using (private.samuel_finance_can_access_account(account_id));

create policy "Finance members view budgets" on public.samuel_finance_budgets for select to authenticated using (private.samuel_finance_can_access_account(account_id));
create policy "Finance members add budgets" on public.samuel_finance_budgets for insert to authenticated with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members edit budgets" on public.samuel_finance_budgets for update to authenticated using (private.samuel_finance_can_access_account(account_id)) with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members delete budgets" on public.samuel_finance_budgets for delete to authenticated using (private.samuel_finance_can_access_account(account_id));

create policy "Finance members view goals" on public.samuel_finance_goals for select to authenticated using (private.samuel_finance_can_access_account(account_id));
create policy "Finance members add goals" on public.samuel_finance_goals for insert to authenticated with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members edit goals" on public.samuel_finance_goals for update to authenticated using (private.samuel_finance_can_access_account(account_id)) with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members delete goals" on public.samuel_finance_goals for delete to authenticated using (private.samuel_finance_can_access_account(account_id));

create policy "Finance members view recurring" on public.samuel_finance_recurring for select to authenticated using (private.samuel_finance_can_access_account(account_id));
create policy "Finance members add recurring" on public.samuel_finance_recurring for insert to authenticated with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members edit recurring" on public.samuel_finance_recurring for update to authenticated using (private.samuel_finance_can_access_account(account_id)) with check (created_by = (select auth.uid()) and private.samuel_finance_can_access_account(account_id));
create policy "Finance members delete recurring" on public.samuel_finance_recurring for delete to authenticated using (private.samuel_finance_can_access_account(account_id));

grant select, insert, update, delete on public.samuel_finance_accounts to authenticated;
grant select, insert, update, delete on public.samuel_finance_transactions to authenticated;
grant select, insert, update, delete on public.samuel_finance_budgets to authenticated;
grant select, insert, update, delete on public.samuel_finance_goals to authenticated;
grant select, insert, update, delete on public.samuel_finance_recurring to authenticated;
