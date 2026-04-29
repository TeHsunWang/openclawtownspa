import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_cents: number;
  sort_order: number;
  is_active: boolean;
  location_id?: string | null;
}

export interface Therapist {
  id: string;
  name: string;
  bio: string;
  specialties: string[];
  location_id?: string | null;
}

export interface BusinessHours {
  day_of_week: string;
  open_time: string;
  close_time: string;
  is_open: boolean;
}

export interface BlockedTime {
  id: string;
  blocked_date: string;
  start_time: string | null;
  end_time: string | null;
  therapist_id: string | null;
  reason?: string;
}

export interface Appointment {
  id: string;
  confirmation_number: string;
  service_id: string;
  therapist_id: string | null;
  appointment_date: string;
  start_time: string;
  end_time: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  special_requests: string;
  status: string;
  created_at: string;
  updated_at: string;
  location_id?: string | null;
  tips_cents?: number;
  is_member?: boolean;
  source?: string;
}

export function useServices(locationId?: string | null) {
  return useQuery({
    queryKey: ["services", locationId],
    queryFn: async () => {
      const query = supabase.from("services").select("*").order("sort_order");
      // Don't filter by location - services with null location_id are available everywhere
      const { data, error } = await query;
      if (error) throw error;
      return data as Service[];
    },
  });
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  total_visits: number;
  total_spending_cents: number;
  preferred_service_id: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export function useTherapists() {
  return useQuery({
    queryKey: ["therapists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapists")
        .select("*");
      if (error) throw error;
      return data as Therapist[];
    },
  });
}

export function useBusinessHours() {
  return useQuery({
    queryKey: ["business_hours"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_hours")
        .select("*");
      if (error) throw error;
      return data as BusinessHours[];
    },
  });
}

export function useBlockedTimes(date?: string, locationId?: string | null) {
  return useQuery({
    queryKey: ["blocked_times", date, locationId],
    queryFn: async () => {
      let query = supabase.from("blocked_times").select("*");
      if (date) query = query.eq("blocked_date", date);
      if (locationId) query = query.or(`location_id.eq.${locationId},location_id.is.null`);
      const { data, error } = await query;
      if (error) throw error;
      return data as BlockedTime[];
    },
    enabled: !!date,
  });
}

type AppointmentSlotRow = {
  therapist_id: string | null;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
  location_id: string | null;
};

export function useAppointments(date?: string, locationId?: string | null) {
  return useQuery({
    queryKey: ["appointments", date, locationId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_appointment_slots", {
        p_date: date!,
        p_location_id: locationId ?? null,
      });
      if (error) throw error;
      return ((data ?? []) as AppointmentSlotRow[]).map((row) => ({
        id: "",
        confirmation_number: "",
        service_id: "",
        therapist_id: row.therapist_id,
        appointment_date: row.appointment_date,
        start_time: row.start_time,
        end_time: row.end_time,
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        special_requests: "",
        status: row.status,
        created_at: "",
        updated_at: "",
        location_id: row.location_id,
      })) as Appointment[];
    },
    enabled: !!date,
  });
}

export function useAllAppointments() {
  return useQuery({
    queryKey: ["all_appointments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .order("appointment_date", { ascending: false });
      if (error) throw error;
      return data as Appointment[];
    },
  });
}

/**
 * Generate available time slots based on therapist-aware availability.
 * 
 * When therapistId is provided: only check that specific therapist's conflicts.
 * When therapistId is null (no preference): a slot is available if ANY therapist
 * from allTherapists can take it. The slot only disappears when ALL therapists
 * are booked or blocked at that time.
 */
