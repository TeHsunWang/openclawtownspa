
-- Fix blocked_times RLS: allow admin INSERT, UPDATE, DELETE
CREATE POLICY "Admins can insert blocked times"
ON public.blocked_times
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update blocked times"
ON public.blocked_times
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete blocked times"
ON public.blocked_times
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Fix appointments default status to confirmed
ALTER TABLE public.appointments ALTER COLUMN status SET DEFAULT 'confirmed'::booking_status;

-- Create locations table
CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active locations"
ON public.locations FOR SELECT TO public
USING (is_active = true);

CREATE POLICY "Admins can manage locations"
ON public.locations FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Create location-specific business hours
CREATE TABLE public.location_business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  day_of_week public.day_of_week NOT NULL,
  open_time time NOT NULL,
  close_time time NOT NULL,
  is_open boolean NOT NULL DEFAULT true,
  UNIQUE(location_id, day_of_week)
);

ALTER TABLE public.location_business_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view location business hours"
ON public.location_business_hours FOR SELECT TO public
USING (true);

CREATE POLICY "Admins can manage location business hours"
ON public.location_business_hours FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Add location_id to existing tables
ALTER TABLE public.therapists ADD COLUMN location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;
ALTER TABLE public.appointments ADD COLUMN location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;
ALTER TABLE public.blocked_times ADD COLUMN location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;
ALTER TABLE public.services ADD COLUMN location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;

-- Admin profiles table for storing admin display info
CREATE TABLE public.admin_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  display_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view admin profiles"
ON public.admin_profiles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);

CREATE POLICY "Admins can manage own profile"
ON public.admin_profiles FOR ALL TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
