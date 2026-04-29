import { useState, useMemo } from "react";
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
import { Search, User, ChevronRight, ArrowLeft, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Appointment, formatPrice, formatTime } from "@/hooks/useBookingData";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface CustomersTabProps {
  appointments: Appointment[];
  serviceLookup: Record<string, { name: string; price_cents: number }>;
  locationLookup: Record<string, string>;
  therapistLookup: Record<string, string>;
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
}

const MEMBERSHIP_PLANS = [
  { value: "", label: "None" },
  { value: "essential", label: "Essential ($99/mo)" },
  { value: "premium", label: "Premium ($199/mo)" },
  { value: "ultimate", label: "Ultimate ($349/mo)" },
];

const CustomersTab = ({
  appointments,
  serviceLookup,
  locationLookup,
  therapistLookup,
}: CustomersTabProps) => {
  const [search, setSearch] = useState("");
  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState<string | null>(null);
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

  const customerStats = useMemo(() => {
    const stats: Record<string, { visits: number; spending: number; lastVisit: string }> = {};
    appointments.forEach((a) => {
      if (!a.customer_email) return;
      if (!stats[a.customer_email]) {
        stats[a.customer_email] = { visits: 0, spending: 0, lastVisit: a.appointment_date };
      }
      if (a.status === "completed") {
        stats[a.customer_email].visits++;
        stats[a.customer_email].spending += serviceLookup[a.service_id]?.price_cents || 0;
      }
      if (a.appointment_date > stats[a.customer_email].lastVisit) {
        stats[a.customer_email].lastVisit = a.appointment_date;
      }
    });
    return stats;
  }, [appointments, serviceLookup]);

  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    return customers.filter((c) => {
      const q = search.toLowerCase();
      return !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    });
  }, [customers, search]);

  const selectedCustomerAppts = useMemo(() => {
    if (!selectedCustomerEmail) return [];
    return appointments
      .filter((a) => a.customer_email === selectedCustomerEmail)
      .sort((a, b) => b.appointment_date.localeCompare(a.appointment_date));
  }, [selectedCustomerEmail, appointments]);

  const updateMembership = async (customerId: string, is_member: boolean, membership_plan: string) => {
    const updateData: any = {
      is_member,
      membership_plan: is_member ? membership_plan : "",
      membership_start_date: is_member && !customers?.find(c => c.id === customerId)?.membership_start_date
        ? new Date().toISOString().split("T")[0]
        : is_member ? undefined : null,
    };
    // Remove undefined keys
    Object.keys(updateData).forEach(k => updateData[k] === undefined && delete updateData[k]);

    const { error } = await supabase.from("customers").update(updateData).eq("id", customerId);
    if (error) {
      toast({ title: "Error", description: "Failed to update membership", variant: "destructive" });
    } else {
      toast({ title: "Updated", description: is_member ? "Customer marked as member" : "Membership removed" });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    }
  };

  if (selectedCustomerEmail) {
    const customer = customers?.find((c) => c.email === selectedCustomerEmail);
    const stats = customerStats[selectedCustomerEmail];

    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setSelectedCustomerEmail(null)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Customers
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <User className="h-6 w-6 text-primary" />
              </div>
              <p className="font-medium">{customer?.name || "—"}</p>
              <p className="text-xs text-muted-foreground">{customer?.email}</p>
              <p className="text-xs text-muted-foreground">{customer?.phone}</p>
              {customer?.is_member && (
                <Badge variant="default" className="mt-2 gap-1 bg-amber-500 hover:bg-amber-600">
                  <Crown className="h-3 w-3" /> Member
                </Badge>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold">{stats?.visits || 0}</p>
              <p className="text-xs text-muted-foreground">Total Visits</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold text-primary">{formatPrice(stats?.spending || 0)}</p>
              <p className="text-xs text-muted-foreground">Total Spending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold">{stats?.lastVisit || "—"}</p>
              <p className="text-xs text-muted-foreground">Last Visit</p>
            </CardContent>
          </Card>
        </div>

        {/* Membership Management */}
        {customer && (
          <Card>
            <CardContent className="p-5">
              <h4 className="text-sm font-medium mb-4 text-muted-foreground">Membership</h4>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Switch
                    checked={customer.is_member}
                    onCheckedChange={(checked) => updateMembership(customer.id, checked, customer.membership_plan || "essential")}
                  />
                  <Label className="text-sm">{customer.is_member ? "Active Member" : "Not a Member"}</Label>
                </div>
                {customer.is_member && (
                  <Select
                    value={customer.membership_plan || "essential"}
                    onValueChange={(val) => updateMembership(customer.id, true, val)}
                  >
                    <SelectTrigger className="w-[200px] h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEMBERSHIP_PLANS.filter(p => p.value).map(p => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {customer.is_member && customer.membership_start_date && (
                  <span className="text-xs text-muted-foreground">Since {customer.membership_start_date}</span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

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
                {selectedCustomerAppts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No bookings found</TableCell>
                  </TableRow>
                ) : (
                  selectedCustomerAppts.map((a) => (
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>
          Customers ({filteredCustomers.length})
        </h2>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Visits</TableHead>
                <TableHead>Spending</TableHead>
                <TableHead>Last Visit</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    {customers === undefined ? "Loading..." : "No customers found"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((c) => {
                  const stats = customerStats[c.email];
                  return (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedCustomerEmail(c.email)}
                    >
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.email}</TableCell>
                      <TableCell className="text-sm">{c.phone}</TableCell>
                      <TableCell>
                        {c.is_member ? (
                          <Badge variant="default" className="gap-1 bg-amber-500 hover:bg-amber-600 text-[10px]">
                            <Crown className="h-3 w-3" /> {c.membership_plan ? c.membership_plan.charAt(0).toUpperCase() + c.membership_plan.slice(1) : "Member"}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">{stats?.visits || 0}</TableCell>
                      <TableCell className="text-sm font-medium">{formatPrice(stats?.spending || 0)}</TableCell>
                      <TableCell className="text-sm">{stats?.lastVisit || "—"}</TableCell>
                      <TableCell>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default CustomersTab;
