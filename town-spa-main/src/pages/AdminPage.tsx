import { useState, useMemo, useEffect } from "react";
import { Navigate, Link } from "react-router-dom";
import CustomerAnalysis from "@/components/admin/CustomerAnalysis";
import { Button } from "@/components/ui/button";
import AdminDashboard from "@/components/admin/AdminDashboard";
import StaffManagement from "@/components/admin/StaffManagement";
import StaffPerformance from "@/components/admin/StaffPerformance";

import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { SidebarProvider } from "@/components/ui/sidebar";
import {
  CalendarDays, Search, Filter, Plus, LogOut,
  Users, XCircle, BarChart3, UserCheck, UserX, Building2, MapPin, Pencil, Trash2,
  DollarSign, TrendingUp, Sparkles, ChevronRight, CheckCircle,
  Crown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import ReportDrillDown, { ReportType } from "@/components/admin/ReportDrillDown";
import CustomersTab from "@/components/admin/CustomersTab";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useIsAdmin, useAuth } from "@/hooks/useAuth";
import {
  useAllAppointments, useServices, useTherapists, useBlockedTimes, formatTime, formatPrice, Appointment, generateConfirmationNumber, Service, Therapist,
} from "@/hooks/useBookingData";
import { useAllServiceLocations, ServiceLocation } from "@/hooks/useServiceLocations";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Reserved",
  checked_in: "Checked In",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

const statusColors: Record<string, string> = {
  pending: "bg-accent text-accent-foreground border-border",
  confirmed: "bg-primary/10 text-primary border-primary/20",
  checked_in: "bg-blue-100 text-blue-800 border-blue-200",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  completed: "bg-accent text-foreground border-border",
  no_show: "bg-accent text-muted-foreground border-border",
};

const SECTION_TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  bookings: "Bookings",
  schedule: "Schedule",
  services: "Service Menu",
  staff: "Staff Management",
  "staff-performance": "Staff Performance",
  customers: "Customer Analysis",
  reports: "Reports",
  locations: "Locations",
};

const SCHEDULE_TIMES: string[] = [];
for (let h = 10; h < 22; h++) {
  SCHEDULE_TIMES.push(`${String(h).padStart(2, "0")}:00`);
  SCHEDULE_TIMES.push(`${String(h).padStart(2, "0")}:30`);
}

const SCHEDULE_SLOT_HEIGHT = 48;
const SCHEDULE_START_MINUTES = 10 * 60;
const SCHEDULE_END_MINUTES = 22 * 60;
const MINUTES_PER_SLOT = 30;
const PIXELS_PER_MINUTE = SCHEDULE_SLOT_HEIGHT / MINUTES_PER_SLOT;
const SCHEDULE_BODY_HEIGHT = (SCHEDULE_END_MINUTES - SCHEDULE_START_MINUTES) * PIXELS_PER_MINUTE;

const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.substring(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
};

const clampScheduleMinutes = (minutes: number) => Math.min(SCHEDULE_END_MINUTES, Math.max(SCHEDULE_START_MINUTES, minutes));

interface Location {
  id: string;
  name: string;
  address: string;
  is_active: boolean;
}

interface ServiceEditorData {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: string;
  locationIds: string[];
}

interface AppointmentStatusUpdate {
  status: string;
  updated_at: string;
  completed_at?: string;
}

interface BlockedTimeInsert {
  blocked_date: string;
  start_time: string | null;
  end_time: string | null;
  therapist_id: string | null;
  reason: string;
  location_id?: string;
}

function useAdminAssignedLocations(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin_locations", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from("admin_locations").select("location_id").eq("user_id", userId);
      if (error) return [];
      return data.map(d => d.location_id);
    },
    enabled: !!userId,
  });
}

function useAllLocations() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("locations").select("*").order("name");
      if (error) throw error;
      return data as Location[];
    },
  });
}

