CREATE POLICY "Front desk can view customers" ON public.customers
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'front_desk'::app_role));