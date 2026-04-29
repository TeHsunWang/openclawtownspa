import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft, CalendarDays, Search, Filter, Download } from "lucide-react";
import { format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";
import { Appointment, formatTime, formatPrice } from "@/hooks/useBookingData";
import { supabase } from "@/integrations/supabase/client";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Reserved",
  checked_in: "Checked In",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-primary/10 text-primary border-primary/20",
  checked_in: "bg-blue-100 text-blue-800 border-blue-200",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  completed: "bg-blue-100 text-blue-800 border-blue-200",
  no_show: "bg-orange-100 text-orange-800 border-orange-200",
};

const SOURCE_LABELS: Record<string, string> = {
  "walk-in": "Walk-in",
  "online": "Online",
  "phone": "Phone",
  "referral": "Referral",
};

export type ReportType =
  | "today_revenue" | "week_revenue" | "month_revenue"
  | "revenue_by_location" | "revenue_by_service"
  | "today_bookings" | "upcoming" | "completed" | "cancelled" | "no_show";

interface ReportDrillDownProps {
  type: ReportType;
  filterValue?: string;
  appointments: Appointment[];
  serviceLookup: Record<string, { name: string; price_cents: number }>;
  therapistLookup: Record<string, string>;
  locationLookup: Record<string, string>;
  allServices: { id: string; name: string }[];
  allTherapists: { id: string; name: string }[];
  allLocations: { id: string; name: string }[];
  onBack: () => void;
}

const REPORT_TITLES: Record<ReportType, string> = {
  today_revenue: "Today's Revenue",
  week_revenue: "This Week's Revenue",
  month_revenue: "This Month's Revenue",
  revenue_by_location: "Revenue by Location",
  revenue_by_service: "Revenue by Service",
  today_bookings: "Today's Bookings",
  upcoming: "Upcoming Reservations",
  completed: "Completed Bookings",
  cancelled: "Cancelled Bookings",
  no_show: "No-show Bookings",
};

interface CommissionRate {
  therapist_id: string;
  service_id: string;
  commission_type: string;
  commission_value: number;
}

