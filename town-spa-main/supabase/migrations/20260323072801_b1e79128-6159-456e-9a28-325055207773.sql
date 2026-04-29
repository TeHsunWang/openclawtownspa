
-- Therapist-Services junction table
CREATE TABLE public.therapist_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id uuid NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  commission_type text NOT NULL DEFAULT 'percentage',
  commission_value numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(therapist_id, service_id)
);

ALTER TABLE public.therapist_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view therapist services" ON public.therapist_services FOR SELECT TO public USING (true);
CREATE POLICY "Admins can manage therapist services" ON public.therapist_services FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'));

-- Therapist weekly hours
CREATE TABLE public.therapist_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id uuid NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  day_of_week text NOT NULL,
  is_working boolean NOT NULL DEFAULT true,
  start_time time NOT NULL DEFAULT '10:00',
  end_time time NOT NULL DEFAULT '22:00',
  break_start time,
  break_end time,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(therapist_id, day_of_week)
);

ALTER TABLE public.therapist_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view therapist hours" ON public.therapist_hours FOR SELECT TO public USING (true);
CREATE POLICY "Admins can manage therapist hours" ON public.therapist_hours FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'));

-- Therapist special hours (overrides)
CREATE TABLE public.therapist_special_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id uuid NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  special_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.therapist_special_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view therapist special hours" ON public.therapist_special_hours FOR SELECT TO public USING (true);
CREATE POLICY "Admins can manage therapist special hours" ON public.therapist_special_hours FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'));

-- Therapist time offs
CREATE TABLE public.therapist_time_offs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  therapist_id uuid NOT NULL REFERENCES public.therapists(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'approved',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.therapist_time_offs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view therapist time offs" ON public.therapist_time_offs FOR SELECT TO public USING (true);
CREATE POLICY "Admins can manage therapist time offs" ON public.therapist_time_offs FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'store_admin'));

-- Add is_archived to therapists
ALTER TABLE public.therapists ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.therapists ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE public.therapists ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '';
ALTER TABLE public.therapists ADD COLUMN IF NOT EXISTS display_name text NOT NULL DEFAULT '';
ALTER TABLE public.therapists ADD COLUMN IF NOT EXISTS role_title text NOT NULL DEFAULT 'Therapist';
