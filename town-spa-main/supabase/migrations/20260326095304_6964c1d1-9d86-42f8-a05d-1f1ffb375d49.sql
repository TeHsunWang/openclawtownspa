ALTER TABLE public.customers 
  ADD COLUMN is_member boolean NOT NULL DEFAULT false,
  ADD COLUMN membership_plan text NOT NULL DEFAULT '',
  ADD COLUMN membership_start_date date;