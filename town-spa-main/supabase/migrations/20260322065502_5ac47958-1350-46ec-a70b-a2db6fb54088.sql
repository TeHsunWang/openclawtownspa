-- Create customers table for CRM
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  total_visits integer NOT NULL DEFAULT 0,
  total_spending_cents integer NOT NULL DEFAULT 0,
  preferred_service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(email)
);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view customers" ON public.customers
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Anyone can insert customers" ON public.customers
  FOR INSERT TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update customers" ON public.customers
  FOR UPDATE TO public
  USING (true);

ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL;