import { useState, useMemo, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Search, User, ChevronRight, ArrowLeft, Crown, Download, Users,
  UserCheck, UserPlus, DollarSign, TrendingUp, Calendar, Filter, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Appointment, formatPrice, formatTime } from "@/hooks/useBookingData";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { format, subDays, subMonths, parseISO, isWithinInterval, startOfMonth, endOfMonth } from "date-fns";

interface CustomerAnalysisProps {
  appointments: Appointment[];
  serviceLookup: Record<string, { name: string; price_cents: number }>;
  locationLookup: Record<string, string>;
  therapistLookup: Record<string, string>;
  locations: { id: string; name: string }[];
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  total_visits: number;
  total_spending_cents: number;
  created_at: string;
  is_member: boolean;
  membership_plan: string;
  membership_start_date: string | null;
  notes: string;
  preferred_service_id: string | null;
}

interface CustomerEnriched extends Customer {
  completedBookings: number;
  cancelledBookings: number;
  noShows: number;
  totalVisitsCalc: number;
  totalSpendingCalc: number;
  lastVisit: string | null;
  firstVisit: string | null;
  preferredServiceName: string | null;
  preferredTherapistName: string | null;
  preferredLocationName: string | null;
  locationIds: Set<string>;
}

type Segment =
  | "all" | "members" | "non_members"
  | "new" | "returning" | "high_spending" | "inactive" | "frequent" | "no_recent";

const SEGMENTS: { value: Segment; label: string; icon: any }[] = [
  { value: "all", label: "All Customers", icon: Users },
  { value: "members", label: "Members Only", icon: Crown },
  { value: "non_members", label: "Non-members", icon: User },
  { value: "new", label: "New (30 days)", icon: UserPlus },
  { value: "returning", label: "Returning", icon: UserCheck },
  { value: "high_spending", label: "High Spending", icon: DollarSign },
  { value: "frequent", label: "Frequent Visitors", icon: TrendingUp },
  { value: "inactive", label: "Inactive (60+ days)", icon: Calendar },
  { value: "no_recent", label: "No Recent Visits", icon: X },
];

const MEMBERSHIP_PLANS = [
  { value: "", label: "None" },
  { value: "essential", label: "Essential ($99/mo)" },
  { value: "premium", label: "Premium ($199/mo)" },
  { value: "ultimate", label: "Ultimate ($349/mo)" },
];

