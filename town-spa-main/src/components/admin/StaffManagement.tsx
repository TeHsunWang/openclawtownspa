import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Search, Plus, ArrowUpDown, Archive, Trash2, Pencil, CalendarDays,
  Clock, X, Check, UserPlus,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/hooks/useBookingData";

interface StaffManagementProps {
  selectedLocationId: string;
  allLocations: { id: string; name: string }[];
  isSuperAdmin: boolean;
}

// ─── Data hooks ───────────────────────────────────────────

function useStaffTherapists() {
  return useQuery({
    queryKey: ["staff_therapists_all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapists")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });
}

function useTherapistServices(therapistId: string | null) {
  return useQuery({
    queryKey: ["therapist_services", therapistId],
    enabled: !!therapistId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapist_services" as any)
        .select("*")
        .eq("therapist_id", therapistId!);
      if (error) throw error;
      return data as any[];
    },
  });
}

function useTherapistHours(therapistId: string | null) {
  return useQuery({
    queryKey: ["therapist_hours", therapistId],
    enabled: !!therapistId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapist_hours" as any)
        .select("*")
        .eq("therapist_id", therapistId!);
      if (error) throw error;
      return data as any[];
    },
  });
}


function useTherapistTimeOffs(therapistId: string | null) {
  return useQuery({
    queryKey: ["therapist_time_offs", therapistId],
    enabled: !!therapistId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapist_time_offs" as any)
        .select("*")
        .eq("therapist_id", therapistId!)
        .order("start_date");
      if (error) throw error;
      return data as any[];
    },
  });
}

function useAllServices() {
  return useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

// ─── Helpers ──────────────────────────────────────────────

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS: Record<string, string> = {
  monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu",
  friday: "Fri", saturday: "Sat", sunday: "Sun",
};

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

function getStaffStatus(t: any): "active" | "idle" | "unavailable" {
  if (t.is_archived) return "unavailable";
  if (!t.is_active) return "unavailable";
  return "active";
}

const statusBadge: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  idle: { label: "Idle", className: "bg-amber-100 text-amber-700 border-amber-200" },
  unavailable: { label: "Unavailable", className: "bg-muted text-muted-foreground border-border" },
};

// ─── Component ────────────────────────────────────────────

