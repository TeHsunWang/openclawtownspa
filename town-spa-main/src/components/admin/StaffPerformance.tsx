import { useState, useMemo } from "react";
import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { CalendarDays, Download, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { formatPrice } from "@/hooks/useBookingData";

interface StaffPerformanceProps {
  selectedLocationId: string;
  allLocations: { id: string; name: string }[];
}

interface TherapistService {
  therapist_id: string;
  service_id: string;
  commission_type: string;
  commission_value: number;
}

function useTherapistServices() {
  return useQuery({
    queryKey: ["therapist_services_all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("therapist_services").select("*");
      if (error) throw error;
      return data as TherapistService[];
    },
  });
}

function useCompletedAppointments(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["completed_appointments", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("status", "completed")
        .gte("appointment_date", startDate)
        .lte("appointment_date", endDate);
      if (error) throw error;
      return data;
    },
  });
}

function useAllTherapists() {
  return useQuery({
    queryKey: ["all_therapists_perf"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("therapists")
        .select("*")
        .eq("is_archived", false)
        .order("name");
      if (error) throw error;
      return data;
    },
  });
}

function useAllServices() {
  return useQuery({
    queryKey: ["all_services_perf"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*");
      if (error) throw error;
      return data;
    },
  });
}

const StaffPerformance = ({ selectedLocationId, allLocations }: StaffPerformanceProps) => {
  const now = new Date();
  const [startDate, setStartDate] = useState<Date>(startOfMonth(now));
  const [endDate, setEndDate] = useState<Date>(endOfMonth(now));
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [detailTherapistId, setDetailTherapistId] = useState<string | null>(null);

  const startStr = format(startDate, "yyyy-MM-dd");
  const endStr = format(endDate, "yyyy-MM-dd");

  const { data: appointments } = useCompletedAppointments(startStr, endStr);
  const { data: therapists } = useAllTherapists();
  const { data: services } = useAllServices();
  const { data: therapistServices } = useTherapistServices();

  const serviceLookup = useMemo(() => {
    const map: Record<string, { name: string; price_cents: number }> = {};
    services?.forEach(s => { map[s.id] = { name: s.name, price_cents: s.price_cents }; });
    return map;
  }, [services]);

  const locationLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allLocations.forEach(l => { map[l.id] = l.name; });
    return map;
  }, [allLocations]);

  const commissionLookup = useMemo(() => {
    const map: Record<string, { type: string; value: number }> = {};
    therapistServices?.forEach(ts => {
      map[`${ts.therapist_id}_${ts.service_id}`] = { type: ts.commission_type, value: ts.commission_value };
    });
    return map;
  }, [therapistServices]);

  const performanceData = useMemo(() => {
    if (!therapists || !appointments) return [];

    const filteredTherapists = therapists.filter(t => {
      if (selectedLocationId !== "all" && t.location_id !== selectedLocationId) return false;
      if (employeeFilter !== "all" && t.id !== employeeFilter) return false;
      return true;
    });

    return filteredTherapists.map(t => {
      const tAppts = appointments.filter(a => {
        if (a.therapist_id !== t.id) return false;
        if (selectedLocationId !== "all" && a.location_id !== selectedLocationId) return false;
        return true;
      });

      const totalCompleted = tAppts.length;
      const serviceRevenue = tAppts.reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);
      const serviceCommission = tAppts.reduce((sum, a) => {
        const comm = commissionLookup[`${t.id}_${a.service_id}`];
        const price = serviceLookup[a.service_id]?.price_cents || 0;
        if (!comm) return sum;
        if (comm.type === "percentage") return sum + Math.round(price * comm.value / 100);
        return sum + Math.round(comm.value * 100); // flat in dollars
      }, 0);
      const tips = tAppts.reduce((sum, a) => sum + ((a as any).tips_cents || 0), 0);
      const totalIncome = serviceCommission + tips;

      return {
        id: t.id,
        name: t.name,
        displayName: t.display_name || t.name,
        location: t.location_id ? (locationLookup[t.location_id] || "Unknown") : "Unassigned",
        totalCompleted,
        serviceRevenue,
        serviceCommission,
        tips,
        membershipRevenue: 0,
        membershipCommission: 0,
        totalIncome,
        appointments: tAppts,
      };
    }).sort((a, b) => b.totalIncome - a.totalIncome);
  }, [therapists, appointments, selectedLocationId, employeeFilter, serviceLookup, commissionLookup, locationLookup]);

  const detailData = useMemo(() => {
    if (!detailTherapistId) return null;
    return performanceData.find(p => p.id === detailTherapistId) || null;
  }, [detailTherapistId, performanceData]);

  const exportCSV = () => {
    const headers = ["Employee", "Location", "Completed Services", "Service Revenue", "Service Commission", "Tips", "Total Income"];
    const rows = performanceData.map(p => [
      p.displayName,
      p.location,
      p.totalCompleted,
      (p.serviceRevenue / 100).toFixed(2),
      (p.serviceCommission / 100).toFixed(2),
      (p.tips / 100).toFixed(2),
      (p.totalIncome / 100).toFixed(2),
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-performance-${startStr}-to-${endStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totals = useMemo(() => {
    return performanceData.reduce(
      (acc, p) => ({
        completed: acc.completed + p.totalCompleted,
        revenue: acc.revenue + p.serviceRevenue,
        commission: acc.commission + p.serviceCommission,
        tips: acc.tips + p.tips,
        income: acc.income + p.totalIncome,
      }),
      { completed: 0, revenue: 0, commission: 0, tips: 0, income: 0 }
    );
  }, [performanceData]);

  const visibleTherapists = useMemo(() => {
    if (!therapists) return [];
    if (selectedLocationId === "all") return therapists;
    return therapists.filter(t => t.location_id === selectedLocationId);
  }, [therapists, selectedLocationId]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>
          Staff Performance
        </h2>
        <Button size="sm" variant="outline" onClick={exportCSV}>
          <Download className="h-4 w-4 mr-1" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Start Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[140px] justify-start text-left font-normal">
                <CalendarDays className="h-3.5 w-3.5 mr-1.5" />
                {format(startDate, "MMM d, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={startDate} onSelect={(d) => d && setStartDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">End Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[140px] justify-start text-left font-normal">
                <CalendarDays className="h-3.5 w-3.5 mr-1.5" />
                {format(endDate, "MMM d, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={endDate} onSelect={(d) => d && setEndDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Employee</label>
          <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder="All Employees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Employees</SelectItem>
              {visibleTherapists.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.display_name || t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Completed", value: String(totals.completed) },
          { label: "Service Revenue", value: formatPrice(totals.revenue) },
          { label: "Commission", value: formatPrice(totals.commission) },
          { label: "Tips", value: formatPrice(totals.tips) },
          { label: "Total Income", value: formatPrice(totals.income) },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
              <p className="text-lg font-semibold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Employee</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Completed</TableHead>
                <TableHead className="text-right">Service Revenue</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">Tips</TableHead>
                <TableHead className="text-right">Total Income</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No data for the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {performanceData.map(p => (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setDetailTherapistId(p.id)}
                    >
                      <TableCell className="font-medium">{p.displayName}</TableCell>
                      <TableCell className="text-muted-foreground">{p.location}</TableCell>
                      <TableCell className="text-right">{p.totalCompleted}</TableCell>
                      <TableCell className="text-right">{formatPrice(p.serviceRevenue)}</TableCell>
                      <TableCell className="text-right">{formatPrice(p.serviceCommission)}</TableCell>
                      <TableCell className="text-right">{formatPrice(p.tips)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatPrice(p.totalIncome)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/20 font-semibold border-t-2">
                    <TableCell>Totals</TableCell>
                    <TableCell />
                    <TableCell className="text-right">{totals.completed}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.revenue)}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.commission)}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.tips)}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.income)}</TableCell>
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!detailTherapistId} onOpenChange={(open) => { if (!open) setDetailTherapistId(null); }}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-light" style={{ fontFamily: "'Cormorant', serif" }}>
              {detailData?.displayName} — Completed Services
            </DialogTitle>
          </DialogHeader>
          {detailData && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="text-lg font-semibold">{detailData.totalCompleted}</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Revenue</p>
                  <p className="text-lg font-semibold">{formatPrice(detailData.serviceRevenue)}</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Commission</p>
                  <p className="text-lg font-semibold">{formatPrice(detailData.serviceCommission)}</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Tips</p>
                  <p className="text-lg font-semibold">{formatPrice(detailData.tips)}</p>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Tips</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailData.appointments
                    .sort((a, b) => b.appointment_date.localeCompare(a.appointment_date))
                    .map(a => {
                      const price = serviceLookup[a.service_id]?.price_cents || 0;
                      const comm = commissionLookup[`${detailData.id}_${a.service_id}`];
                      const commAmt = comm
                        ? comm.type === "percentage"
                          ? Math.round(price * comm.value / 100)
                          : Math.round(comm.value * 100)
                        : 0;
                      return (
                        <TableRow key={a.id}>
                          <TableCell>{format(parseISO(a.appointment_date), "MMM d, yyyy")}</TableCell>
                          <TableCell>{serviceLookup[a.service_id]?.name || "Unknown"}</TableCell>
                          <TableCell>{a.customer_name}</TableCell>
                          <TableCell className="text-right">{formatPrice(price)}</TableCell>
                          <TableCell className="text-right">{formatPrice(commAmt)}</TableCell>
                          <TableCell className="text-right">{formatPrice((a as any).tips_cents || 0)}</TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffPerformance;
