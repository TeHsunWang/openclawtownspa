
-- Add source and is_member fields to appointments
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'walk-in',
  ADD COLUMN IF NOT EXISTS is_member boolean NOT NULL DEFAULT false;
