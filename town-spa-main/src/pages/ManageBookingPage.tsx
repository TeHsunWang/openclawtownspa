import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CalendarDays, Clock, User, Sparkles, Search, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Appointment, Service, Therapist,
  useBusinessHours, useBlockedTimes, useAppointments, useTherapists, useServices,
  generateTimeSlots, findAvailableTherapist, formatTime, getDayOfWeek,
} from "@/hooks/useBookingData";

type ViewMode = "lookup" | "details" | "reschedule" | "cancelled";

const LEAD_TIME_MINUTES = 30;

const ManageBookingPage = () => {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [refNumber, setRefNumber] = useState(searchParams.get("ref") || "");
  const [contactInfo, setContactInfo] = useState("");
  const [booking, setBooking] = useState<Appointment | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [therapist, setTherapist] = useState<Therapist | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("lookup");
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [newDate, setNewDate] = useState<Date | undefined>();
  const [newTime, setNewTime] = useState<string | null>(null);
  const [newTherapistId, setNewTherapistId] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);

  const { data: allServices } = useServices();
  const { data: allTherapists } = useTherapists();
  const { data: businessHours } = useBusinessHours();

  const newDateStr = newDate ? format(newDate, "yyyy-MM-dd") : undefined;
  const { data: dateAppointments } = useAppointments(newDateStr);
  const { data: dateBlockedTimes } = useBlockedTimes(newDateStr);

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setRefNumber(ref);
      handleLookup(ref);
    }
  }, [handleLookup, searchParams]);

  useEffect(() => {
    if (booking && searchParams.get("action") === "cancel") {
      setShowCancelDialog(true);
    }
  }, [booking, searchParams]);

  const handleLookup = useCallback(async (ref?: string) => {
    const searchRef = ref || refNumber;
    if (!searchRef.trim()) {
      toast({ title: "Please enter a booking reference number", variant: "destructive" });
      return;
    }

    setIsSearching(true);
    const { data: results, error } = await supabase.rpc("lookup_booking", {
      p_confirmation: searchRef.trim(),
      p_contact: contactInfo.trim() || null,
    });
    const data = results && results.length > 0 ? results[0] : null;
    setIsSearching(false);

    if (error || !data) {
      toast({ title: "Booking not found", description: "Please check your reference number and try again.", variant: "destructive" });
      return;
    }

    setBooking(data as Appointment);
    setViewMode("details");

    if (allServices) setService(allServices.find((s) => s.id === data.service_id) || null);
    if (allTherapists && data.therapist_id) setTherapist(allTherapists.find((t) => t.id === data.therapist_id) || null);
  }, [allServices, allTherapists, contactInfo, refNumber, toast]);

  const handleCancel = async () => {
    if (!booking) return;
    setIsCancelling(true);
    const { error } = await supabase.from("appointments").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", booking.id);
    setIsCancelling(false);
    setShowCancelDialog(false);

    if (error) {
      toast({ title: "Failed to cancel", description: "Please try again.", variant: "destructive" });
      return;
    }

    setBooking({ ...booking, status: "cancelled" });
    setViewMode("cancelled");
    toast({ title: "Reservation Cancelled", description: "Your booking has been cancelled successfully." });

    // Send cancellation email
    try {
      await supabase.functions.invoke("send-booking-email", {
        body: {
          type: "cancellation",
          confirmationNumber: booking.confirmation_number,
          customerName: booking.customer_name,
          customerEmail: booking.customer_email,
          serviceName: service?.name || "Service",
          appointmentDate: booking.appointment_date,
          startTime: booking.start_time.substring(0, 5),
          therapistName: null,
          locationName: null,
          priceFormatted: service ? `$${(service.price_cents / 100).toFixed(0)}` : "",
        },
      });
    } catch (e) {
      console.error("Cancel email failed:", e);
    }
  };

  const isToday = useMemo(() => {
    if (!newDate) return false;
    const now = new Date();
    return newDate.getFullYear() === now.getFullYear() &&
      newDate.getMonth() === now.getMonth() &&
      newDate.getDate() === now.getDate();
  }, [newDate]);

  const todayHours = useMemo(() => {
    if (!newDate || !businessHours) return null;
    const dow = getDayOfWeek(newDate);
    return businessHours.find((bh) => bh.day_of_week === dow);
  }, [newDate, businessHours]);

  const timeSlots = useMemo(() => {
    if (!todayHours || !todayHours.is_open || !service) return [];
    const filteredAppointments = (dateAppointments || []).filter((a) => a.id !== booking?.id);
    let slots = generateTimeSlots(
      todayHours.open_time, todayHours.close_time, service.duration_minutes,
      filteredAppointments, dateBlockedTimes || [],
      newTherapistId || booking?.therapist_id || null,
      allTherapists || []
    );

    // Filter past slots for today
    if (isToday) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes() + LEAD_TIME_MINUTES;
      slots = slots.filter((slot) => {
        const [h, m] = slot.split(":").map(Number);
        return h * 60 + m >= currentMinutes;
      });
    }

    return slots;
  }, [todayHours, service, dateAppointments, dateBlockedTimes, newTherapistId, booking, allTherapists, isToday]);

  const originalTherapistAvailable = useMemo(() => {
    if (!newDate || !newTime || !booking?.therapist_id || !service || !todayHours) return false;
    const filteredAppointments = (dateAppointments || []).filter((a) => a.id !== booking.id);
    const slots = generateTimeSlots(
      todayHours.open_time, todayHours.close_time, service.duration_minutes,
      filteredAppointments, dateBlockedTimes || [], booking.therapist_id
    );
    return slots.includes(newTime);
  }, [newDate, newTime, booking, service, todayHours, dateAppointments, dateBlockedTimes]);

  const handleReschedule = async () => {
    if (!booking || !newDate || !newTime || !service) return;
    setIsRescheduling(true);

    const [h, m] = newTime.split(":").map(Number);
    const endM = h * 60 + m + service.duration_minutes;
    const endTime = `${String(Math.floor(endM / 60)).padStart(2, "0")}:${String(endM % 60).padStart(2, "0")}`;

    let therapistId = booking.therapist_id;
    if (booking.therapist_id && !originalTherapistAvailable) {
      therapistId = newTherapistId || booking.therapist_id;
    }

    const { error } = await supabase.from("appointments").update({
      appointment_date: format(newDate, "yyyy-MM-dd"),
      start_time: newTime,
      end_time: endTime,
      therapist_id: therapistId,
      status: "confirmed",
      updated_at: new Date().toISOString(),
    }).eq("id", booking.id);

    setIsRescheduling(false);

    if (error) {
      toast({ title: "Failed to reschedule", description: "Please try again.", variant: "destructive" });
      return;
    }

    setBooking({ ...booking, appointment_date: format(newDate, "yyyy-MM-dd"), start_time: newTime, end_time: endTime, therapist_id: therapistId, status: "confirmed" });
    if (therapistId && allTherapists) {
      setTherapist(allTherapists.find((t) => t.id === therapistId) || null);
    }
    setViewMode("details");
    setNewDate(undefined);
    setNewTime(null);
    toast({ title: "Reservation Rescheduled", description: "Your booking has been updated and confirmed." });
  };

  // Allow same-day: disable only dates before today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="pt-28 pb-20 spa-section">
        <div className="spa-container max-w-2xl mx-auto">
          {viewMode === "lookup" && (
            <div className="space-y-8">
              <div className="text-center">
                <h1 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
                  Manage Your Reservation
                </h1>
                <p className="text-muted-foreground">Enter your booking reference to view or modify your appointment.</p>
              </div>
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Booking Reference *</label>
                    <Input placeholder="e.g. TS-ABC123" value={refNumber} onChange={(e) => setRefNumber(e.target.value.toUpperCase())} />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Email or Phone (optional)</label>
                    <Input placeholder="For additional verification" value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} />
                  </div>
                  <Button className="w-full" onClick={() => handleLookup()} disabled={isSearching}>
                    <Search className="h-4 w-4 mr-2" />
                    {isSearching ? "Searching..." : "Find Reservation"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {viewMode === "details" && booking && (
            <div className="space-y-6">
              <Button variant="ghost" size="sm" onClick={() => { setViewMode("lookup"); setBooking(null); }}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <div className="text-center">
                <h1 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
                  Your Reservation
                </h1>
              </div>
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="bg-muted rounded-lg p-4 text-center">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Confirmation Number</p>
                    <p className="text-2xl font-semibold tracking-wider">{booking.confirmation_number}</p>
                    <span className={cn(
                      "inline-block mt-2 text-xs px-3 py-1 rounded-full font-medium uppercase tracking-wider",
                      booking.status === "cancelled" ? "bg-destructive/10 text-destructive" :
                      booking.status === "confirmed" ? "bg-primary/10 text-primary" :
                      booking.status === "completed" ? "bg-blue-100 text-blue-800" :
                      booking.status === "no_show" ? "bg-orange-100 text-orange-800" :
                      "bg-accent text-accent-foreground"
                    )}>
                      {booking.status === "confirmed" ? "Reserved" : booking.status === "checked_in" ? "Checked In" : booking.status === "no_show" ? "No-show" : booking.status}
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3"><User className="h-4 w-4 text-primary" /><span>{booking.customer_name}</span></div>
                    <div className="flex items-center gap-3"><Sparkles className="h-4 w-4 text-primary" /><span>{service?.name || "Service"} — {service?.duration_minutes || "—"} min</span></div>
                    <div className="flex items-center gap-3"><CalendarDays className="h-4 w-4 text-primary" /><span>{format(new Date(booking.appointment_date + "T00:00:00"), "EEEE, MMMM d, yyyy")}</span></div>
                    <div className="flex items-center gap-3"><Clock className="h-4 w-4 text-primary" /><span>{formatTime(booking.start_time)}</span></div>
                    {therapist && <div className="flex items-center gap-3"><User className="h-4 w-4 text-primary" /><span>{therapist.name}</span></div>}
                  </div>

                  {booking.status !== "cancelled" && booking.status !== "completed" && (
                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                      <Button className="flex-1" variant="outline" onClick={() => { setViewMode("reschedule"); setNewDate(undefined); setNewTime(null); }}>Reschedule</Button>
                      <Button className="flex-1" variant="outline" onClick={() => setShowCancelDialog(true)}>Cancel Reservation</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {viewMode === "cancelled" && booking && (
            <div className="space-y-6 text-center">
              <h1 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
                Reservation Cancelled
              </h1>
              <p className="text-muted-foreground">
                Your reservation <span className="font-semibold">{booking.confirmation_number}</span> has been cancelled.
              </p>
              <div className="flex justify-center gap-4 pt-4">
                <Button variant="outline" asChild>
                  <a href="/">Back to Home</a>
                </Button>
                <Button asChild>
                  <a href="/booking">Book New Appointment</a>
                </Button>
              </div>
            </div>
          )}

          {viewMode === "reschedule" && booking && service && (
            <div className="space-y-6">
              <Button variant="ghost" size="sm" onClick={() => setViewMode("details")}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Details
              </Button>
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
                  Reschedule Reservation
                </h2>
                <p className="text-muted-foreground text-sm">
                  Current: {format(new Date(booking.appointment_date + "T00:00:00"), "MMM d, yyyy")} at {formatTime(booking.start_time)}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="flex justify-center">
                  <Calendar
                    mode="single" selected={newDate}
                    onSelect={(d) => { setNewDate(d); setNewTime(null); }}
                    disabled={(date) => {
                      if (date < today) return true;
                      if (!businessHours) return false;
                      const dow = getDayOfWeek(date);
                      const bh = businessHours.find((b) => b.day_of_week === dow);
                      return !bh?.is_open;
                    }}
                    className={cn("p-3 pointer-events-auto rounded-lg border")}
                  />
                </div>
                <div>
                  {newDate ? (
                    <>
                      <h3 className="text-lg font-medium mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
                        Available Times — {format(newDate, "EEEE, MMMM d")}
                      </h3>
                      {timeSlots.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No available time slots</p>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-1">
                          {timeSlots.map((slot) => (
                            <Button key={slot} variant={newTime === slot ? "default" : "outline"} size="sm" onClick={() => setNewTime(slot)} className="text-xs">
                              {formatTime(slot)}
                            </Button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground"><p>Select a new date</p></div>
                  )}
                </div>
              </div>

              {newDate && newTime && (
                <div className="text-center space-y-4">
                  {booking.therapist_id && !originalTherapistAvailable && (
                    <div className="bg-muted rounded-lg p-4 text-sm">
                      <p className="text-muted-foreground mb-3">Your original therapist is not available at this time. Please select another therapist.</p>
                      {allTherapists && (
                        <div className="flex flex-wrap justify-center gap-2">
                          {allTherapists.map((t) => (
                            <Button key={t.id} variant={newTherapistId === t.id ? "default" : "outline"} size="sm" onClick={() => setNewTherapistId(t.id)}>
                              {t.name}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <Button size="lg" onClick={handleReschedule}
                    disabled={isRescheduling || (booking.therapist_id !== null && !originalTherapistAvailable && !newTherapistId)}>
                    {isRescheduling ? "Rescheduling..." : "Confirm New Time"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <Footer />

      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Reservation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel your reservation ({booking?.confirmation_number})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>Keep Reservation</AlertDialogCancel>
            <Button onClick={handleCancel} disabled={isCancelling} variant="destructive">
              {isCancelling ? "Cancelling..." : "Yes, Cancel"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ManageBookingPage;
