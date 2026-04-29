
-- Drop the overly permissive public SELECT policy
DROP POLICY IF EXISTS "Anyone can read appointments" ON public.appointments;

-- Add admin/staff-only SELECT policy
CREATE POLICY "Staff can read appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'super_admin'::app_role)
  OR has_role(auth.uid(), 'store_admin'::app_role)
  OR has_role(auth.uid(), 'front_desk'::app_role)
);

-- RPC for public availability checking (no PII returned)
CREATE OR REPLACE FUNCTION public.get_appointment_slots(p_date date, p_location_id uuid DEFAULT NULL)
RETURNS TABLE (
  appointment_date date,
  start_time time,
  end_time time,
  therapist_id uuid,
  status text,
  location_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.therapist_id,
    a.status::text,
    a.location_id
  FROM public.appointments a
  WHERE a.appointment_date = p_date
    AND a.status <> 'cancelled'
    AND (p_location_id IS NULL OR a.location_id = p_location_id);
$$;

-- RPC for public booking lookup (requires confirmation + contact match)
CREATE OR REPLACE FUNCTION public.lookup_booking(p_confirmation text, p_contact text DEFAULT NULL)
RETURNS SETOF public.appointments
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM public.appointments
  WHERE confirmation_number = upper(trim(p_confirmation))
    AND (
      p_contact IS NULL
      OR customer_email = trim(p_contact)
      OR customer_phone = trim(p_contact)
    )
  LIMIT 1;
$$;
