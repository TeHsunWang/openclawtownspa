import { useState, useMemo } from "react";
import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { CalendarDays, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { formatPrice } from "@/hooks/useBookingData";

interface DailyReportProps {
  selectedLocationId: string;
  allLocations: { id: string; name: string }[];
}

interface TherapistService {
  therapist_id: string;
  service_id: string;
  commission_type: string;
  commission_value: number;
}

function useCompletedAppointments(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["daily_report_appointments", startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("status", "completed")
        .gte("appointment_date", startDate)
        .lte("appointment_date", endDate)
        .order("appointment_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

function useAllTherapists() {
  return useQuery({
    queryKey: ["daily_report_therapists"],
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
    queryKey: ["daily_report_services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*");
      if (error) throw error;
      return data;
    },
  });
}

function useTherapistServices() {
  return useQuery({
    queryKey: ["daily_report_therapist_services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("therapist_services").select("*");
      if (error) throw error;
      return data as TherapistService[];
    },
  });
}

const SOURCE_LABELS: Record<string, string> = {
  "walk-in": "Walk-in",
  "online": "Online",
  "phone": "Phone",
  "referral": "Referral",
};

const DailyReport = ({ selectedLocationId, allLocations }: DailyReportProps) => {
  const now = new Date();
  const [startDate, setStartDate] = useState<Date>(startOfMonth(now));
  const [endDate, setEndDate] = useState<Date>(endOfMonth(now));
  const [staffFilter, setStaffFilter] = useState("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState("all");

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

  const therapistLookup = useMemo(() => {
    const map: Record<string, string> = {};
    therapists?.forEach(t => { map[t.id] = t.display_name || t.name; });
    return map;
  }, [therapists]);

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

  const reportData = useMemo(() => {
    if (!appointments) return [];

    return appointments
      .filter(a => {
        if (selectedLocationId !== "all" && a.location_id !== selectedLocationId) return false;
        if (staffFilter !== "all" && a.therapist_id !== staffFilter) return false;
        // Order type filter - currently all are "Service" since membership is not yet implemented
        if (orderTypeFilter !== "all" && orderTypeFilter !== "service") return false;
        // Ensure location exists
        if (!a.location_id) return false;
        return true;
      })
      .map(a => {
        const price = serviceLookup[a.service_id]?.price_cents || 0;
        const comm = a.therapist_id ? commissionLookup[`${a.therapist_id}_${a.service_id}`] : null;
        const commissionCents = comm
          ? comm.type === "percentage"
            ? Math.round(price * comm.value / 100)
            : Math.round(comm.value * 100)
          : 0;

        return {
          id: a.confirmation_number,
          appointmentId: a.id,
          date: a.appointment_date,
          time: a.start_time,
          orderType: "Service" as const,
          location: a.location_id ? (locationLookup[a.location_id] || "Unknown") : "—",
          staffName: a.therapist_id ? (therapistLookup[a.therapist_id] || "Unassigned") : "Unassigned",
          customerName: a.customer_name,
          customerPhone: a.customer_phone,
          serviceName: serviceLookup[a.service_id]?.name || "Unknown",
          isMember: (a as any).is_member ? "Yes" : "No",
          salesAmount: price,
          commission: commissionCents,
          tip: a.tips_cents || 0,
          source: SOURCE_LABELS[(a as any).source] || "Walk-in",
        };
      });
  }, [appointments, selectedLocationId, staffFilter, orderTypeFilter, serviceLookup, therapistLookup, locationLookup, commissionLookup]);

  const totals = useMemo(() => {
    return reportData.reduce(
      (acc, r) => ({
        sales: acc.sales + r.salesAmount,
        commission: acc.commission + r.commission,
        tips: acc.tips + r.tip,
      }),
      { sales: 0, commission: 0, tips: 0 }
    );
  }, [reportData]);

  const visibleTherapists = useMemo(() => {
    if (!therapists) return [];
    if (selectedLocationId === "all") return therapists;
    return therapists.filter(t => t.location_id === selectedLocationId);
  }, [therapists, selectedLocationId]);

  const exportCSV = () => {
    const headers = [
      "Order ID", "Date", "Time", "Order Type", "Location", "Staff Name",
      "Customer Name", "Customer Phone", "Service Name", "Is Member",
      "Sales Amount", "Commission", "Tip", "Source"
    ];
    const rows = reportData.map(r => [
      r.id,
      format(parseISO(r.date), "MMM d, yyyy"),
      r.time.substring(0, 5),
      r.orderType,
      r.location,
      r.staffName,
      r.customerName,
      r.customerPhone,
      r.serviceName,
      r.isMember,
      (r.salesAmount / 100).toFixed(2),
      (r.commission / 100).toFixed(2),
      (r.tip / 100).toFixed(2),
      r.source,
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily-report-${startStr}-to-${endStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-lg font-medium">Daily Report</h3>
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
          <label className="text-xs text-muted-foreground block mb-1">Staff</label>
          <Select value={staffFilter} onValueChange={setStaffFilter}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder="All Staff" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              {visibleTherapists.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.display_name || t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Order Type</label>
          <Select value={orderTypeFilter} onValueChange={setOrderTypeFilter}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="service">Service</SelectItem>
              <SelectItem value="membership">Membership</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Records", value: String(reportData.length) },
          { label: "Total Sales", value: formatPrice(totals.sales) },
          { label: "Total Commission", value: formatPrice(totals.commission) },
          { label: "Total Tips", value: formatPrice(totals.tips) },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
              <p className="text-lg font-semibold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Report Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Order ID</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Member</TableHead>
                <TableHead className="text-right">Sales</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">Tip</TableHead>
                <TableHead>Source</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                    No completed transactions for the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {reportData.map(r => (
                    <TableRow key={r.appointmentId}>
                      <TableCell className="font-mono text-xs">{r.id}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(parseISO(r.date), "MMM d, yyyy")} {r.time.substring(0, 5)}
                      </TableCell>
                      <TableCell>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {r.orderType}
                        </span>
                      </TableCell>
                      <TableCell>{r.location}</TableCell>
                      <TableCell>{r.staffName}</TableCell>
                      <TableCell>{r.customerName}</TableCell>
                      <TableCell className="text-muted-foreground">{r.customerPhone}</TableCell>
                      <TableCell>{r.serviceName}</TableCell>
                      <TableCell>
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full border",
                          r.isMember === "Yes"
                            ? "bg-primary/10 text-primary border-primary/20"
                            : "bg-muted text-muted-foreground border-border"
                        )}>
                          {r.isMember}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{formatPrice(r.salesAmount)}</TableCell>
                      <TableCell className="text-right">{formatPrice(r.commission)}</TableCell>
                      <TableCell className="text-right">{formatPrice(r.tip)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.source}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/20 font-semibold border-t-2">
                    <TableCell colSpan={9}>Totals</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.sales)}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.commission)}</TableCell>
                    <TableCell className="text-right">{formatPrice(totals.tips)}</TableCell>
                    <TableCell />
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default DailyReport;