export function generateTimeSlots(
  openTime: string,
  closeTime: string,
  durationMinutes: number,
  existingAppointments: Appointment[],
  blockedTimes: BlockedTime[],
  therapistId?: string | null,
  allTherapists?: Therapist[]
): string[] {
  const slots: string[] = [];
  const [openH, openM] = openTime.split(":").map(Number);
  const [closeH, closeM] = closeTime.split(":").map(Number);

  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  for (let m = openMinutes; m + durationMinutes <= closeMinutes; m += 30) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    const slotStart = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    const endM = m + durationMinutes;
    const endH = Math.floor(endM / 60);
    const endMin = endM % 60;
    const slotEnd = `${String(endH).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;

    if (therapistId) {
      // Check specific therapist
      if (!isTherapistAvailable(therapistId, slotStart, slotEnd, existingAppointments, blockedTimes)) {
        continue;
      }
      slots.push(slotStart);
    } else if (allTherapists && allTherapists.length > 0) {
      // No preference: slot available if ANY therapist can take it
      const anyAvailable = allTherapists.some((t) =>
        isTherapistAvailable(t.id, slotStart, slotEnd, existingAppointments, blockedTimes)
      );
      // Also check global blocks (therapist_id is null)
      const globallyBlocked = blockedTimes.some((bt) => {
        if (bt.therapist_id !== null) return false; // therapist-specific, skip
        if (bt.start_time === null && bt.end_time === null) return true; // full day
        const btStart = bt.start_time?.substring(0, 5) || "00:00";
        const btEnd = bt.end_time?.substring(0, 5) || "23:59";
        return slotStart < btEnd && slotEnd > btStart;
      });
      if (anyAvailable && !globallyBlocked) {
        slots.push(slotStart);
      }
    } else {
      // Fallback: no therapist list provided, use old logic
      const hasConflict = existingAppointments.some((apt) => {
        const aptStart = apt.start_time.substring(0, 5);
        const aptEnd = apt.end_time.substring(0, 5);
        return slotStart < aptEnd && slotEnd > aptStart;
      });
      const isBlocked = blockedTimes.some((bt) => {
        if (bt.start_time === null && bt.end_time === null) return true;
        const btStart = bt.start_time?.substring(0, 5) || "00:00";
        const btEnd = bt.end_time?.substring(0, 5) || "23:59";
        return slotStart < btEnd && slotEnd > btStart;
      });
      if (!hasConflict && !isBlocked) {
        slots.push(slotStart);
      }
    }
  }

  return slots;
}

/** Check if a specific therapist is available for a given time range */
export function isTherapistAvailable(
  therapistId: string,
  slotStart: string,
  slotEnd: string,
  appointments: Appointment[],
  blockedTimes: BlockedTime[]
): boolean {
  // Check appointment conflicts for this therapist
  const hasConflict = appointments.some((apt) => {
    if (apt.therapist_id !== therapistId) return false;
    const aptStart = apt.start_time.substring(0, 5);
    const aptEnd = apt.end_time.substring(0, 5);
    return slotStart < aptEnd && slotEnd > aptStart;
  });
  if (hasConflict) return false;

  // Check blocks for this therapist or global blocks
  const isBlocked = blockedTimes.some((bt) => {
    // Only apply if block is for this therapist or for all (null)
    if (bt.therapist_id !== null && bt.therapist_id !== therapistId) return false;
    if (bt.start_time === null && bt.end_time === null) return true; // full day
    const btStart = bt.start_time?.substring(0, 5) || "00:00";
    const btEnd = bt.end_time?.substring(0, 5) || "23:59";
    return slotStart < btEnd && slotEnd > btStart;
  });

  return !isBlocked;
}

/**
 * Find an available therapist for a given time slot.
 * Returns the first available therapist, or null if none available.
 */
export function findAvailableTherapist(
  slotStart: string,
  durationMinutes: number,
  appointments: Appointment[],
  blockedTimes: BlockedTime[],
  therapists: Therapist[],
  preferredTherapistId?: string | null
): Therapist | null {
  const endM = timeToMinutes(slotStart) + durationMinutes;
  const slotEnd = minutesToTime(endM);

  // Try preferred therapist first
  if (preferredTherapistId) {
    const preferred = therapists.find((t) => t.id === preferredTherapistId);
    if (preferred && isTherapistAvailable(preferredTherapistId, slotStart, slotEnd, appointments, blockedTimes)) {
      return preferred;
    }
  }

  // Find any available therapist
  for (const t of therapists) {
    if (isTherapistAvailable(t.id, slotStart, slotEnd, appointments, blockedTimes)) {
      return t;
    }
  }
  return null;
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function generateConfirmationNumber(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "TS-";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}

export function getDayOfWeek(date: Date): string {
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  return days[date.getDay()];
}
