-- Add indexes for foreign-key columns used by household and finance joins/deletes.
CREATE INDEX IF NOT EXISTS household_expenses_created_by_idx ON public.household_expenses(created_by);
CREATE INDEX IF NOT EXISTS household_receipts_expense_id_idx ON public.household_receipts(expense_id);
CREATE INDEX IF NOT EXISTS household_receipts_payer_member_idx ON public.household_receipts(household_id, paid_by);
CREATE INDEX IF NOT EXISTS household_receipts_uploaded_by_idx ON public.household_receipts(uploaded_by);
CREATE INDEX IF NOT EXISTS household_settlements_created_by_idx ON public.household_settlements(created_by);
CREATE INDEX IF NOT EXISTS household_settlements_from_member_idx ON public.household_settlements(household_id, from_user);
CREATE INDEX IF NOT EXISTS household_settlements_to_member_idx ON public.household_settlements(household_id, to_user);
CREATE INDEX IF NOT EXISTS households_created_by_idx ON public.households(created_by);
CREATE INDEX IF NOT EXISTS samuel_finance_accounts_created_by_idx ON public.samuel_finance_accounts(created_by);
CREATE INDEX IF NOT EXISTS samuel_finance_budgets_created_by_idx ON public.samuel_finance_budgets(created_by);
CREATE INDEX IF NOT EXISTS samuel_finance_goals_created_by_idx ON public.samuel_finance_goals(created_by);
CREATE INDEX IF NOT EXISTS samuel_finance_recurring_created_by_idx ON public.samuel_finance_recurring(created_by);
CREATE INDEX IF NOT EXISTS samuel_finance_transactions_created_by_idx ON public.samuel_finance_transactions(created_by);