const StaffManagement = ({ selectedLocationId, allLocations, isSuperAdmin }: StaffManagementProps) => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: allStaff, isLoading } = useStaffTherapists();
  const { data: allServices } = useAllServices();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [sortAsc, setSortAsc] = useState(true);
  const [newStaffOpen, setNewStaffOpen] = useState(false);
  const [editStaffOpen, setEditStaffOpen] = useState(false);

  // New staff form
  const [newName, setNewName] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newRole, setNewRole] = useState("Therapist");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newBio, setNewBio] = useState("");
  const [newLocationId, setNewLocationId] = useState<string>("");

  // ── Derived data ──
  const filteredStaff = useMemo(() => {
    if (!allStaff) return [];
    const list = allStaff.filter((t: any) => {
      if (!showArchived && t.is_archived) return false;
      if (selectedLocationId !== "all" && t.location_id !== selectedLocationId) return false;
      if (searchQuery) return t.name.toLowerCase().includes(searchQuery.toLowerCase());
      return true;
    });
    list.sort((a: any, b: any) => sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
    return list;
  }, [allStaff, searchQuery, showArchived, selectedLocationId, sortAsc]);

  const selected = useMemo(() => {
    if (!selectedId || !allStaff) return null;
    return allStaff.find((t: any) => t.id === selectedId) || null;
  }, [selectedId, allStaff]);

  // Auto-select first if none
  if (!selectedId && filteredStaff.length > 0) {
    setSelectedId(filteredStaff[0].id);
  }

  const { data: assignedServices } = useTherapistServices(selectedId);
  const { data: staffHours } = useTherapistHours(selectedId);
  
  const { data: timeOffs } = useTherapistTimeOffs(selectedId);

  const assignedServiceIds = useMemo(() => new Set((assignedServices || []).map((s: any) => s.service_id)), [assignedServices]);

  // ── Mutations ──

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["staff_therapists_all"] });
    qc.invalidateQueries({ queryKey: ["therapists"] });
    qc.invalidateQueries({ queryKey: ["therapist_services"] });
    qc.invalidateQueries({ queryKey: ["therapist_hours"] });
    qc.invalidateQueries({ queryKey: ["therapist_time_offs"] });
    qc.invalidateQueries({ queryKey: ["therapist_time_offs"] });
  };

  const handleCreateStaff = async () => {
    if (!newName.trim()) return;
    const { data, error } = await supabase.from("therapists").insert({
      name: newName,
      display_name: newDisplayName || newName,
      role_title: newRole || "Therapist",
      phone: newPhone,
      email: newEmail,
      bio: newBio,
      location_id: newLocationId || null,
      specialties: [],
    } as any).select().single();
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Staff created" });
      setNewStaffOpen(false);
      setNewName(""); setNewDisplayName(""); setNewRole("Therapist"); setNewPhone(""); setNewEmail(""); setNewBio(""); setNewLocationId("");
      invalidateAll();
      if (data) setSelectedId(data.id);
    }
  };

  const handleUpdateStaff = async () => {
    if (!selected) return;
    const { error } = await supabase.from("therapists").update({
      name: newName,
      display_name: newDisplayName || newName,
      role_title: newRole,
      phone: newPhone,
      email: newEmail,
      bio: newBio,
      location_id: newLocationId || null,
    } as any).eq("id", selected.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Staff updated" });
      setEditStaffOpen(false);
      invalidateAll();
    }
  };

  const handleArchiveToggle = async (id: string, archived: boolean) => {
    await supabase.from("therapists").update({ is_archived: !archived } as any).eq("id", id);
    toast({ title: archived ? "Unarchived" : "Archived" });
    invalidateAll();
  };

  const handleDeleteStaff = async (id: string) => {
    if (!confirm("Permanently delete this staff member?")) return;
    await supabase.from("therapists").delete().eq("id", id);
    if (selectedId === id) setSelectedId(null);
    toast({ title: "Staff deleted" });
    invalidateAll();
  };

  const toggleServiceAssignment = async (serviceId: string) => {
    if (!selectedId) return;
    if (assignedServiceIds.has(serviceId)) {
      await supabase.from("therapist_services" as any).delete().eq("therapist_id", selectedId).eq("service_id", serviceId);
    } else {
      await supabase.from("therapist_services" as any).insert({ therapist_id: selectedId, service_id: serviceId } as any);
    }
    qc.invalidateQueries({ queryKey: ["therapist_services", selectedId] });
  };

  const openEditStaff = () => {
    if (!selected) return;
    setNewName(selected.name);
    setNewDisplayName((selected as any).display_name || selected.name);
    setNewRole((selected as any).role_title || "Therapist");
    setNewPhone((selected as any).phone || "");
    setNewEmail((selected as any).email || "");
    setNewBio(selected.bio || "");
    setNewLocationId(selected.location_id || "");
    setEditStaffOpen(true);
  };

  // ── Hours management ──
  const saveHours = async (day: string, data: { is_working: boolean; start_time: string; end_time: string; break_start?: string; break_end?: string }) => {
    if (!selectedId) return;
    const existing = staffHours?.find((h: any) => h.day_of_week === day);
    if (existing) {
      await supabase.from("therapist_hours" as any).update(data as any).eq("id", existing.id);
    } else {
      await supabase.from("therapist_hours" as any).insert({ therapist_id: selectedId, day_of_week: day, ...data } as any);
    }
    qc.invalidateQueries({ queryKey: ["therapist_hours", selectedId] });
  };


  // ── Time off management ──
  const addTimeOff = async (startDate: string, endDate: string, reason: string) => {
    if (!selectedId) return;
    await supabase.from("therapist_time_offs" as any).insert({ therapist_id: selectedId, start_date: startDate, end_date: endDate, reason } as any);
    qc.invalidateQueries({ queryKey: ["therapist_time_offs", selectedId] });
    toast({ title: "Time off added" });
  };

  const deleteTimeOff = async (id: string) => {
    await supabase.from("therapist_time_offs" as any).delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["therapist_time_offs", selectedId] });
  };

  // ── Commission management ──
  const updateCommission = async (serviceId: string, type: string, value: number) => {
    if (!selectedId) return;
    const existing = assignedServices?.find((s: any) => s.service_id === serviceId);
    if (existing) {
      await supabase.from("therapist_services" as any).update({ commission_type: type, commission_value: value } as any).eq("id", existing.id);
      qc.invalidateQueries({ queryKey: ["therapist_services", selectedId] });
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading staff...</div>;
  }

  const status = selected ? getStaffStatus(selected) : "idle";
  const badge = statusBadge[status];

  return (
    <div className="flex h-[calc(100vh-8rem)] border rounded-lg bg-background overflow-hidden">
      {/* ── LEFT PANEL ── */}
      <div className="w-72 border-r flex flex-col shrink-0">
        <div className="p-3 border-b space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Staff</h2>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSortAsc(!sortAsc)}>
                <ArrowUpDown className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setNewStaffOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search by name" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="h-8 pl-8 text-xs" />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={showArchived} onCheckedChange={setShowArchived} className="scale-75" />
            <span className="text-[11px] text-muted-foreground">Show Archived</span>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {filteredStaff.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-8">No staff found</p>
          )}
          {filteredStaff.map((t: any) => {
            const s = getStaffStatus(t);
            const b = statusBadge[s];
            return (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 text-left border-b border-border/50 transition-colors hover:bg-muted/50",
                  selectedId === t.id && "bg-primary/5 border-l-2 border-l-primary"
                )}
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                  {getInitials(t.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{(t as any).role_title || "Therapist"}</p>
                </div>
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full border shrink-0", b.className)}>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            Select a staff member from the list
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-4 border-b flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-lg font-semibold text-primary">
                {getInitials(selected.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold truncate">{selected.name}</h3>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={openEditStaff}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{(selected as any).role_title || "Therapist"}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Created {format(new Date(selected.created_at), "MMM d, yyyy")}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={cn("text-xs px-2 py-1 rounded-full border", badge.className)}>{badge.label}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleArchiveToggle(selected.id, (selected as any).is_archived)}>
                  <Archive className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteStaff(selected.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="services" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="mx-4 mt-3 w-fit">
                <TabsTrigger value="services" className="text-xs">Services</TabsTrigger>
                <TabsTrigger value="commissions" className="text-xs">Commissions</TabsTrigger>
                <TabsTrigger value="hours" className="text-xs">Hours</TabsTrigger>
                <TabsTrigger value="timeoff" className="text-xs">Time Offs</TabsTrigger>
                <TabsTrigger value="timeoff" className="text-xs">Time Offs</TabsTrigger>
              </TabsList>

              <div className="flex-1 overflow-auto p-4">
                <ServicesTab
                  allServices={allServices || []}
                  assignedServiceIds={assignedServiceIds}
                  onToggle={toggleServiceAssignment}
                />
                <CommissionsTab
                  assignedServices={assignedServices || []}
                  allServices={allServices || []}
                  onUpdate={updateCommission}
                />
                <HoursTab
                  hours={staffHours || []}
                  onSave={saveHours}
                />
                <TimeOffsTab
                  timeOffs={timeOffs || []}
                  onAdd={addTimeOff}
                  onDelete={deleteTimeOff}
                />
              </div>
            </Tabs>
          </>
        )}
      </div>

      {/* ── New Staff Dialog ── */}
      <StaffFormDialog
        open={newStaffOpen}
        onOpenChange={setNewStaffOpen}
        title="Add New Staff"
        allLocations={allLocations}
        name={newName} setName={setNewName}
        displayName={newDisplayName} setDisplayName={setNewDisplayName}
        role={newRole} setRole={setNewRole}
        phone={newPhone} setPhone={setNewPhone}
        email={newEmail} setEmail={setNewEmail}
        bio={newBio} setBio={setNewBio}
        locationId={newLocationId} setLocationId={setNewLocationId}
        onSubmit={handleCreateStaff}
        submitLabel="Create Staff"
      />

      {/* ── Edit Staff Dialog ── */}
      <StaffFormDialog
        open={editStaffOpen}
        onOpenChange={setEditStaffOpen}
        title="Edit Staff"
        allLocations={allLocations}
        name={newName} setName={setNewName}
        displayName={newDisplayName} setDisplayName={setNewDisplayName}
        role={newRole} setRole={setNewRole}
        phone={newPhone} setPhone={setNewPhone}
        email={newEmail} setEmail={setNewEmail}
        bio={newBio} setBio={setNewBio}
        locationId={newLocationId} setLocationId={setNewLocationId}
        onSubmit={handleUpdateStaff}
        submitLabel="Save Changes"
      />
    </div>
  );
};

// ═════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═════════════════════════════════════════════════════════

function StaffFormDialog({
  open, onOpenChange, title, allLocations,
  name, setName, displayName, setDisplayName,
  role, setRole, phone, setPhone, email, setEmail,
  bio, setBio, locationId, setLocationId,
  onSubmit, submitLabel,
}: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Full Name *</Label><Input value={name} onChange={e => setName(e.target.value)} className="h-9 text-sm" /></div>
            <div><Label className="text-xs">Display Name</Label><Input value={displayName} onChange={e => setDisplayName(e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Role / Title</Label><Input value={role} onChange={e => setRole(e.target.value)} className="h-9 text-sm" placeholder="Therapist" /></div>
            <div>
              <Label className="text-xs">Location</Label>
              <Select value={locationId} onValueChange={setLocationId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select..." /></SelectTrigger>
                <SelectContent>
                  {allLocations.map((l: any) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} className="h-9 text-sm" /></div>
            <div><Label className="text-xs">Email</Label><Input value={email} onChange={e => setEmail(e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div><Label className="text-xs">Notes / Bio</Label><Textarea value={bio} onChange={e => setBio(e.target.value)} className="resize-none text-sm h-20" /></div>
          <Button className="w-full" onClick={onSubmit} disabled={!name.trim()}>{submitLabel}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Services Tab ──────────────────────────────────────────

function ServicesTab({ allServices, assignedServiceIds, onToggle }: any) {
  const [search, setSearch] = useState("");
  const filtered = allServices.filter((s: any) => !search || s.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <TabsContent value="services" className="mt-0">
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder="Search services..." value={search} onChange={e => setSearch(e.target.value)} className="h-8 pl-8 text-xs" />
        </div>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-8 text-xs">Assigned</TableHead>
                <TableHead className="h-8 text-xs">Service</TableHead>
                <TableHead className="h-8 text-xs">Duration</TableHead>
                <TableHead className="h-8 text-xs">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s: any) => (
                <TableRow key={s.id} className="cursor-pointer hover:bg-muted/30" onClick={() => onToggle(s.id)}>
                  <TableCell className="py-2">
                    <div className={cn(
                      "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                      assignedServiceIds.has(s.id) ? "bg-primary border-primary" : "border-border"
                    )}>
                      {assignedServiceIds.has(s.id) && <Check className="h-3 w-3 text-primary-foreground" />}
                    </div>
                  </TableCell>
                  <TableCell className="py-2 text-sm font-medium">{s.name}</TableCell>
                  <TableCell className="py-2 text-sm text-muted-foreground">{s.duration_minutes} min</TableCell>
                  <TableCell className="py-2 text-sm">{formatPrice(s.price_cents)}</TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">No services found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-[11px] text-muted-foreground">{assignedServiceIds.size} service{assignedServiceIds.size !== 1 ? "s" : ""} assigned</p>
      </div>
    </TabsContent>
  );
}

// ── Commissions Tab ───────────────────────────────────────

function CommissionsTab({ assignedServices, allServices, onUpdate }: any) {
  const serviceLookup = useMemo(() => {
    const m: Record<string, any> = {};
    allServices.forEach((s: any) => m[s.id] = s);
    return m;
  }, [allServices]);

  return (
    <TabsContent value="commissions" className="mt-0">
      {assignedServices.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Assign services first to set commissions.</p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-8 text-xs">Service</TableHead>
                <TableHead className="h-8 text-xs">Type</TableHead>
                <TableHead className="h-8 text-xs">Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignedServices.map((as_: any) => {
                const svc = serviceLookup[as_.service_id];
                return (
                  <TableRow key={as_.id}>
                    <TableCell className="py-2 text-sm font-medium">{svc?.name || "Unknown"}</TableCell>
                    <TableCell className="py-2">
                      <Select value={as_.commission_type || "percentage"} onValueChange={(v) => onUpdate(as_.service_id, v, as_.commission_value)}>
                        <SelectTrigger className="h-7 text-xs w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="fixed">Fixed</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="py-2">
                      <Input
                        type="number"
                        className="h-7 w-20 text-xs"
                        defaultValue={as_.commission_value || 0}
                        onBlur={(e) => onUpdate(as_.service_id, as_.commission_type, parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </TabsContent>
  );
}

// ── Hours Tab ─────────────────────────────────────────────

function HoursTab({ hours, onSave }: any) {
  const hoursMap = useMemo(() => {
    const m: Record<string, any> = {};
    hours.forEach((h: any) => m[h.day_of_week] = h);
    return m;
  }, [hours]);

  return (
    <TabsContent value="hours" className="mt-0">
      <div className="space-y-2">
        {DAYS.map(day => {
          const h = hoursMap[day];
          const isWorking = h?.is_working ?? true;
          const start = h?.start_time?.substring(0, 5) || "10:00";
          const end = h?.end_time?.substring(0, 5) || "22:00";

          return (
            <div key={day} className="flex items-center gap-3 p-2 border rounded-lg">
              <div className="w-10 text-xs font-medium text-muted-foreground">{DAY_LABELS[day]}</div>
              <Switch
                checked={isWorking}
                onCheckedChange={(v) => onSave(day, { is_working: v, start_time: start, end_time: end })}
                className="scale-75"
              />
              {isWorking ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    className="h-7 w-28 text-xs"
                    defaultValue={start}
                    onBlur={(e) => onSave(day, { is_working: true, start_time: e.target.value, end_time: end })}
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    className="h-7 w-28 text-xs"
                    defaultValue={end}
                    onBlur={(e) => onSave(day, { is_working: true, start_time: start, end_time: e.target.value })}
                  />
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Day off</span>
              )}
            </div>
          );
        })}
      </div>
    </TabsContent>
  );
}


// ── Time Offs Tab ─────────────────────────────────────────

function TimeOffsTab({ timeOffs, onAdd, onDelete }: any) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const handleAdd = () => {
    if (!startDate || !endDate) return;
    onAdd(startDate, endDate, reason);
    setStartDate(""); setEndDate(""); setReason("");
  };

  return (
    <TabsContent value="timeoff" className="mt-0">
      <div className="space-y-4">
        <div className="border rounded-lg p-3 space-y-3">
          <p className="text-xs font-medium">Add Time Off</p>
          <div className="grid grid-cols-3 gap-2">
            <Input type="date" className="h-8 text-xs" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="Start" />
            <Input type="date" className="h-8 text-xs" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="End" />
            <Input className="h-8 text-xs" placeholder="Reason" value={reason} onChange={e => setReason(e.target.value)} />
          </div>
          <Button size="sm" className="h-7 text-xs" onClick={handleAdd} disabled={!startDate || !endDate}><Plus className="h-3 w-3 mr-1" /> Add</Button>
        </div>

        {timeOffs.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No time offs scheduled</p>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs">Start</TableHead>
                  <TableHead className="h-8 text-xs">End</TableHead>
                  <TableHead className="h-8 text-xs">Reason</TableHead>
                  <TableHead className="h-8 text-xs">Status</TableHead>
                  <TableHead className="h-8 text-xs w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {timeOffs.map((to: any) => (
                  <TableRow key={to.id}>
                    <TableCell className="py-1.5 text-xs">{to.start_date}</TableCell>
                    <TableCell className="py-1.5 text-xs">{to.end_date}</TableCell>
                    <TableCell className="py-1.5 text-xs text-muted-foreground">{to.reason || "—"}</TableCell>
                    <TableCell className="py-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">{to.status}</span>
                    </TableCell>
                    <TableCell className="py-1.5">
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onDelete(to.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </TabsContent>
  );
}

export default StaffManagement;
