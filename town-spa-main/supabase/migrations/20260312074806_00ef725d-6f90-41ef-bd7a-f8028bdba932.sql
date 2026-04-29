
-- Update blocked_times policies to support store_admin and super_admin
DROP POLICY IF EXISTS "Admins can insert blocked times" ON public.blocked_times;
DROP POLICY IF EXISTS "Admins can update blocked times" ON public.blocked_times;
DROP POLICY IF EXISTS "Admins can delete blocked times" ON public.blocked_times;

CREATE POLICY "Admins can insert blocked times" ON public.blocked_times
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Admins can update blocked times" ON public.blocked_times
  FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Admins can delete blocked times" ON public.blocked_times
  FOR DELETE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

-- Update therapists policies for store_admin
DROP POLICY IF EXISTS "Admins can insert therapists" ON public.therapists;
DROP POLICY IF EXISTS "Admins can update therapists" ON public.therapists;
DROP POLICY IF EXISTS "Admins can delete therapists" ON public.therapists;

CREATE POLICY "Admins can insert therapists" ON public.therapists
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Admins can update therapists" ON public.therapists
  FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Admins can delete therapists" ON public.therapists
  FOR DELETE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

-- Update services policies
DROP POLICY IF EXISTS "Admins can insert services" ON public.services;
DROP POLICY IF EXISTS "Admins can update services" ON public.services;

CREATE POLICY "Admins can insert services" ON public.services
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

CREATE POLICY "Admins can update services" ON public.services
  FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

-- Update business_hours policies  
DROP POLICY IF EXISTS "Admins can manage business hours" ON public.business_hours;
CREATE POLICY "Admins can manage business hours" ON public.business_hours
  FOR ALL TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

-- Update location_business_hours policies
DROP POLICY IF EXISTS "Admins can manage location business hours" ON public.location_business_hours;
CREATE POLICY "Admins can manage location business hours" ON public.location_business_hours
  FOR ALL TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    has_role(auth.uid(), 'store_admin'::app_role)
  );

-- Update locations policies
DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;
DROP POLICY IF EXISTS "Anyone can view active locations" ON public.locations;

CREATE POLICY "Super admins can manage locations" ON public.locations
  FOR ALL TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Anyone can view active locations" ON public.locations
  FOR SELECT TO public
  USING (is_active = true);

-- Update admin_profiles policies
DROP POLICY IF EXISTS "Admins can manage own profile" ON public.admin_profiles;
DROP POLICY IF EXISTS "Admins can view admin profiles" ON public.admin_profiles;

CREATE POLICY "Admins can manage own profile" ON public.admin_profiles
  FOR ALL TO authenticated
  USING (
    auth.uid() = user_id OR 
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  )
  WITH CHECK (
    auth.uid() = user_id OR 
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Admins can view admin profiles" ON public.admin_profiles
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    auth.uid() = user_id
  );

-- Update admin_locations policies
DROP POLICY IF EXISTS "Admins can view admin locations" ON public.admin_locations;
DROP POLICY IF EXISTS "Super admins can manage admin locations" ON public.admin_locations;
DROP POLICY IF EXISTS "Super admins can update admin locations" ON public.admin_locations;
DROP POLICY IF EXISTS "Super admins can delete admin locations" ON public.admin_locations;

CREATE POLICY "Admins can view admin locations" ON public.admin_locations
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role) OR 
    auth.uid() = user_id
  );

CREATE POLICY "Super admins can manage admin locations" ON public.admin_locations
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Super admins can update admin locations" ON public.admin_locations
  FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Super admins can delete admin locations" ON public.admin_locations
  FOR DELETE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

-- Update user_roles policies
DROP POLICY IF EXISTS "Admins can insert user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete user roles" ON public.user_roles;

CREATE POLICY "Admins can insert user roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Admins can view all user roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "Admins can delete user roles" ON public.user_roles
  FOR DELETE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'super_admin'::app_role)
  );
