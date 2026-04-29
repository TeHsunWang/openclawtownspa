
ALTER TABLE public.service_locations
ADD COLUMN IF NOT EXISTS display_name text,
ADD COLUMN IF NOT EXISTS description text,
ADD COLUMN IF NOT EXISTS duration_minutes integer,
ADD COLUMN IF NOT EXISTS price_cents integer,
ADD COLUMN IF NOT EXISTS image_url text,
ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