const AdminPage = () => {
  const { isAdmin, isSuperAdmin, isFrontDesk, loading, user } = useIsAdmin();
  const { signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: allAppointments, isLoading } = useAllAppointments();
  const { data: services } = useServices();
  const { data: allServiceLocations, isLoading: loadingSvcLocs } = useAllServiceLocations();
  const { data: allTherapists } = useTherapists();
  const { data: allLocations } = useAllLocations();
  const { data: assignedLocationIds } = useAdminAssignedLocations(user?.id);

  // Customer membership lookup
  const { data: allCustomers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("email, is_member, membership_plan").order("updated_at", { ascending: false });
      if (error) throw error;
      return data as { email: string; is_member: boolean; membership_plan: string }[];
    },
  });
  const customerMemberLookup = useMemo(() => {
    const map: Record<string, { is_member: boolean; membership_plan: string }> = {};
    allCustomers?.forEach(c => { map[c.email] = { is_member: c.is_member, membership_plan: c.membership_plan }; });
    return map;
  }, [allCustomers]);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const { data: todayBlockedTimes } = useBlockedTimes(todayStr);

  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();
  const [serviceFilter, setServiceFilter] = useState("all");
  const [therapistFilter, setTherapistFilter] = useState("all");
  const [activeReport, setActiveReport] = useState<{ type: ReportType; filterValue?: string } | null>(null);
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [blockDate, setBlockDate] = useState<Date | undefined>();
  const [blockStartTime, setBlockStartTime] = useState("");
  const [blockEndTime, setBlockEndTime] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [blockTherapistId, setBlockTherapistId] = useState<string>("all");
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [newBookingOpen, setNewBookingOpen] = useState(false);

  const [svcDialogOpen, setSvcDialogOpen] = useState(false);
  const [svcName, setSvcName] = useState("");
  const [svcDescription, setSvcDescription] = useState("");
  const [svcDuration, setSvcDuration] = useState("60");
  const [svcPrice, setSvcPrice] = useState("");
  const [svcLocationIds, setSvcLocationIds] = useState<string[]>([]);
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [editSvcLocDialogOpen, setEditSvcLocDialogOpen] = useState(false);
  const [editSvcLocIds, setEditSvcLocIds] = useState<string[]>([]);

  // Pending status toggle changes (not auto-saved)
  const [pendingStatusChanges, setPendingStatusChanges] = useState<Record<string, boolean>>({});
  const hasPendingChanges = Object.keys(pendingStatusChanges).length > 0;

  // Edit service dialog
  const [editSvcDialogOpen, setEditSvcDialogOpen] = useState(false);
  const [editSvcData, setEditSvcData] = useState<ServiceEditorData | null>(null);

  // Delete confirmation
  const [deleteSvcId, setDeleteSvcId] = useState<string | null>(null);
  const [deleteSvcDialogOpen, setDeleteSvcDialogOpen] = useState(false);

  // Walk-in booking form
  const [wbCustomerName, setWbCustomerName] = useState("");
  const [wbCustomerPhone, setWbCustomerPhone] = useState("");
  const [wbCustomerEmail, setWbCustomerEmail] = useState("");
  const [wbServiceId, setWbServiceId] = useState("");
  const [wbTherapistId, setWbTherapistId] = useState("any");
  const [wbLocationId, setWbLocationId] = useState("");
  const [wbDate, setWbDate] = useState<Date>(new Date());
  const [wbTime, setWbTime] = useState("");
  const [wbNotes, setWbNotes] = useState("");
  const [wbSubmitting, setWbSubmitting] = useState(false);

  const availableLocations = useMemo(() => {
    if (!allLocations) return [];
    if (isSuperAdmin) return allLocations;
    if (!assignedLocationIds?.length) return [];
    return allLocations.filter(l => assignedLocationIds.includes(l.id));
  }, [allLocations, isSuperAdmin, assignedLocationIds]);

  useEffect(() => {
    if (!isSuperAdmin && availableLocations.length === 1 && selectedLocationId === "all") {
      setSelectedLocationId(availableLocations[0].id);
    }
  }, [isSuperAdmin, availableLocations, selectedLocationId]);

  const therapists = useMemo(() => {
    if (!allTherapists) return [];
    if (selectedLocationId === "all") return allTherapists;
    return allTherapists.filter((t: Therapist) => t.location_id === selectedLocationId);
  }, [allTherapists, selectedLocationId]);

  const appointments = useMemo(() => {
    if (!allAppointments) return [];
    if (selectedLocationId === "all") return allAppointments;
    return allAppointments.filter(a => a.location_id === selectedLocationId);
  }, [allAppointments, selectedLocationId]);

  const calendarDateStr = format(calendarDate, "yyyy-MM-dd");
  const { data: calendarBlockedTimes } = useBlockedTimes(calendarDateStr, selectedLocationId === "all" ? undefined : selectedLocationId);

  const filteredCalendarAppointments = useMemo(() => {
    if (!appointments) return [];
    return appointments
      .filter((appointment) => appointment.appointment_date === calendarDateStr)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [appointments, calendarDateStr]);

  const serviceLookup = useMemo(() => {
    const map: Record<string, { name: string; price_cents: number }> = {};
    services?.forEach((s) => (map[s.id] = { name: s.name, price_cents: s.price_cents }));
    return map;
  }, [services]);

  const therapistLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allTherapists?.forEach((t) => (map[t.id] = t.name));
    return map;
  }, [allTherapists]);

  const locationLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allLocations?.forEach((l) => (map[l.id] = l.name));
    return map;
  }, [allLocations]);

  const revenueStats = useMemo(() => {
    if (!appointments || !services) return { today: 0, week: 0, month: 0, byLocation: {} as Record<string, number>, byService: {} as Record<string, number> };
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    let today = 0, week = 0, month = 0;
    const byLocation: Record<string, number> = {};
    const byService: Record<string, number> = {};
    appointments.filter(a => a.status === "completed").forEach(a => {
      const price = serviceLookup[a.service_id]?.price_cents || 0;
      const date = parseISO(a.appointment_date);
      if (a.appointment_date === todayStr) today += price;
      if (isWithinInterval(date, { start: weekStart, end: weekEnd })) week += price;
      if (isWithinInterval(date, { start: monthStart, end: monthEnd })) month += price;
      const locName = a.location_id ? (allLocations?.find(l => l.id === a.location_id)?.name || "Unknown") : "Unassigned";
      byLocation[locName] = (byLocation[locName] || 0) + price;
      const sName = serviceLookup[a.service_id]?.name || "Unknown";
      byService[sName] = (byService[sName] || 0) + price;
    });
    return { today, week, month, byLocation, byService };
  }, [appointments, services, serviceLookup, todayStr, allLocations]);

  const bookingStats = useMemo(() => {
    const today = appointments?.filter(a => a.appointment_date === todayStr) || [];
    const upcoming = appointments?.filter(a => a.appointment_date >= todayStr && (a.status === "confirmed" || a.status === "checked_in")) || [];
    const cancelled = appointments?.filter(a => a.status === "cancelled") || [];
    const completed = appointments?.filter(a => a.status === "completed") || [];
    const noShow = appointments?.filter(a => a.status === "no_show") || [];
    const checkedIn = appointments?.filter(a => a.appointment_date === todayStr && a.status === "checked_in") || [];
    return { today: today.length, upcoming: upcoming.length, cancelled: cancelled.length, completed: completed.length, noShow: noShow.length, checkedIn: checkedIn.length };
  }, [appointments, todayStr]);

  const therapistStatuses = useMemo(() => {
    if (!therapists || !appointments) return [];
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return therapists.map((t) => {
      const todayAppts = appointments.filter((a) => a.appointment_date === todayStr && a.therapist_id === t.id && a.status !== "cancelled").sort((a, b) => a.start_time.localeCompare(b.start_time));
      const isBlockedNow = todayBlockedTimes?.some((bt) => {
        if (bt.therapist_id !== null && bt.therapist_id !== t.id) return false;
        if (bt.start_time === null && bt.end_time === null) return true;
        const btStart = bt.start_time?.substring(0, 5) || "00:00";
        const btEnd = bt.end_time?.substring(0, 5) || "23:59";
        return currentTime >= btStart && currentTime < btEnd;
      }) || false;
      const currentAppt = todayAppts.find((a) => {
        const start = a.start_time.substring(0, 5);
        const end = a.end_time.substring(0, 5);
        return currentTime >= start && currentTime < end;
      });
      const nextAppt = todayAppts.find((a) => a.start_time.substring(0, 5) > currentTime);
      const isBusy = !!currentAppt || isBlockedNow;
      const busyUntil = currentAppt ? currentAppt.end_time.substring(0, 5) : null;
      return { therapist: t, isBusy, isBlockedNow, busyUntil, currentAppt, nextAppt, todayAppts };
    });
  }, [therapists, appointments, todayStr, todayBlockedTimes]);

  const therapistPerformance = useMemo(() => {
    if (!allTherapists || !appointments) return [];
    return therapists.map(t => {
      const tAppts = appointments.filter(a => a.therapist_id === t.id);
      const completedAppts = tAppts.filter(a => a.status === "completed");
      const revenue = completedAppts.reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);
      return { therapist: t, totalBookings: tAppts.length, completedBookings: completedAppts.length, revenue };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [therapists, appointments, serviceLookup, allTherapists]);

  const todayAppointments = useMemo(() => {
    return appointments?.filter((a) => a.appointment_date === todayStr && a.status !== "cancelled").sort((a, b) => a.start_time.localeCompare(b.start_time)) || [];
  }, [appointments, todayStr]);

  const filtered = useMemo(() => {
    if (!appointments) return [];
    return appointments.filter((apt) => {
      const matchesSearch = !search || apt.customer_name.toLowerCase().includes(search.toLowerCase()) || apt.customer_phone.includes(search) || apt.confirmation_number.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || apt.status === statusFilter;
      const matchesDate = !dateFilter || apt.appointment_date === format(dateFilter, "yyyy-MM-dd");
      const matchesService = serviceFilter === "all" || apt.service_id === serviceFilter;
      const matchesTherapist = therapistFilter === "all" || apt.therapist_id === therapistFilter;
      return matchesSearch && matchesStatus && matchesDate && matchesService && matchesTherapist;
    });
  }, [appointments, search, statusFilter, dateFilter, serviceFilter, therapistFilter]);

  const scheduleColumns = useMemo(() => {
    if (!therapists) return [];

    return therapists.map((therapist) => {
      const appointmentsForTherapist = filteredCalendarAppointments
        .filter((appointment) => appointment.therapist_id === therapist.id)
        .map((appointment) => {
          const startMinutes = clampScheduleMinutes(timeToMinutes(appointment.start_time));
          const endMinutes = clampScheduleMinutes(timeToMinutes(appointment.end_time));
          const durationMinutes = Math.max(endMinutes - startMinutes, MINUTES_PER_SLOT);

          return {
            appointment,
            top: (startMinutes - SCHEDULE_START_MINUTES) * PIXELS_PER_MINUTE,
            height: durationMinutes * PIXELS_PER_MINUTE,
          };
        });

      const blockedSegments = (calendarBlockedTimes || [])
        .filter((blockedTime) => blockedTime.therapist_id === null || blockedTime.therapist_id === therapist.id)
        .map((blockedTime) => {
          const startMinutes = clampScheduleMinutes(blockedTime.start_time ? timeToMinutes(blockedTime.start_time) : SCHEDULE_START_MINUTES);
          const endMinutes = clampScheduleMinutes(blockedTime.end_time ? timeToMinutes(blockedTime.end_time) : SCHEDULE_END_MINUTES);

          if (endMinutes <= startMinutes) return null;

          return {
            id: blockedTime.id,
            reason: blockedTime.reason || "Blocked",
            top: (startMinutes - SCHEDULE_START_MINUTES) * PIXELS_PER_MINUTE,
            height: (endMinutes - startMinutes) * PIXELS_PER_MINUTE,
          };
        })
        .filter((segment): segment is { id: string; reason: string; top: number; height: number } => segment !== null);

      return {
        therapist,
        appointments: appointmentsForTherapist,
        blockedSegments,
      };
    });
  }, [therapists, filteredCalendarAppointments, calendarBlockedTimes]);

  const updateStatus = async (id: string, status: string) => {
    const updateData: AppointmentStatusUpdate = { status, updated_at: new Date().toISOString() };
    if (status === "completed") updateData.completed_at = new Date().toISOString();
    const { error } = await supabase.from("appointments").update(updateData).eq("id", id);
    if (error) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    } else {
      toast({ title: "Updated", description: `Booking status changed to ${STATUS_LABELS[status] || status}` });
      queryClient.invalidateQueries({ queryKey: ["all_appointments"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    }
  };

  const handleBlockTime = async () => {
    if (!blockDate) return;
    const insertData: BlockedTimeInsert = {
      blocked_date: format(blockDate, "yyyy-MM-dd"),
      start_time: blockStartTime || null,
      end_time: blockEndTime || null,
      therapist_id: blockTherapistId === "all" ? null : blockTherapistId,
      reason: blockReason,
    };
    if (selectedLocationId !== "all") insertData.location_id = selectedLocationId;
    const { error } = await supabase.from("blocked_times").insert(insertData);
    if (error) {
      toast({ title: "Error", description: "Failed to block time: " + error.message, variant: "destructive" });
    } else {
      toast({ title: "Time Blocked", description: "The time slot has been blocked." });
      setBlockDialogOpen(false);
      setBlockDate(undefined); setBlockStartTime(""); setBlockEndTime(""); setBlockReason(""); setBlockTherapistId("all");
      queryClient.invalidateQueries({ queryKey: ["blocked_times"] });
    }
  };

  const handleAddService = async () => {
    if (!svcName.trim()) return;
    const { data: newSvc, error } = await supabase.from("services").insert({
      name: svcName,
      description: svcDescription,
      duration_minutes: parseInt(svcDuration) || 60,
      price_cents: Math.round(parseFloat(svcPrice || "0") * 100),
    }).select("id").single();
    if (error) {
      toast({ title: "Error", description: "Failed to add service", variant: "destructive" });
    } else {
      // Save location assignments
      if (newSvc && svcLocationIds.length > 0) {
        await supabase.from("service_locations").insert(
          svcLocationIds.map(lid => ({ service_id: newSvc.id, location_id: lid }))
        );
      }
      toast({ title: "Added", description: `${svcName} added to menu` });
      setSvcDialogOpen(false);
      setSvcName(""); setSvcDescription(""); setSvcDuration("60"); setSvcPrice(""); setSvcLocationIds([]);
      queryClient.invalidateQueries({ queryKey: ["services"] });
      queryClient.invalidateQueries({ queryKey: ["service_locations"] });
    }
  };

  const handleSaveServiceLocations = async () => {
    if (!editingSvcId) return;
    // Delete existing, then insert new
    await supabase.from("service_locations").delete().eq("service_id", editingSvcId);
    if (editSvcLocIds.length > 0) {
      await supabase.from("service_locations").insert(
        editSvcLocIds.map(lid => ({ service_id: editingSvcId, location_id: lid }))
      );
    }
    toast({ title: "Updated", description: "Service locations updated" });
    setEditSvcLocDialogOpen(false);
    setEditingSvcId(null);
    queryClient.invalidateQueries({ queryKey: ["service_locations"] });
  };

  const openEditLocations = (serviceId: string) => {
    setEditingSvcId(serviceId);
    const current = allServiceLocations?.filter(sl => sl.service_id === serviceId).map(sl => sl.location_id) || [];
    setEditSvcLocIds(current);
    setEditSvcLocDialogOpen(true);
  };

  const togglePendingStatus = (id: string, currentActive: boolean) => {
    setPendingStatusChanges(prev => {
      const next = { ...prev };
      // If already pending and toggling back to original, remove the pending change
      if (id in next) {
        delete next[id];
      } else {
        next[id] = !currentActive;
      }
      return next;
    });
  };

  const handleSaveStatusChanges = async () => {
    const entries = Object.entries(pendingStatusChanges);
    if (entries.length === 0) return;
    for (const [id, newActive] of entries) {
      await supabase.from("services").update({ is_active: newActive }).eq("id", id);
    }
    setPendingStatusChanges({});
    queryClient.invalidateQueries({ queryKey: ["services"] });
    toast({ title: "Saved", description: `${entries.length} service status(es) updated` });
  };

  const openEditService = (s: Service) => {
    const svcLocs = allServiceLocations?.filter(sl => sl.service_id === s.id).map(sl => sl.location_id) || [];
    setEditSvcData({ id: s.id, name: s.name, description: s.description || "", duration: String(s.duration_minutes), price: String(s.price_cents / 100), locationIds: svcLocs });
    setEditSvcDialogOpen(true);
  };

  const handleSaveEditService = async () => {
    if (!editSvcData) return;
    const { error } = await supabase.from("services").update({
      name: editSvcData.name,
      description: editSvcData.description,
      duration_minutes: parseInt(editSvcData.duration) || 60,
      price_cents: Math.round(parseFloat(editSvcData.price || "0") * 100),
    }).eq("id", editSvcData.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    // Update locations
    await supabase.from("service_locations").delete().eq("service_id", editSvcData.id);
    if (editSvcData.locationIds.length > 0) {
      await supabase.from("service_locations").insert(editSvcData.locationIds.map(lid => ({ service_id: editSvcData.id, location_id: lid })));
    }
    toast({ title: "Updated", description: `${editSvcData.name} updated` });
    setEditSvcDialogOpen(false);
    setEditSvcData(null);
    queryClient.invalidateQueries({ queryKey: ["services"] });
    queryClient.invalidateQueries({ queryKey: ["service_locations"] });
  };

  const handleDeleteService = async () => {
    if (!deleteSvcId) return;
    // Soft-delete by deactivating, or hard-delete service_locations + therapist_services
    // We'll deactivate to preserve historical records
    await supabase.from("services").update({ is_active: false }).eq("id", deleteSvcId);
    await supabase.from("service_locations").delete().eq("service_id", deleteSvcId);
    await supabase.from("therapist_services").delete().eq("service_id", deleteSvcId);
    toast({ title: "Deleted", description: "Service removed from active usage" });
    setDeleteSvcDialogOpen(false);
    setDeleteSvcId(null);
    queryClient.invalidateQueries({ queryKey: ["services"] });
    queryClient.invalidateQueries({ queryKey: ["service_locations"] });
    queryClient.invalidateQueries({ queryKey: ["therapist_services"] });
  };

  const handleWalkInBooking = async () => {
    if (!wbCustomerName.trim() || !wbServiceId || !wbLocationId || !wbTime) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setWbSubmitting(true);
    const svc = services?.find(s => s.id === wbServiceId);
    const dur = svc?.duration_minutes || 60;
    const [h, m] = wbTime.split(":").map(Number);
    const endM = h * 60 + m + dur;
    const endTime = `${String(Math.floor(endM / 60)).padStart(2, "0")}:${String(endM % 60).padStart(2, "0")}`;
    const confirmationNumber = generateConfirmationNumber();

    // Auto-detect membership from customer record
    const memberInfo = wbCustomerEmail ? customerMemberLookup[wbCustomerEmail] : null;
    const isMember = memberInfo?.is_member || false;

    const { error } = await supabase.from("appointments").insert({
      confirmation_number: confirmationNumber,
      customer_name: wbCustomerName,
      customer_phone: wbCustomerPhone,
      customer_email: wbCustomerEmail,
      service_id: wbServiceId,
      therapist_id: wbTherapistId === "any" ? null : wbTherapistId,
      location_id: wbLocationId,
      appointment_date: format(wbDate, "yyyy-MM-dd"),
      start_time: wbTime,
      end_time: endTime,
      source: "walk-in",
      status: "confirmed",
      is_member: isMember,
    });
    setWbSubmitting(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Booking Created", description: `Walk-in booking ${confirmationNumber} created.` });
    setNewBookingOpen(false);
    setWbCustomerName(""); setWbCustomerPhone(""); setWbCustomerEmail("");
    setWbServiceId(""); setWbTherapistId("any"); setWbLocationId(""); setWbTime(""); setWbNotes("");
    queryClient.invalidateQueries({ queryKey: ["all_appointments"] });
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>;
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-light mb-2" style={{ fontFamily: "'Cormorant', serif" }}>Access Denied</h2>
            <p className="text-muted-foreground text-sm mb-6">Your account does not have admin privileges.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" asChild><Link to="/">Back to Site</Link></Button>
              <Button variant="ghost" onClick={signOut}>Sign Out</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!isSuperAdmin && availableLocations.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-light mb-2" style={{ fontFamily: "'Cormorant', serif" }}>No Location Assigned</h2>
            <p className="text-muted-foreground text-sm mb-6">Your account has not been assigned to any storefront.</p>
            <Button variant="ghost" onClick={signOut}>Sign Out</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const renderDashboard = () => {
    if (activeReport) {
      return (
        <ReportDrillDown
          type={activeReport.type}
          filterValue={activeReport.filterValue}
          appointments={appointments || []}
          serviceLookup={serviceLookup}
          therapistLookup={therapistLookup}
          locationLookup={locationLookup}
          allServices={(services || []).map(s => ({ id: s.id, name: s.name }))}
          allTherapists={(allTherapists || []).map(t => ({ id: t.id, name: t.name }))}
          allLocations={(allLocations || []).map(l => ({ id: l.id, name: l.name }))}
          onBack={() => setActiveReport(null)}
        />
      );
    }

    return (
      <AdminDashboard
        appointments={appointments || []}
        services={services || []}
        therapists={therapists || []}
        allLocations={allLocations || []}
        serviceLookup={serviceLookup}
        therapistLookup={therapistLookup}
        locationLookup={locationLookup}
        onOpenReport={(type, filterValue) => setActiveReport({ type, filterValue })}
        onUpdateStatus={updateStatus}
      />
    );
  };

  const renderBookings = () => (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search name, phone, or confirmation #" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><Filter className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="confirmed">Reserved</SelectItem>
            <SelectItem value="checked_in">Checked In</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="no_show">No-show</SelectItem>
          </SelectContent>
        </Select>
        <Select value={serviceFilter} onValueChange={setServiceFilter}>
          <SelectTrigger className="w-[160px]"><Sparkles className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Services</SelectItem>
            {services?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={therapistFilter} onValueChange={setTherapistFilter}>
          <SelectTrigger className="w-[160px]"><Users className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Therapists</SelectItem>
            {therapists?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[140px]">
              <CalendarDays className="h-4 w-4 mr-2" />
              {dateFilter ? format(dateFilter, "MMM d") : "Date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar mode="single" selected={dateFilter} onSelect={setDateFilter} className="p-3 pointer-events-auto" />
            {dateFilter && (
              <div className="p-2 border-t"><Button variant="ghost" size="sm" className="w-full" onClick={() => setDateFilter(undefined)}>Clear</Button></div>
            )}
          </PopoverContent>
        </Popover>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Confirmation</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Therapist</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No bookings found</TableCell></TableRow>
                ) : (
                  filtered.map((apt) => (
                    <TableRow key={apt.id}>
                      <TableCell className="font-mono text-xs">{apt.confirmation_number}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <p className="font-medium text-sm">{apt.customer_name}</p>
                            <p className="text-xs text-muted-foreground">{apt.customer_phone}</p>
                          </div>
                          {customerMemberLookup[apt.customer_email]?.is_member && (
                            <Badge variant="default" className="gap-0.5 bg-amber-500 hover:bg-amber-600 text-[9px] px-1.5 py-0">
                              <Crown className="h-2.5 w-2.5" /> Member
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{serviceLookup[apt.service_id]?.name || "—"}</TableCell>
                      <TableCell className="text-sm">{apt.location_id ? locationLookup[apt.location_id] || "—" : "—"}</TableCell>
                      <TableCell className="text-sm">{apt.appointment_date}</TableCell>
                      <TableCell className="text-sm">{formatTime(apt.start_time.substring(0, 5))}</TableCell>
                      <TableCell className="text-sm">{apt.therapist_id ? therapistLookup[apt.therapist_id] || "—" : "Any"}</TableCell>
                      <TableCell>
                        <span className={cn("text-xs px-2 py-1 rounded-full border", statusColors[apt.status])}>{STATUS_LABELS[apt.status] || apt.status}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {apt.status === "confirmed" && (
                            <Button size="sm" variant="outline" className="h-7 text-[10px] gap-1 border-blue-300 text-blue-700 hover:bg-blue-50" onClick={() => updateStatus(apt.id, "checked_in")}>
                              <UserCheck className="h-3 w-3" /> Check In
                            </Button>
                          )}
                          {(apt.status === "confirmed" || apt.status === "checked_in") && (
                            <Button size="sm" variant="outline" className="h-7 text-[10px] gap-1" onClick={() => updateStatus(apt.id, "completed")}>
                              <CheckCircle className="h-3 w-3" /> Complete
                            </Button>
                          )}
                          <Select value={apt.status} onValueChange={(val) => updateStatus(apt.id, val)}>
                            <SelectTrigger className="h-8 text-xs w-[120px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="confirmed">Reserved</SelectItem>
                              <SelectItem value="checked_in">Checked In</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                              <SelectItem value="no_show">No-show</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderSchedule = () => (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-6">
        <Card className="shrink-0">
          <CardContent className="p-4">
            <Calendar mode="single" selected={calendarDate} onSelect={(d) => d && setCalendarDate(d)} className="p-0 pointer-events-auto" />
          </CardContent>
        </Card>
        <div className="flex-1 overflow-x-auto">
          <div className="mb-3">
            <h3 className="text-lg font-medium" style={{ fontFamily: "'Cormorant', serif" }}>{format(calendarDate, "EEEE, MMMM d, yyyy")}</h3>
            <p className="text-xs text-muted-foreground mt-1">Schedule by therapist · 30-minute intervals</p>
          </div>
          {therapists && therapists.length > 0 ? (
            <div className="border rounded-lg overflow-auto">
              <div className="min-w-max">
                <div className="sticky top-0 z-20 flex border-b border-border bg-muted/50">
                  <div className="sticky left-0 z-30 w-20 shrink-0 border-r border-border bg-muted/50 p-2 text-left text-xs font-medium text-muted-foreground">
                    Time
                  </div>
                  {scheduleColumns.map(({ therapist }) => (
                    <div key={therapist.id} className="w-44 shrink-0 border-r border-border p-2 text-center text-xs font-medium last:border-r-0">
                      {therapist.name}
                    </div>
                  ))}
                </div>

                <div className="flex">
                  <div className="sticky left-0 z-10 w-20 shrink-0 border-r border-border bg-background">
                    {SCHEDULE_TIMES.map((time) => (
                      <div key={time} className="border-b border-border/80 pr-3 pt-1 text-right font-mono text-xs text-muted-foreground last:border-b-0" style={{ height: `${SCHEDULE_SLOT_HEIGHT}px` }}>
                        {formatTime(time)}
                      </div>
                    ))}
                  </div>

                  {scheduleColumns.map(({ therapist, appointments, blockedSegments }) => (
                    <div key={therapist.id} className="relative w-44 shrink-0 border-r border-border last:border-r-0" style={{ height: `${SCHEDULE_BODY_HEIGHT}px` }}>
                      {SCHEDULE_TIMES.map((time, index) => (
                        <div
                          key={`${therapist.id}-${time}`}
                          className="absolute inset-x-0 border-b border-border/80 last:border-b-0"
                          style={{
                            top: `${index * SCHEDULE_SLOT_HEIGHT}px`,
                            height: `${SCHEDULE_SLOT_HEIGHT}px`,
                          }}
                        />
                      ))}

                      {blockedSegments.map((segment) => (
                        <div
                          key={segment.id}
                          className="absolute inset-x-1 z-0 overflow-hidden rounded-md border border-destructive/20 bg-destructive/5"
                          style={{
                            top: `${segment.top}px`,
                            height: `${segment.height}px`,
                          }}
                        >
                          <div className="box-border flex h-full items-start justify-center p-2 text-center">
                            <div>
                              <span className="text-[11px] font-medium text-destructive">Blocked</span>
                              <p className="truncate text-[10px] text-destructive/70">{segment.reason}</p>
                            </div>
                          </div>
                        </div>
                      ))}

                      {appointments.map(({ appointment, top, height }) => {
                        const compact = height < SCHEDULE_SLOT_HEIGHT * 2;

                        return (
                          <div
                            key={appointment.id}
                            className="absolute inset-x-1 z-10"
                            style={{
                              top: `${top}px`,
                              height: `${height}px`,
                            }}
                          >
                            <div
                              className="flex h-full flex-col overflow-hidden rounded-r-md border-primary bg-primary/10"
                              style={{
                                borderLeftWidth: "3px",
                                borderLeftStyle: "solid",
                                boxSizing: "border-box",
                              }}
                            >
                              <div className={cn("box-border flex h-full flex-col overflow-hidden", compact ? "gap-0.5 p-1.5" : "gap-1 p-2")}>
                                <div className="flex items-center gap-1">
                                  <p className="truncate text-xs font-semibold text-foreground">{appointment.customer_name}</p>
                                  {customerMemberLookup[appointment.customer_email]?.is_member && (
                                    <Crown className="h-3 w-3 shrink-0 text-amber-500" />
                                  )}
                                </div>
                                <p className="truncate text-[11px] text-muted-foreground">{serviceLookup[appointment.service_id]?.name || "Service"}</p>
                                {!compact && (
                                  <p className="text-[10px] text-muted-foreground">
                                    {formatTime(appointment.start_time.substring(0, 5))} – {formatTime(appointment.end_time.substring(0, 5))}
                                  </p>
                                )}
                                <div className="mt-auto">
                                  <Select value={appointment.status} onValueChange={(value) => updateStatus(appointment.id, value)}>
                                    <SelectTrigger className={cn("w-full border", compact ? "h-5 px-1.5 text-[9px]" : "h-6 text-[10px]", statusColors[appointment.status])}>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="confirmed">Reserved</SelectItem>
                                      <SelectItem value="checked_in">Checked In</SelectItem>
                                      <SelectItem value="completed">Completed</SelectItem>
                                      <SelectItem value="cancelled">Cancelled</SelectItem>
                                      <SelectItem value="no_show">No-show</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No therapists at this location</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderServices = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Service Menu</h2>
          {hasPendingChanges && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20 animate-pulse">
              Unsaved changes
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={handleSaveStatusChanges} disabled={!hasPendingChanges} variant={hasPendingChanges ? "default" : "outline"}>
            Save Changes
          </Button>
          <Dialog open={svcDialogOpen} onOpenChange={setSvcDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Add Service</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Service</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Service Name *</Label><Input value={svcName} onChange={e => setSvcName(e.target.value)} placeholder="e.g. Thai Massage" /></div>
                <div><Label>Description</Label><Textarea value={svcDescription} onChange={e => setSvcDescription(e.target.value)} placeholder="Service description..." className="resize-none" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Duration (min)</Label><Input type="number" value={svcDuration} onChange={e => setSvcDuration(e.target.value)} /></div>
                  <div><Label>Price ($)</Label><Input type="number" step="0.01" value={svcPrice} onChange={e => setSvcPrice(e.target.value)} placeholder="0.00" /></div>
                </div>
                <div>
                  <Label className="mb-2 block">Available at Locations</Label>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto border rounded-md p-3">
                    {allLocations?.map(loc => (
                      <label key={loc.id} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox checked={svcLocationIds.includes(loc.id)} onCheckedChange={(checked) => { setSvcLocationIds(prev => checked ? [...prev, loc.id] : prev.filter(id => id !== loc.id)); }} />
                        <span className="text-sm">{loc.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Leave empty = available at all locations</p>
                </div>
                <Button className="w-full" onClick={handleAddService} disabled={!svcName.trim()}>Add Service</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Locations</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services?.map(s => {
                const svcLocs = allServiceLocations?.filter(sl => sl.service_id === s.id) || [];
                const locNames = svcLocs.map(sl => allLocations?.find(l => l.id === sl.location_id)?.name).filter(Boolean);
                const isPending = s.id in pendingStatusChanges;
                const displayActive = isPending ? pendingStatusChanges[s.id] : s.is_active;
                return (
                  <TableRow key={s.id} className={isPending ? "bg-accent/50" : ""}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{s.description}</TableCell>
                    <TableCell>{s.duration_minutes} min</TableCell>
                    <TableCell className="font-medium">{formatPrice(s.price_cents)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {locNames.length > 0 ? locNames.map((n, i) => (
                          <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-secondary-foreground">{n}</span>
                        )) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">All</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch checked={displayActive} onCheckedChange={() => togglePendingStatus(s.id, s.is_active)} />
                        <span className={cn("text-xs", displayActive ? "text-primary" : "text-muted-foreground")}>
                          {displayActive ? "Active" : "Off"}
                        </span>
                        {isPending && <span className="text-[10px] text-destructive">•</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditService(s)} title="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { setDeleteSvcId(s.id); setDeleteSvcDialogOpen(true); }} title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Service Dialog */}
      <Dialog open={editSvcDialogOpen} onOpenChange={(open) => { setEditSvcDialogOpen(open); if (!open) setEditSvcData(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Service</DialogTitle></DialogHeader>
          {editSvcData && (
            <div className="space-y-4">
              <div><Label>Service Name *</Label><Input value={editSvcData.name} onChange={e => setEditSvcData({ ...editSvcData, name: e.target.value })} /></div>
              <div><Label>Description</Label><Textarea value={editSvcData.description} onChange={e => setEditSvcData({ ...editSvcData, description: e.target.value })} className="resize-none" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Duration (min)</Label><Input type="number" value={editSvcData.duration} onChange={e => setEditSvcData({ ...editSvcData, duration: e.target.value })} /></div>
                <div><Label>Price ($)</Label><Input type="number" step="0.01" value={editSvcData.price} onChange={e => setEditSvcData({ ...editSvcData, price: e.target.value })} /></div>
              </div>
              <div>
                <Label className="mb-2 block">Available at Locations</Label>
                <div className="space-y-2 max-h-[200px] overflow-y-auto border rounded-md p-3">
                  {allLocations?.map(loc => (
                    <label key={loc.id} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox checked={editSvcData.locationIds.includes(loc.id)} onCheckedChange={(checked) => { setEditSvcData({ ...editSvcData, locationIds: checked ? [...editSvcData.locationIds, loc.id] : editSvcData.locationIds.filter(id => id !== loc.id) }); }} />
                      <span className="text-sm">{loc.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Button className="w-full" onClick={handleSaveEditService} disabled={!editSvcData.name.trim()}>Save Changes</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteSvcDialogOpen} onOpenChange={setDeleteSvcDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Service</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will deactivate the service, remove it from all locations and staff assignments, and hide it from the booking flow. Historical booking records will be preserved.
          </p>
          <div className="flex gap-2 justify-end mt-4">
            <Button variant="outline" onClick={() => setDeleteSvcDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteService}>Delete Service</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Service Locations Dialog */}
      <Dialog open={editSvcLocDialogOpen} onOpenChange={setEditSvcLocDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Locations</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Select which locations offer this service.</p>
            <div className="space-y-2 max-h-[300px] overflow-y-auto border rounded-md p-3">
              {allLocations?.map(loc => (
                <label key={loc.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={editSvcLocIds.includes(loc.id)} onCheckedChange={(checked) => { setEditSvcLocIds(prev => checked ? [...prev, loc.id] : prev.filter(id => id !== loc.id)); }} />
                  <span className="text-sm">{loc.name}</span>
                </label>
              ))}
            </div>
            <Button className="w-full" onClick={handleSaveServiceLocations}>Save Locations</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );

  const renderStaff = () => (
    <StaffManagement
      selectedLocationId={selectedLocationId}
      allLocations={(allLocations || []).map(l => ({ id: l.id, name: l.name }))}
      isSuperAdmin={isSuperAdmin}
    />
  );

  const renderReports = () => {
    if (activeReport) {
      return (
        <ReportDrillDown
          type={activeReport.type}
          filterValue={activeReport.filterValue}
          appointments={appointments || []}
          serviceLookup={serviceLookup}
          therapistLookup={therapistLookup}
          locationLookup={locationLookup}
          allServices={(services || []).map(s => ({ id: s.id, name: s.name }))}
          allTherapists={(allTherapists || []).map(t => ({ id: t.id, name: t.name }))}
          allLocations={(allLocations || []).map(l => ({ id: l.id, name: l.name }))}
          onBack={() => setActiveReport(null)}
        />
      );
    }

    return (
      <div className="space-y-8">
        <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Reports</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "Today's Revenue", report: "today_revenue" as ReportType, value: formatPrice(revenueStats.today) },
            { label: "Weekly Revenue", report: "week_revenue" as ReportType, value: formatPrice(revenueStats.week) },
            { label: "Monthly Revenue", report: "month_revenue" as ReportType, value: formatPrice(revenueStats.month) },
            { label: "Revenue by Location", report: "revenue_by_location" as ReportType, value: `${Object.keys(revenueStats.byLocation).length} locations` },
            { label: "Revenue by Service", report: "revenue_by_service" as ReportType, value: `${Object.keys(revenueStats.byService).length} services` },
            { label: "Completed Bookings", report: "completed" as ReportType, value: String(bookingStats.completed) },
          ].map(({ label, report, value }) => (
            <Card key={label} className="cursor-pointer hover:shadow-md transition-shadow group" onClick={() => setActiveReport({ type: report })}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-semibold mt-1">{value}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/0 group-hover:text-muted-foreground transition-colors" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderLocations = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Locations</h2>
        <Button size="sm" variant="outline" asChild>
          <Link to="/admin/locations"><Building2 className="h-4 w-4 mr-1" /> Manage Locations</Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {allLocations?.map(l => (
          <Card key={l.id}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{l.name}</p>
                  <p className="text-xs text-muted-foreground">{l.address}</p>
                </div>
              </div>
              <div className="mt-3">
                <span className={cn("text-xs px-2 py-0.5 rounded-full border", l.is_active ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground")}>
                  {l.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "dashboard": return renderDashboard();
      case "bookings": return renderBookings();
      case "schedule": return renderSchedule();
      case "services": return isSuperAdmin ? renderServices() : renderDashboard();
      case "staff": return renderStaff();
      case "staff-performance": return (
        <StaffPerformance
          selectedLocationId={selectedLocationId}
          allLocations={(allLocations || []).map(l => ({ id: l.id, name: l.name }))}
        />
      );
      case "customers": return (
        <CustomerAnalysis
          appointments={appointments || []}
          serviceLookup={serviceLookup}
          locationLookup={locationLookup}
          therapistLookup={therapistLookup}
          locations={(allLocations || []).map(l => ({ id: l.id, name: l.name }))}
        />
      );
      case "reports": return renderReports();
      case "locations": return isSuperAdmin ? renderLocations() : renderDashboard();
      default: return renderDashboard();
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar
          isSuperAdmin={isSuperAdmin}
          onSignOut={signOut}
          onSectionChange={setActiveSection}
          activeSection={activeSection}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <AdminHeader
            pageTitle={SECTION_TITLES[activeSection] || "Dashboard"}
            availableLocations={availableLocations}
            selectedLocationId={selectedLocationId}
            onLocationChange={setSelectedLocationId}
            isSuperAdmin={isSuperAdmin}
            onBlockTimeClick={() => setBlockDialogOpen(true)}
            onNewBookingClick={() => {
              setWbDate(new Date());
              if (selectedLocationId !== "all") setWbLocationId(selectedLocationId);
              setNewBookingOpen(true);
            }}
          />

          <main className="flex-1 p-4 overflow-auto">
            {renderContent()}
          </main>
        </div>
      </div>

      {/* Block Time Dialog */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Block Unavailable Time</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Therapist</Label>
              <Select value={blockTherapistId} onValueChange={setBlockTherapistId}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Therapists</SelectItem>
                  {therapists?.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Calendar mode="single" selected={blockDate} onSelect={setBlockDate} className="p-3 pointer-events-auto rounded-lg border mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Start Time (optional)</Label><Input type="time" value={blockStartTime} onChange={(e) => setBlockStartTime(e.target.value)} /></div>
              <div><Label>End Time (optional)</Label><Input type="time" value={blockEndTime} onChange={(e) => setBlockEndTime(e.target.value)} /></div>
            </div>
            <p className="text-xs text-muted-foreground">Leave times empty to block the entire day.</p>
            <div><Label>Reason</Label><Textarea value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason..." className="resize-none" /></div>
            <Button className="w-full" onClick={handleBlockTime} disabled={!blockDate}>Block Time</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Walk-in Booking Dialog */}
      <Dialog open={newBookingOpen} onOpenChange={setNewBookingOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>New Walk-in Booking</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Customer Name *</Label><Input value={wbCustomerName} onChange={e => setWbCustomerName(e.target.value)} className="h-9 text-sm" /></div>
              <div><Label className="text-xs">Phone</Label><Input value={wbCustomerPhone} onChange={e => setWbCustomerPhone(e.target.value)} className="h-9 text-sm" /></div>
            </div>
            <div>
              <Label className="text-xs">Email</Label>
              <Input value={wbCustomerEmail} onChange={e => setWbCustomerEmail(e.target.value)} className="h-9 text-sm" />
              {wbCustomerEmail && customerMemberLookup[wbCustomerEmail]?.is_member && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Badge variant="default" className="gap-0.5 bg-amber-500 hover:bg-amber-600 text-[10px] px-1.5 py-0">
                    <Crown className="h-2.5 w-2.5" /> Member — {customerMemberLookup[wbCustomerEmail].membership_plan ? customerMemberLookup[wbCustomerEmail].membership_plan.charAt(0).toUpperCase() + customerMemberLookup[wbCustomerEmail].membership_plan.slice(1) : "Active"}
                  </Badge>
                </div>
              )}
            </div>
            <div><Label className="text-xs">Location *</Label>
              <Select value={wbLocationId} onValueChange={setWbLocationId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select location" /></SelectTrigger>
                <SelectContent>
                  {availableLocations.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Service *</Label>
              <Select value={wbServiceId} onValueChange={setWbServiceId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select service" /></SelectTrigger>
                <SelectContent>
                  {services?.filter(s => s.is_active).map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name} — {s.duration_minutes}min — {formatPrice(s.price_cents)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Therapist</Label>
              <Select value={wbTherapistId} onValueChange={setWbTherapistId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any Available</SelectItem>
                  {therapists?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full h-9 text-sm justify-start">
                      <CalendarDays className="h-3.5 w-3.5 mr-2" />
                      {format(wbDate, "MMM d, yyyy")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={wbDate} onSelect={d => d && setWbDate(d)} className="pointer-events-auto" /></PopoverContent>
                </Popover>
              </div>
              <div><Label className="text-xs">Time *</Label>
                <Select value={wbTime} onValueChange={setWbTime}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select time" /></SelectTrigger>
                  <SelectContent>
                    {SCHEDULE_TIMES.map(t => <SelectItem key={t} value={t}>{formatTime(t)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label className="text-xs">Notes</Label><Textarea value={wbNotes} onChange={e => setWbNotes(e.target.value)} className="resize-none text-sm h-16" placeholder="Special requests..." /></div>
            <Button className="w-full" onClick={handleWalkInBooking} disabled={wbSubmitting || !wbCustomerName.trim() || !wbServiceId || !wbLocationId || !wbTime}>
              {wbSubmitting ? "Creating..." : "Create Booking"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};

export default AdminPage;