const ReportDrillDown = ({
  type, filterValue, appointments, serviceLookup, therapistLookup, locationLookup,
  allServices, allTherapists, allLocations, onBack,
}: ReportDrillDownProps) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [therapistFilter, setTherapistFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [commissionRates, setCommissionRates] = useState<CommissionRate[]>([]);

  useEffect(() => {
    supabase.from("therapist_services").select("therapist_id, service_id, commission_type, commission_value")
      .then(({ data }) => { if (data) setCommissionRates(data); });
  }, []);

  const isRevenueReport = type.includes("revenue");
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const now = new Date();

  const calcCommission = (a: Appointment): number => {
    if (!a.therapist_id) return 0;
    const rate = commissionRates.find(r => r.therapist_id === a.therapist_id && r.service_id === a.service_id);
    if (!rate) return 0;
    const price = serviceLookup[a.service_id]?.price_cents || 0;
    return rate.commission_type === "percentage"
      ? Math.round(price * rate.commission_value / 100)
      : rate.commission_value;
  };

  const baseFiltered = useMemo(() => {
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    return appointments.filter(a => {
      const date = parseISO(a.appointment_date);
      switch (type) {
        case "today_revenue":
          return a.appointment_date === todayStr && a.status === "completed";
        case "week_revenue":
          return a.status === "completed" && isWithinInterval(date, { start: weekStart, end: weekEnd });
        case "month_revenue":
          return a.status === "completed" && isWithinInterval(date, { start: monthStart, end: monthEnd });
        case "revenue_by_location":
          if (filterValue) {
            const locName = locationLookup[a.location_id || ""] || "Unassigned";
            return a.status === "completed" && locName === filterValue;
          }
          return a.status === "completed";
        case "revenue_by_service":
          if (filterValue) {
            const svcName = serviceLookup[a.service_id]?.name || "Unknown";
            return a.status === "completed" && svcName === filterValue;
          }
          return a.status === "completed";
        case "today_bookings":
          return a.appointment_date === todayStr;
        case "upcoming":
          return a.appointment_date >= todayStr && a.status === "confirmed";
        case "completed":
          return a.status === "completed";
        case "cancelled":
          return a.status === "cancelled";
        case "no_show":
          return a.status === "no_show";
        default:
          return true;
      }
    });
  }, [appointments, type, filterValue, todayStr, serviceLookup, locationLookup]);

  const filtered = useMemo(() => {
    return baseFiltered.filter(a => {
      const matchSearch = !search ||
        a.customer_name.toLowerCase().includes(search.toLowerCase()) ||
        a.confirmation_number.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || a.status === statusFilter;
      const matchService = serviceFilter === "all" || a.service_id === serviceFilter;
      const matchTherapist = therapistFilter === "all" || a.therapist_id === therapistFilter;
      const matchLocation = locationFilter === "all" || a.location_id === locationFilter;
      const matchSource = sourceFilter === "all" || (a.source || "walk-in") === sourceFilter;
      const matchOrderType = orderTypeFilter === "all" || (orderTypeFilter === "service");
      const matchDateFrom = !dateFrom || a.appointment_date >= format(dateFrom, "yyyy-MM-dd");
      const matchDateTo = !dateTo || a.appointment_date <= format(dateTo, "yyyy-MM-dd");
      return matchSearch && matchStatus && matchService && matchTherapist && matchLocation && matchSource && matchOrderType && matchDateFrom && matchDateTo;
    }).sort((a, b) => {
      const cmp = b.appointment_date.localeCompare(a.appointment_date);
      return cmp !== 0 ? cmp : a.start_time.localeCompare(b.start_time);
    });
  }, [baseFiltered, search, statusFilter, serviceFilter, therapistFilter, locationFilter, sourceFilter, orderTypeFilter, dateFrom, dateTo]);

  const totalRevenue = filtered.reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);
  const totalCommission = filtered.reduce((sum, a) => sum + calcCommission(a), 0);
  const totalTips = filtered.reduce((sum, a) => sum + (a.tips_cents || 0), 0);
  const title = filterValue ? `${REPORT_TITLES[type]}: ${filterValue}` : REPORT_TITLES[type];

  const groupSummary = useMemo(() => {
    if (type !== "revenue_by_location" && type !== "revenue_by_service") return null;
    const groups: Record<string, { count: number; revenue: number }> = {};
    baseFiltered.forEach(a => {
      const key = type === "revenue_by_location"
        ? (locationLookup[a.location_id || ""] || "Unassigned")
        : (serviceLookup[a.service_id]?.name || "Unknown");
      if (!groups[key]) groups[key] = { count: 0, revenue: 0 };
      groups[key].count++;
      groups[key].revenue += serviceLookup[a.service_id]?.price_cents || 0;
    });
    return Object.entries(groups).sort((a, b) => b[1].revenue - a[1].revenue);
  }, [type, baseFiltered, serviceLookup, locationLookup]);

  const handleExportCSV = () => {
    const headers = isRevenueReport
      ? ["Order ID", "Date & Time", "Order Type", "Location", "Staff Name", "Customer Name", "Customer Phone", "Service Name", "Is Member", "Sales Amount", "Commission", "Tip", "Source", "Status"]
      : ["Date", "Time", "Location", "Customer", "Service", "Therapist", "Reference", "Status"];
    const rows = filtered.map(a => {
      if (isRevenueReport) {
        return [
          a.confirmation_number,
          `${a.appointment_date} ${formatTime(a.start_time.substring(0, 5))}`,
          "Service",
          locationLookup[a.location_id || ""] || "—",
          a.therapist_id ? therapistLookup[a.therapist_id] || "—" : "Any",
          a.customer_name,
          a.customer_phone,
          serviceLookup[a.service_id]?.name || "—",
          a.is_member ? "Yes" : "No",
          `$${((serviceLookup[a.service_id]?.price_cents || 0) / 100).toFixed(0)}`,
          `$${(calcCommission(a) / 100).toFixed(0)}`,
          `$${((a.tips_cents || 0) / 100).toFixed(0)}`,
          SOURCE_LABELS[a.source || "walk-in"] || a.source || "Walk-in",
          STATUS_LABELS[a.status] || a.status,
        ];
      }
      return [
        a.appointment_date,
        formatTime(a.start_time.substring(0, 5)),
        locationLookup[a.location_id || ""] || "—",
        a.customer_name,
        serviceLookup[a.service_id]?.name || "—",
        a.therapist_id ? therapistLookup[a.therapist_id] || "—" : "Any",
        a.confirmation_number,
        STATUS_LABELS[a.status] || a.status,
      ];
    });
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `report-${type}-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>{title}</h2>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCSV}>
          <Download className="h-4 w-4 mr-1" /> Export CSV
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-semibold">{filtered.length}</p>
            <p className="text-xs text-muted-foreground">Total Records</p>
          </CardContent>
        </Card>
        {isRevenueReport && (
          <>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-semibold">{formatPrice(totalRevenue)}</p>
                <p className="text-xs text-muted-foreground">Total Revenue</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-semibold">{formatPrice(totalCommission)}</p>
                <p className="text-xs text-muted-foreground">Total Commission</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-semibold">{formatPrice(totalTips)}</p>
                <p className="text-xs text-muted-foreground">Total Tips</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Group summary for breakdown reports */}
      {groupSummary && !filterValue && (
        <Card>
          <CardContent className="p-5">
            <h4 className="text-sm font-medium mb-3 text-muted-foreground">Summary</h4>
            <div className="space-y-2">
              {groupSummary.map(([name, { count, revenue }]) => (
                <div key={name} className="flex justify-between items-center text-sm">
                  <span>{name} ({count} bookings)</span>
                  <span className="font-medium">{formatPrice(revenue)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search name or reference..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><Filter className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="confirmed">Reserved</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="no_show">No-show</SelectItem>
          </SelectContent>
        </Select>
        {allLocations.length > 1 && (
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Location" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {allLocations.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={serviceFilter} onValueChange={setServiceFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Service" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Services</SelectItem>
            {allServices.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={therapistFilter} onValueChange={setTherapistFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Staff" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Staff</SelectItem>
            {allTherapists.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {isRevenueReport && (
          <>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="walk-in">Walk-in</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="phone">Phone</SelectItem>
                <SelectItem value="referral">Referral</SelectItem>
              </SelectContent>
            </Select>
            <Select value={orderTypeFilter} onValueChange={setOrderTypeFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Order Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="service">Service</SelectItem>
              </SelectContent>
            </Select>
          </>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[130px]">
              <CalendarDays className="h-4 w-4 mr-1" />
              {dateFrom ? format(dateFrom, "MMM d") : "From"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" />
            {dateFrom && <div className="p-2 border-t"><Button variant="ghost" size="sm" className="w-full" onClick={() => setDateFrom(undefined)}>Clear</Button></div>}
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[130px]">
              <CalendarDays className="h-4 w-4 mr-1" />
              {dateTo ? format(dateTo, "MMM d") : "To"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" />
            {dateTo && <div className="p-2 border-t"><Button variant="ghost" size="sm" className="w-full" onClick={() => setDateTo(undefined)}>Clear</Button></div>}
          </PopoverContent>
        </Popover>
      </div>

      {/* Data table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {isRevenueReport ? (
                    <>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Order Type</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Staff Name</TableHead>
                      <TableHead>Customer Name</TableHead>
                      <TableHead>Customer Phone</TableHead>
                      <TableHead>Service Name</TableHead>
                      <TableHead>Is Member</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Commission</TableHead>
                      <TableHead className="text-right">Tip</TableHead>
                      <TableHead>Source</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead>Therapist</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Status</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isRevenueReport ? 13 : 8} className="text-center py-8 text-muted-foreground">
                      No records found
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map(a => (
                    <TableRow key={a.id}>
                      {isRevenueReport ? (
                        <>
                          <TableCell className="font-mono text-xs">{a.confirmation_number}</TableCell>
                          <TableCell className="text-sm whitespace-nowrap">
                            {a.appointment_date} {formatTime(a.start_time.substring(0, 5))}
                          </TableCell>
                          <TableCell className="text-sm">Service</TableCell>
                          <TableCell className="text-sm">{locationLookup[a.location_id || ""] || "—"}</TableCell>
                          <TableCell className="text-sm">{a.therapist_id ? therapistLookup[a.therapist_id] || "—" : "Any"}</TableCell>
                          <TableCell className="text-sm font-medium">{a.customer_name}</TableCell>
                          <TableCell className="text-sm">{a.customer_phone}</TableCell>
                          <TableCell className="text-sm">{serviceLookup[a.service_id]?.name || "—"}</TableCell>
                          <TableCell>
                            <span className={cn("text-xs px-2 py-1 rounded-full border", a.is_member ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border")}>
                              {a.is_member ? "Yes" : "No"}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-medium text-sm">
                            {formatPrice(serviceLookup[a.service_id]?.price_cents || 0)}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {formatPrice(calcCommission(a))}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {formatPrice(a.tips_cents || 0)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {SOURCE_LABELS[a.source || "walk-in"] || a.source || "Walk-in"}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="text-sm">{a.appointment_date}</TableCell>
                          <TableCell className="text-sm">{formatTime(a.start_time.substring(0, 5))}</TableCell>
                          <TableCell className="text-sm">{locationLookup[a.location_id || ""] || "—"}</TableCell>
                          <TableCell>
                            <p className="font-medium text-sm">{a.customer_name}</p>
                            <p className="text-xs text-muted-foreground">{a.customer_phone}</p>
                          </TableCell>
                          <TableCell className="text-sm">{serviceLookup[a.service_id]?.name || "—"}</TableCell>
                          <TableCell className="text-sm">{a.therapist_id ? therapistLookup[a.therapist_id] || "—" : "Any"}</TableCell>
                          <TableCell className="font-mono text-xs">{a.confirmation_number}</TableCell>
                          <TableCell>
                            <span className={cn("text-xs px-2 py-1 rounded-full border", statusColors[a.status])}>
                              {STATUS_LABELS[a.status] || a.status}
                            </span>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Rates */}
      {(type === "cancelled" || type === "no_show") && (
        <Card>
          <CardContent className="p-5">
            <h4 className="text-sm font-medium mb-2 text-muted-foreground">
              {type === "cancelled" ? "Cancellation" : "No-show"} Rate
            </h4>
            <p className="text-2xl font-semibold">
              {appointments.length > 0
                ? `${((baseFiltered.length / appointments.length) * 100).toFixed(1)}%`
                : "0%"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {baseFiltered.length} of {appointments.length} total bookings
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ReportDrillDown;
