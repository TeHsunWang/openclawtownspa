import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ServiceLocation {
  id: string;
  service_id: string;
  location_id: string;
  display_name: string | null;
  description: string | null;
  duration_minutes: number | null;
  price_cents: number | null;
  image_url: string | null;
  is_active: boolean;
}

export function useServiceLocations(serviceId?: string | null) {
  return useQuery({
    queryKey: ["service_locations", serviceId ?? "all"],
    queryFn: async () => {
      let query = supabase.from("service_locations").select("*");
      if (serviceId) query = query.eq("service_id", serviceId);
      const { data, error } = await query;
      if (error) throw error;
      return data as ServiceLocation[];
    },
  });
}

export function useAllServiceLocations() {
  return useQuery({
    queryKey: ["service_locations", "all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_locations").select("*");
      if (error) throw error;
      return data as ServiceLocation[];
    },
  });
}

export function useAllTherapistServices() {
  return useQuery({
    queryKey: ["therapist_services", "all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("therapist_services").select("*");
      if (error) throw error;
      return data as { id: string; therapist_id: string; service_id: string }[];
    },
  });
}