const CustomerAnalysis = ({
  appointments,
  serviceLookup,
  locationLookup,
  therapistLookup,
  locations,
}: CustomerAnalysisProps) => {
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState<string | null>(null);
  const [membershipEditOpen, setMembershipEditOpen] = useState(false);
  const [editMemberStatus, setEditMemberStatus] = useState(false);
  const [editMemberPlan, setEditMemberPlan] = useState("essential");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as Customer[];
    },
  });

  // Enrich customers with appointment stats
  const enrichedCustomers = useMemo<CustomerEnriched[]>(() => {
    if (!customers) return [];
    const now = new Date();

    return customers.map((c) => {
      const custAppts = appointments.filter((a) => a.customer_email === c.email);
      const completed = custAppts.filter((a) => a.status === "completed");
      const cancelled = custAppts.filter((a) => a.status === "cancelled");
      const noShows = custAppts.filter((a) => a.status === "no_show");
      const spending = completed.reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);

      const dates = custAppts.map((a) => a.appointment_date).sort();
      const firstVisit = dates[0] || null;
      const lastVisit = dates[dates.length - 1] || null;

      // Preferred therapist (most frequent)
      const therapistCounts: Record<string, number> = {};
      completed.forEach((a) => {
        if (a.therapist_id) therapistCounts[a.therapist_id] = (therapistCounts[a.therapist_id] || 0) + 1;
      });
      const topTherapistId = Object.entries(therapistCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

      // Preferred service (most frequent)
      const serviceCounts: Record<string, number> = {};
      completed.forEach((a) => {
        serviceCounts[a.service_id] = (serviceCounts[a.service_id] || 0) + 1;
      });
      const topServiceId = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

      // Locations visited
      const locationIds = new Set<string>();
      custAppts.forEach((a) => { if (a.location_id) locationIds.add(a.location_id); });
      const topLocationId = [...locationIds][0] || null;

      return {
        ...c,
        completedBookings: completed.length,
        cancelledBookings: cancelled.length,
        noShows: noShows.length,
        totalVisitsCalc: completed.length,
        totalSpendingCalc: spending,
        lastVisit,
        firstVisit,
        preferredServiceName: topServiceId ? (serviceLookup[topServiceId]?.name || null) : (c.preferred_service_id ? (serviceLookup[c.preferred_service_id]?.name || null) : null),
        preferredTherapistName: topTherapistId ? (therapistLookup[topTherapistId] || null) : null,
        preferredLocationName: topLocationId ? (locationLookup[topLocationId] || null) : null,
        locationIds,
      };
    });
  }, [customers, appointments, serviceLookup, therapistLookup, locationLookup]);

  // Apply segment filter
  const segmentFiltered = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = subDays(now, 30);
    const sixtyDaysAgo = subDays(now, 60);
    const todayStr = format(now, "yyyy-MM-dd");

    return enrichedCustomers.filter((c) => {
      switch (segment) {
        case "members": return c.is_member;
        case "non_members": return !c.is_member;
        case "new": return c.created_at && parseISO(c.created_at) >= thirtyDaysAgo;
        case "returning": return c.totalVisitsCalc > 1;
        case "high_spending": return c.totalSpendingCalc >= 50000; // $500+
        case "frequent": return c.totalVisitsCalc >= 5;
        case "inactive": return !c.lastVisit || c.lastVisit < format(sixtyDaysAgo, "yyyy-MM-dd");
        case "no_recent": return !c.lastVisit || c.lastVisit < format(thirtyDaysAgo, "yyyy-MM-dd");
        default: return true;
      }
    });
  }, [enrichedCustomers, segment]);

  // Apply search + location filter
  const filtered = useMemo(() => {
    return segmentFiltered.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
      const matchLocation = locationFilter === "all" || c.locationIds.has(locationFilter);
      return matchSearch && matchLocation;
    });
  }, [segmentFiltered, search, locationFilter]);

  // Summary metrics
  const metrics = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const totalCustomers = enrichedCustomers.length;
    const totalMembers = enrichedCustomers.filter((c) => c.is_member).length;
    const totalNonMembers = totalCustomers - totalMembers;
    const newThisMonth = enrichedCustomers.filter((c) => c.created_at && isWithinInterval(parseISO(c.created_at), { start: monthStart, end: monthEnd })).length;
    const returningThisMonth = enrichedCustomers.filter((c) => c.totalVisitsCalc > 1 && c.lastVisit && c.lastVisit >= format(monthStart, "yyyy-MM-dd")).length;
    const totalRevenue = enrichedCustomers.reduce((sum, c) => sum + c.totalSpendingCalc, 0);
    const avgSpend = totalCustomers > 0 ? Math.round(totalRevenue / totalCustomers) : 0;
    const avgVisits = totalCustomers > 0 ? (enrichedCustomers.reduce((sum, c) => sum + c.totalVisitsCalc, 0) / totalCustomers).toFixed(1) : "0";
    return { totalCustomers, totalMembers, totalNonMembers, newThisMonth, returningThisMonth, totalRevenue, avgSpend, avgVisits };
  }, [enrichedCustomers]);

  const exportCSV = useCallback(() => {
    const headers = ["Name", "Email", "Phone", "Member", "Plan", "Member Since", "Completed", "Cancelled", "No-shows", "Spending", "Last Visit", "First Visit", "Preferred Service", "Preferred Therapist", "Location"];
    const rows = filtered.map((c) => [
      c.name, c.email, c.phone, c.is_member ? "Yes" : "No", c.membership_plan || "", c.membership_start_date || "",
      c.completedBookings, c.cancelledBookings, c.noShows, (c.totalSpendingCalc / 100).toFixed(2),
      c.lastVisit || "", c.firstVisit || "", c.preferredServiceName || "", c.preferredTherapistName || "", c.preferredLocationName || "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `customer-analysis-${format(new Date(), "yyyy-MM-dd")}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: `${filtered.length} customers exported to CSV` });
  }, [filtered, toast]);

  const updateMembership = async (customerId: string, is_member: boolean, membership_plan: string) => {
    const updateData: any = {
      is_member,
      membership_plan: is_member ? membership_plan : "",
      membership_start_date: is_member && !customers?.find((c) => c.id === customerId)?.membership_start_date
        ? new Date().toISOString().split("T")[0]
        : is_member ? undefined : null,
    };
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);
    const { error } = await supabase.from("customers").update(updateData).eq("id", customerId);
    if (error) {
      toast({ title: "Error", description: "Failed to update membership", variant: "destructive" });
    } else {
      toast({ title: "Updated", description: is_member ? "Customer marked as member" : "Membership removed" });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    }
  };

  // ==================== DETAIL VIEW ====================
  if (selectedCustomerEmail) {
    const customer = enrichedCustomers.find((c) => c.email === selectedCustomerEmail);
    if (!customer) return null;

    const custAppts = appointments
      .filter((a) => a.customer_email === selectedCustomerEmail)
      .sort((a, b) => b.appointment_date.localeCompare(a.appointment_date));

    // Services used
    const servicesUsed: Record<string, number> = {};
    custAppts.filter((a) => a.status === "completed").forEach((a) => {
      const name = serviceLookup[a.service_id]?.name || "Unknown";
      servicesUsed[name] = (servicesUsed[name] || 0) + 1;
    });

    // Therapists booked
    const therapistsBooked: Record<string, number> = {};
    custAppts.filter((a) => a.therapist_id).forEach((a) => {
      const name = therapistLookup[a.therapist_id!] || "Unknown";
      therapistsBooked[name] = (therapistsBooked[name] || 0) + 1;
    });

    // Locations visited
    const locationsVisited: Record<string, number> = {};
    custAppts.filter((a) => a.location_id).forEach((a) => {
      const name = locationLookup[a.location_id!] || "Unknown";
      locationsVisited[name] = (locationsVisited[name] || 0) + 1;
    });

    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setSelectedCustomerEmail(null)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Customer Analysis
        </Button>

        {/* Contact + Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <User className="h-6 w-6 text-primary" />
              </div>
              <p className="font-medium text-sm">{customer.name}</p>
              <p className="text-[11px] text-muted-foreground">{customer.email}</p>
              <p className="text-[11px] text-muted-foreground">{customer.phone}</p>
              {customer.is_member && (
                <Badge variant="default" className="mt-2 gap-1 bg-amber-500 hover:bg-amber-600 text-[10px]">
                  <Crown className="h-3 w-3" /> {customer.membership_plan ? customer.membership_plan.charAt(0).toUpperCase() + customer.membership_plan.slice(1) : "Member"}
                </Badge>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold">{customer.completedBookings}</p>
              <p className="text-[11px] text-muted-foreground">Completed</p>
              <div className="flex justify-center gap-3 mt-1">
                <span className="text-[10px] text-muted-foreground">{customer.cancelledBookings} cancelled</span>
                <span className="text-[10px] text-muted-foreground">{customer.noShows} no-show</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold text-primary">{formatPrice(customer.totalSpendingCalc)}</p>
              <p className="text-[11px] text-muted-foreground">Total Spending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium">{customer.firstVisit || "—"}</p>
              <p className="text-[11px] text-muted-foreground">First Visit</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm font-medium">{customer.lastVisit || "—"}</p>
              <p className="text-[11px] text-muted-foreground">Last Visit</p>
            </CardContent>
          </Card>
        </div>

        {/* Membership Display */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h4 className="text-sm font-medium text-muted-foreground">Membership</h4>
                {customer.is_member ? (
                  <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-200 hover:bg-emerald-500/20">
                    <Crown className="h-3 w-3 mr-1" /> Member
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">Non-member</Badge>
                )}
              </div>
              <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => { setEditMemberStatus(customer.is_member); setEditMemberPlan(customer.membership_plan || "essential"); setMembershipEditOpen(true); }}>
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            </div>
            {customer.is_member && (
              <div className="flex gap-4 mt-3 text-sm">
                {customer.membership_plan && (
                  <span className="text-foreground font-medium">{customer.membership_plan.charAt(0).toUpperCase() + customer.membership_plan.slice(1)} Plan</span>
                )}
                {customer.membership_start_date && (
                  <span className="text-muted-foreground">Since {customer.membership_start_date}</span>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Membership Edit Modal */}
        <Dialog open={membershipEditOpen} onOpenChange={setMembershipEditOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Membership</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3">
                <Switch
                  id="membership-toggle"
                  checked={editMemberStatus}
                  onCheckedChange={setEditMemberStatus}
                />
                <Label htmlFor="membership-toggle">{editMemberStatus ? "Active Member" : "Not a Member"}</Label>
              </div>
              {editMemberStatus && (
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Plan</Label>
                  <Select value={editMemberPlan} onValueChange={setEditMemberPlan}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEMBERSHIP_PLANS.filter((p) => p.value).map((p) => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setMembershipEditOpen(false)}>Cancel</Button>
              <Button size="sm" onClick={async () => {
                await updateMembership(customer.id, editMemberStatus, editMemberPlan);
                setMembershipEditOpen(false);
              }}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Breakdown cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4">
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Services Used</h4>
              {Object.entries(servicesUsed).length === 0 ? (
                <p className="text-xs text-muted-foreground">None</p>
              ) : (
                Object.entries(servicesUsed).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
                  <div key={name} className="flex justify-between text-sm py-0.5">
                    <span>{name}</span>
                    <span className="text-muted-foreground">{count}x</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Therapists Booked</h4>
              {Object.entries(therapistsBooked).length === 0 ? (
                <p className="text-xs text-muted-foreground">None</p>
              ) : (
                Object.entries(therapistsBooked).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
                  <div key={name} className="flex justify-between text-sm py-0.5">
                    <span>{name}</span>
                    <span className="text-muted-foreground">{count}x</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Locations Visited</h4>
              {Object.entries(locationsVisited).length === 0 ? (
                <p className="text-xs text-muted-foreground">None</p>
              ) : (
                Object.entries(locationsVisited).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
                  <div key={name} className="flex justify-between text-sm py-0.5">
                    <span>{name}</span>
                    <span className="text-muted-foreground">{count}x</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Visit History Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Therapist</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {custAppts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No bookings found</TableCell>
                  </TableRow>
                ) : (
                  custAppts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-sm">{a.appointment_date}</TableCell>
                      <TableCell className="text-sm">{formatTime(a.start_time.substring(0, 5))}</TableCell>
                      <TableCell className="text-sm">{serviceLookup[a.service_id]?.name || "—"}</TableCell>
                      <TableCell className="text-sm">{a.location_id ? locationLookup[a.location_id] || "—" : "—"}</TableCell>
                      <TableCell className="text-sm">{a.therapist_id ? therapistLookup[a.therapist_id] || "—" : "—"}</TableCell>
                      <TableCell>
                        <span className="text-xs px-2 py-0.5 rounded-full border">
                          {a.status === "confirmed" ? "Reserved" : a.status === "checked_in" ? "Checked In" : a.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{formatPrice(serviceLookup[a.service_id]?.price_cents || 0)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ==================== LIST VIEW ====================
  return (
    <div className="space-y-4">
      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSegment("all")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-semibold">{metrics.totalCustomers}</p>
                <p className="text-[11px] text-muted-foreground">Total Customers</p>
              </div>
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSegment("members")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-semibold">{metrics.totalMembers}</p>
                <p className="text-[11px] text-muted-foreground">Active Members</p>
              </div>
              <Crown className="h-5 w-5 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSegment("new")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-semibold">{metrics.newThisMonth}</p>
                <p className="text-[11px] text-muted-foreground">New This Month</p>
              </div>
              <UserPlus className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSegment("returning")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-semibold">{metrics.returningThisMonth}</p>
                <p className="text-[11px] text-muted-foreground">Returning This Month</p>
              </div>
              <UserCheck className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-semibold text-primary">{formatPrice(metrics.totalRevenue)}</p>
            <p className="text-[11px] text-muted-foreground">Total Revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-semibold">{formatPrice(metrics.avgSpend)}</p>
            <p className="text-[11px] text-muted-foreground">Avg Spend / Customer</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-semibold">{metrics.avgVisits}</p>
            <p className="text-[11px] text-muted-foreground">Avg Visits / Customer</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-2xl font-semibold">{metrics.totalNonMembers}</p>
            <p className="text-[11px] text-muted-foreground">Non-members</p>
          </CardContent>
        </Card>
      </div>

      {/* Segment Quick Filters */}
      <div className="flex flex-wrap gap-2">
        {SEGMENTS.map((s) => (
          <Button
            key={s.value}
            variant={segment === s.value ? "default" : "outline"}
            size="sm"
            className="text-xs h-8 gap-1.5"
            onClick={() => setSegment(s.value)}
          >
            <s.icon className="h-3.5 w-3.5" />
            {s.label}
          </Button>
        ))}
      </div>

      {/* Search + Filters + Export */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {locations.length > 1 && (
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-[180px] h-9 text-sm">
              <SelectValue placeholder="Location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((l) => (
                <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCSV}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Results count */}
      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {enrichedCustomers.length} customers
        {segment !== "all" && ` · ${SEGMENTS.find((s) => s.value === segment)?.label}`}
      </p>

      {/* Customer Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead className="text-center">Completed</TableHead>
                  <TableHead className="text-center">Cancelled</TableHead>
                  <TableHead className="text-center">No-show</TableHead>
                  <TableHead>Spending</TableHead>
                  <TableHead>Last Visit</TableHead>
                  <TableHead>First Visit</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Therapist</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                      {customers === undefined ? "Loading..." : "No customers match filters"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((c) => (
                    <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedCustomerEmail(c.email)}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{c.name}</p>
                          <p className="text-[11px] text-muted-foreground">{c.email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{c.phone || "—"}</TableCell>
                      <TableCell>
                        {c.is_member ? (
                          <Badge variant="default" className="gap-1 bg-amber-500 hover:bg-amber-600 text-[10px]">
                            <Crown className="h-3 w-3" />
                            {c.membership_plan ? c.membership_plan.charAt(0).toUpperCase() + c.membership_plan.slice(1) : "Yes"}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center text-sm">{c.completedBookings}</TableCell>
                      <TableCell className="text-center text-sm">{c.cancelledBookings}</TableCell>
                      <TableCell className="text-center text-sm">{c.noShows}</TableCell>
                      <TableCell className="text-sm font-medium">{formatPrice(c.totalSpendingCalc)}</TableCell>
                      <TableCell className="text-sm">{c.lastVisit || "—"}</TableCell>
                      <TableCell className="text-sm">{c.firstVisit || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.preferredServiceName || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.preferredTherapistName || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.preferredLocationName || "—"}</TableCell>
                      <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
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
};

export default CustomerAnalysis;
