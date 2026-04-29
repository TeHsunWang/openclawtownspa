import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip,
} from "recharts";
import {
  DollarSign, CalendarDays, TrendingUp, UserCheck, UserX, XCircle,
  ChevronRight, CheckCircle, Clock, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, eachDayOfInterval } from "date-fns";
import { formatTime, formatPrice, type Appointment } from "@/hooks/useBookingData";
import { ReportType } from "./ReportDrillDown";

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

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--destructive))",
  "hsl(220, 8%, 46%)",
  "hsl(210, 60%, 50%)",
  "hsl(30, 60%, 50%)",
];

interface AdminDashboardProps {
  appointments: Appointment[];
  services: any[];
  therapists: any[];
  allLocations: any[];
  serviceLookup: Record<string, { name: string; price_cents: number }>;
  therapistLookup: Record<string, string>;
  locationLookup: Record<string, string>;
  onOpenReport: (type: ReportType, filterValue?: string) => void;
  onUpdateStatus: (id: string, status: string) => void;
}

const AdminDashboard = ({
  appointments,
  services,
  therapists,
  allLocations,
  serviceLookup,
  therapistLookup,
  locationLookup,
  onOpenReport,
  onUpdateStatus,
}: AdminDashboardProps) => {
  const todayStr = format(new Date(), "yyyy-MM-dd");

  // Revenue stats
  const revenueStats = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    let today = 0, week = 0, month = 0;
    const byService: Record<string, number> = {};
    const byLocation: Record<string, number> = {};

    appointments.filter(a => a.status === "completed").forEach(a => {
      const price = serviceLookup[a.service_id]?.price_cents || 0;
      const date = parseISO(a.appointment_date);
      if (a.appointment_date === todayStr) today += price;
      if (isWithinInterval(date, { start: weekStart, end: weekEnd })) week += price;
      if (isWithinInterval(date, { start: monthStart, end: monthEnd })) month += price;
      const sName = serviceLookup[a.service_id]?.name || "Other";
      byService[sName] = (byService[sName] || 0) + price;
      const lName = a.location_id ? (allLocations?.find(l => l.id === a.location_id)?.name || "Unknown") : "Unassigned";
      byLocation[lName] = (byLocation[lName] || 0) + price;
    });
    return { today, week, month, byService, byLocation };
  }, [appointments, serviceLookup, todayStr, allLocations]);

  // Booking stats
  const bookingStats = useMemo(() => {
    const today = appointments.filter(a => a.appointment_date === todayStr);
    const upcoming = appointments.filter(a => a.appointment_date >= todayStr && (a.status === "confirmed" || a.status === "checked_in"));
    const completed = appointments.filter(a => a.status === "completed");
    const cancelled = appointments.filter(a => a.status === "cancelled");
    const noShow = appointments.filter(a => a.status === "no_show");
    const checkedIn = appointments.filter(a => a.appointment_date === todayStr && a.status === "checked_in");
    return { today: today.length, upcoming: upcoming.length, completed: completed.length, cancelled: cancelled.length, noShow: noShow.length, checkedIn: checkedIn.length, total: appointments.length };
  }, [appointments, todayStr]);

  // Revenue trend (last 14 days)
  const revenueTrend = useMemo(() => {
    const now = new Date();
    const days = eachDayOfInterval({ start: subDays(now, 13), end: now });
    return days.map(day => {
      const dateStr = format(day, "yyyy-MM-dd");
      const rev = appointments
        .filter(a => a.status === "completed" && a.appointment_date === dateStr)
        .reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);
      const count = appointments.filter(a => a.appointment_date === dateStr && a.status !== "cancelled").length;
      return { date: format(day, "MMM d"), revenue: rev / 100, bookings: count };
    });
  }, [appointments, serviceLookup]);

  // Top services
  const topServices = useMemo(() => {
    const map: Record<string, { count: number; revenue: number }> = {};
    appointments.filter(a => a.status === "completed").forEach(a => {
      const name = serviceLookup[a.service_id]?.name || "Unknown";
      if (!map[name]) map[name] = { count: 0, revenue: 0 };
      map[name].count++;
      map[name].revenue += serviceLookup[a.service_id]?.price_cents || 0;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [appointments, serviceLookup]);

  // Staff performance
  const staffPerformance = useMemo(() => {
    return therapists.map(t => {
      const tAppts = appointments.filter(a => a.therapist_id === t.id);
      const completedAppts = tAppts.filter(a => a.status === "completed");
      const revenue = completedAppts.reduce((sum, a) => sum + (serviceLookup[a.service_id]?.price_cents || 0), 0);
      return { id: t.id, name: t.name, bookings: tAppts.length, completed: completedAppts.length, revenue };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [therapists, appointments, serviceLookup]);

  // Status distribution for pie
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = { confirmed: 0, checked_in: 0, completed: 0, cancelled: 0, no_show: 0 };
    appointments.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([status, value]) => ({
      name: STATUS_LABELS[status] || status,
      value,
      status,
    }));
  }, [appointments]);

  // Today's appointments
  const todayAppointments = useMemo(() => {
    return appointments
      .filter(a => a.appointment_date === todayStr && a.status !== "cancelled")
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [appointments, todayStr]);

  const chartConfig = {
    revenue: { label: "Revenue", color: "hsl(var(--primary))" },
    bookings: { label: "Bookings", color: "hsl(var(--primary))" },
  };

  return (
    <div className="space-y-4">
      {/* Row 1: KPI Cards - compact */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: "Today Rev.", value: formatPrice(revenueStats.today), icon: DollarSign, report: "today_revenue" as ReportType, accent: true },
          { label: "Week Rev.", value: formatPrice(revenueStats.week), icon: TrendingUp, report: "week_revenue" as ReportType, accent: true },
          { label: "Month Rev.", value: formatPrice(revenueStats.month), icon: DollarSign, report: "month_revenue" as ReportType, accent: true },
          { label: "Today", value: bookingStats.today, icon: CalendarDays, report: "today_bookings" as ReportType },
          { label: "Upcoming", value: bookingStats.upcoming, icon: Clock, report: "upcoming" as ReportType },
          { label: "Completed", value: bookingStats.completed, icon: CheckCircle, report: "completed" as ReportType },
          { label: "Cancelled", value: bookingStats.cancelled, icon: XCircle, report: "cancelled" as ReportType },
        ].map(({ label, value, icon: Icon, report, accent }) => (
          <Card
            key={label}
            className="cursor-pointer hover:shadow-md transition-all group border-border/60"
            onClick={() => onOpenReport(report)}
          >
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={cn("h-3.5 w-3.5", accent ? "text-primary" : "text-muted-foreground")} />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
              </div>
              <p className={cn("text-lg font-semibold leading-tight", accent && "text-primary")}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Row 2: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Revenue Trend */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue Trend (14 days)</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <ChartContainer config={chartConfig} className="h-[180px] w-full">
              <BarChart data={revenueTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" tickFormatter={(v) => `$${v}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Bookings Trend */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Bookings Trend (14 days)</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <ChartContainer config={chartConfig} className="h-[180px] w-full">
              <LineChart data={revenueTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="bookings" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Top Services + Staff Leaderboard + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Top Services */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Top Services</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Service</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider text-right px-4">Count</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider text-right px-4">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topServices.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-4">No data</TableCell></TableRow>
                ) : topServices.map(s => (
                  <TableRow key={s.name} className="text-xs">
                    <TableCell className="py-2 px-4 font-medium">{s.name}</TableCell>
                    <TableCell className="py-2 px-4 text-right text-muted-foreground">{s.count}</TableCell>
                    <TableCell className="py-2 px-4 text-right font-medium text-primary">{formatPrice(s.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Staff Leaderboard */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Staff Performance</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Name</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider text-right px-4">Booked</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider text-right px-4">Done</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider text-right px-4">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffPerformance.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-4">No staff</TableCell></TableRow>
                ) : staffPerformance.map(s => (
                  <TableRow key={s.id} className="text-xs">
                    <TableCell className="py-2 px-4 font-medium">{s.name}</TableCell>
                    <TableCell className="py-2 px-4 text-right text-muted-foreground">{s.bookings}</TableCell>
                    <TableCell className="py-2 px-4 text-right text-muted-foreground">{s.completed}</TableCell>
                    <TableCell className="py-2 px-4 text-right font-medium text-primary">{formatPrice(s.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Booking Distribution</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 flex items-center justify-center">
            {statusDistribution.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8">No data</p>
            ) : (
              <div className="flex items-center gap-4 w-full">
                <div className="w-[120px] h-[120px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={30} strokeWidth={1}>
                        {statusDistribution.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => [v, ""]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1.5">
                  {statusDistribution.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-muted-foreground">{d.name}</span>
                      </div>
                      <span className="font-medium">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Today's Bookings Table */}
      <Card className="border-border/60">
        <CardHeader className="pb-2 pt-3 px-4 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Today's Bookings ({todayAppointments.length})
          </CardTitle>
          <Button variant="ghost" size="sm" className="text-xs h-7 gap-1" onClick={() => onOpenReport("today_bookings")}>
            View All <ChevronRight className="h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-2">
          <ScrollArea className="max-h-[320px]">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Time</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Customer</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Service</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Staff</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Location</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Status</TableHead>
                  <TableHead className="h-8 text-[10px] uppercase tracking-wider px-4">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todayAppointments.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-6">No bookings today</TableCell></TableRow>
                ) : todayAppointments.map(apt => (
                  <TableRow key={apt.id} className="text-xs">
                    <TableCell className="py-2 px-4 font-mono font-medium">{formatTime(apt.start_time.substring(0, 5))}</TableCell>
                    <TableCell className="py-2 px-4">
                      <p className="font-medium">{apt.customer_name}</p>
                      <p className="text-muted-foreground text-[10px]">{apt.customer_phone}</p>
                    </TableCell>
                    <TableCell className="py-2 px-4">{serviceLookup[apt.service_id]?.name || "—"}</TableCell>
                    <TableCell className="py-2 px-4">{apt.therapist_id ? therapistLookup[apt.therapist_id] : "Any"}</TableCell>
                    <TableCell className="py-2 px-4">{apt.location_id ? locationLookup[apt.location_id] : "—"}</TableCell>
                    <TableCell className="py-2 px-4">
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap", statusColors[apt.status])}>
                        {STATUS_LABELS[apt.status] || apt.status}
                      </span>
                    </TableCell>
                    <TableCell className="py-2 px-4">
                      <div className="flex items-center gap-1">
                        {apt.status === "confirmed" && (
                          <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 gap-1 border-blue-300 text-blue-700 hover:bg-blue-50" onClick={() => onUpdateStatus(apt.id, "checked_in")}>
                            <UserCheck className="h-3 w-3" /> Check In
                          </Button>
                        )}
                        {(apt.status === "confirmed" || apt.status === "checked_in") && (
                          <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 gap-1" onClick={() => onUpdateStatus(apt.id, "completed")}>
                            <CheckCircle className="h-3 w-3" /> Complete
                          </Button>
                        )}
                        <Select value={apt.status} onValueChange={(val) => onUpdateStatus(apt.id, val)}>
                          <SelectTrigger className="h-6 text-[10px] w-[90px]"><SelectValue /></SelectTrigger>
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
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Row 5: Revenue by Location + Revenue by Service */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card className="border-border/60 cursor-pointer hover:shadow-md transition-shadow" onClick={() => onOpenReport("revenue_by_location")}>
          <CardHeader className="pb-2 pt-3 px-4 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue by Location</CardTitle>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {Object.keys(revenueStats.byLocation).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No data</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(revenueStats.byLocation).sort((a, b) => b[1] - a[1]).map(([loc, amt]) => (
                  <div key={loc} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{loc}</span>
                    <span className="font-medium text-primary">{formatPrice(amt)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/60 cursor-pointer hover:shadow-md transition-shadow" onClick={() => onOpenReport("revenue_by_service")}>
          <CardHeader className="pb-2 pt-3 px-4 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue by Service</CardTitle>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {Object.keys(revenueStats.byService).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No data</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(revenueStats.byService).sort((a, b) => b[1] - a[1]).map(([svc, amt]) => (
                  <div key={svc} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{svc}</span>
                    <span className="font-medium text-primary">{formatPrice(amt)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
