import { useState, useEffect, useRef, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import BookingProgress from "@/components/booking/BookingProgress";
import LocationSelection from "@/components/booking/LocationSelection";
import ServiceSelection from "@/components/booking/ServiceSelection";
import DateTimeSelection from "@/components/booking/DateTimeSelection";
import TherapistSelection from "@/components/booking/TherapistSelection";
import CustomerForm, { CustomerFormData } from "@/components/booking/CustomerForm";
import BookingSummary from "@/components/booking/BookingSummary";
import BookingConfirmation from "@/components/booking/BookingConfirmation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Service,
  Therapist,
  useServices,
  useTherapists,
  useAppointments,
  useBlockedTimes,
  useBusinessHours,
  generateConfirmationNumber,
  findAvailableTherapist,
} from "@/hooks/useBookingData";
import { useAllServiceLocations, useAllTherapistServices } from "@/hooks/useServiceLocations";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
}

function useLocations() {
  return useQuery({
    queryKey: ["locations_active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as Location[];
    },
  });
}

const SLUG_MAP: Record<string, string> = {
  "deep-tissue": "Deep Tissue Massage",
  "hot-stone": "Hot Stone Therapy",
  "relaxation": "Relaxation Massage",
  "neck-shoulder": "Neck & Shoulder Therapy",
  "full-body": "Full Body Spa Treatment",
};

// Helper: find a service by serviceId param (UUID) or legacy slug
function resolveServiceParam(
  param: string | null,
  allServices: Service[] | undefined
): Service | null {
  if (!param || !allServices) return null;
  // Try UUID match first
  const byId = allServices.find((s) => s.id === param);
  if (byId) return byId;
  // Legacy slug fallback
  const name = SLUG_MAP[param];
  if (name) {
    const byName = allServices.find((s) => s.name === name);
    if (byName) return byName;
  }
  return null;
}

const BookingPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: locations, isLoading: loadingLocations } = useLocations();
  const { data: allServices, isLoading: loadingServices } = useServices();
  const { data: allTherapists } = useTherapists();
  const { data: allServiceLocations } = useAllServiceLocations();
  const { data: allTherapistServices } = useAllTherapistServices();

  const [step, setStep] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null);
  const [noTherapistPreference, setNoTherapistPreference] = useState(false);
  const [customerData, setCustomerData] = useState<CustomerFormData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState("");
  const [bookingComplete, setBookingComplete] = useState(false);
  const [serviceFromParam, setServiceFromParam] = useState(false);
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const serviceParamHandled = useRef(false);

  const singleLocation = locations?.length === 1;

  // Detect preselected service from URL params (serviceId or legacy service slug)
  const preselectedService = useMemo(() => {
    const serviceIdParam = searchParams.get("serviceId");
    const serviceSlugParam = searchParams.get("service");
    return resolveServiceParam(serviceIdParam || serviceSlugParam, allServices);
  }, [searchParams, allServices]);

  // Show all locations, but track which ones don't offer the preselected service
  const availableLocations = useMemo(() => {
    return locations || [];
  }, [locations]);

  const unavailableLocationIds = useMemo(() => {
    if (!preselectedService || !allServiceLocations || !locations) return new Set<string>();
    const svcLocIds = allServiceLocations
      .filter((sl) => sl.service_id === preselectedService.id && sl.is_active)
      .map((sl) => sl.location_id);
    // If no service_locations rows, service is available everywhere (legacy)
    if (svcLocIds.length === 0) return new Set<string>();
    return new Set(locations.filter((l) => !svcLocIds.includes(l.id)).map((l) => l.id));
  }, [locations, preselectedService, allServiceLocations]);

  // ─── Filtering logic ───────────────────────────────────────
  // Services available at selected location: must be active, and either have
  // no service_locations rows (legacy = available everywhere) or have a row
  // for this location. Additionally, at least one active therapist at this
  // location must be assigned to perform the service.
  const services = useMemo(() => {
    if (!allServices || !selectedLocation) return [];
    const locationId = selectedLocation.id;

    return allServices.filter((s) => {
      // Check location assignment via service_locations table
      if (allServiceLocations && allServiceLocations.length > 0) {
        const svcLocIds = allServiceLocations
          .filter((sl) => sl.service_id === s.id && sl.is_active)
          .map((sl) => sl.location_id);
        // If service has location assignments, it must include this location
        if (svcLocIds.length > 0 && !svcLocIds.includes(locationId)) return false;
      }

      // Note: therapist qualification is checked at the Therapist step,
      // not here — so newly added services still appear in the service list
      // even before staff are assigned.
      return true;
    });
  }, [allServices, selectedLocation, allServiceLocations]);

  // Therapists available for the selected service at the selected location
  const therapists = useMemo(() => {
    if (!allTherapists || !selectedLocation) return [];
    const locationId = selectedLocation.id;

    // Filter by location
    let filtered = allTherapists.filter((t) => t.location_id === locationId);

    // If a service is selected, only show therapists assigned to that service
    if (selectedService && allTherapistServices && allTherapistServices.length > 0) {
      const anyAssignmentsExist = allTherapistServices.some((ts) =>
        filtered.some((t) => t.id === ts.therapist_id)
      );
      if (anyAssignmentsExist) {
        filtered = filtered.filter((t) =>
          allTherapistServices.some(
            (ts) => ts.therapist_id === t.id && ts.service_id === selectedService.id
          )
        );
      }
    }

    return filtered;
  }, [allTherapists, selectedLocation, selectedService, allTherapistServices]);

  const dateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined;
  const { data: dateAppointments } = useAppointments(dateStr, selectedLocation?.id);
  const { data: dateBlockedTimes } = useBlockedTimes(dateStr, selectedLocation?.id);
  const { data: businessHours } = useBusinessHours();

  // Initialize: handle preselected service and location params
  useEffect(() => {
    if (serviceParamHandled.current) return;
    if (!locations || !allServices) return;

    // Handle preselected service — preselect it but keep Service step visible
    if (preselectedService) {
      setSelectedService(preselectedService);
      setServiceFromParam(true);
      setPreselectedServiceId(preselectedService.id);

      // If also has location param, set it and go to Service step
      const locationParam = searchParams.get("location");
      if (locationParam) {
        const found = availableLocations.find((l) => l.id === locationParam);
        if (found) {
          setSelectedLocation(found);
          setStep(1); // go to Service step (preselected)
          serviceParamHandled.current = true;
          return;
        }
      }

      // If only one available location for this service, auto-select and show Service step
      if (availableLocations.length === 1) {
        setSelectedLocation(availableLocations[0]);
        setStep(1); // go to Service step (preselected)
        serviceParamHandled.current = true;
        return;
      }

      // Multiple locations: show location selection (step 0)
      setStep(0);
      serviceParamHandled.current = true;
      return;
    }

    // No preselected service: handle location param or single location
    const locationParam = searchParams.get("location");
    if (locationParam) {
      const found = locations.find((l) => l.id === locationParam);
      if (found) {
        setSelectedLocation(found);
        setStep(1);
        serviceParamHandled.current = true;
        return;
      }
    }
    if (singleLocation) {
      setSelectedLocation(locations[0]);
      setStep(1);
      serviceParamHandled.current = true;
    }
  }, [locations, allServices, preselectedService, availableLocations, singleLocation, searchParams]);

  // Compute effective steps for progress display
  const getSteps = () => {
    const allSteps = ["Location", "Service", "Date & Time", "Therapist", "Details", "Confirm"];
    const hidden: number[] = [];
    if (singleLocation) hidden.push(0);
    return { allSteps, hidden };
  };

  const { allSteps, hidden } = getSteps();
  const visibleSteps = allSteps.filter((_, i) => !hidden.includes(i));
  const visibleStepIndex = hidden.filter((h) => h < step).length;
  const currentVisibleStep = step - visibleStepIndex;

  const handleLocationSelect = (location: Location) => {
    setSelectedLocation(location);
    // Reset downstream selections when location changes (keep preselected service if valid)
    if (!serviceFromParam) setSelectedService(null);
    setSelectedTherapist(null);
    setNoTherapistPreference(false);
    setSelectedDate(undefined);
    setSelectedTime(null);
    // Always go to Service step after location selection
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    // Reset therapist when service changes (they may not be qualified)
    setSelectedTherapist(null);
    setNoTherapistPreference(false);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDateChange = (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
  };

  const handleTherapistSelect = (therapist: Therapist | null) => {
    if (therapist) {
      setSelectedTherapist(therapist);
      setNoTherapistPreference(false);
    } else {
      setSelectedTherapist(null);
      setNoTherapistPreference(true);
    }
  };

  const handleCustomerSubmit = (data: CustomerFormData) => {
    setCustomerData(data);
    setStep(5);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleConfirm = async () => {
    if (!selectedService || !selectedDate || !selectedTime || !customerData) return;

    setIsSubmitting(true);
    const confNum = generateConfirmationNumber();

    const durationMinutes = selectedService.duration_minutes;
    const [h, m] = selectedTime.split(":").map(Number);
    const endM = h * 60 + m + durationMinutes;
    const endTime = `${String(Math.floor(endM / 60)).padStart(2, "0")}:${String(endM % 60).padStart(2, "0")}`;

    let therapistId = selectedTherapist?.id || null;
    if (!therapistId && noTherapistPreference && therapists && dateAppointments && dateBlockedTimes) {
      const available = findAvailableTherapist(
        selectedTime,
        durationMinutes,
        dateAppointments,
        dateBlockedTimes,
        therapists
      );
      therapistId = available?.id || null;
    }

    // Upsert customer record
    let customerId: string | null = null;
    try {
      const { data: existingCustomer } = await supabase
        .from("customers")
        .select("id, total_visits, total_spending_cents")
        .eq("email", customerData.email)
        .maybeSingle();

      if (existingCustomer) {
        customerId = existingCustomer.id;
        await supabase.from("customers").update({
          name: customerData.name,
          phone: customerData.phone,
          updated_at: new Date().toISOString(),
        }).eq("id", existingCustomer.id);
      } else {
        const { data: newCustomer } = await supabase.from("customers").insert({
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone,
        }).select("id").single();
        customerId = newCustomer?.id || null;
      }
    } catch (e) {
      console.error("Customer upsert failed:", e);
    }

    const { error } = await supabase.from("appointments").insert({
      confirmation_number: confNum,
      service_id: selectedService.id,
      therapist_id: therapistId,
      appointment_date: selectedDate.toISOString().split("T")[0],
      start_time: selectedTime,
      end_time: endTime,
      customer_name: customerData.name,
      customer_email: customerData.email,
      customer_phone: customerData.phone,
      special_requests: customerData.specialRequests || "",
      status: "confirmed" as const,
      location_id: selectedLocation?.id || null,
      customer_id: customerId,
    });

    setIsSubmitting(false);

    if (error) {
      toast({
        title: "Booking Failed",
        description: "We couldn't complete your reservation. Please try again.",
        variant: "destructive",
      });
      return;
    }

    let assignedTherapist = selectedTherapist;
    if (therapistId && !selectedTherapist && therapists) {
      const assigned = therapists.find((t) => t.id === therapistId);
      if (assigned) {
        setSelectedTherapist(assigned);
        assignedTherapist = assigned;
      }
    }

    setConfirmationNumber(confNum);
    setBookingComplete(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Send confirmation email
    try {
      await supabase.functions.invoke("send-booking-email", {
        body: {
          type: "confirmation",
          confirmationNumber: confNum,
          customerName: customerData.name,
          customerEmail: customerData.email,
          serviceName: selectedService.name,
          appointmentDate: selectedDate.toISOString().split("T")[0],
          startTime: selectedTime,
          therapistName: assignedTherapist?.name || null,
          locationName: selectedLocation?.name || null,
          priceFormatted: `$${(selectedService.price_cents / 100).toFixed(0)}`,
        },
      });
    } catch (e) {
      console.error("Email notification failed:", e);
    }
  };

  const handleBookAnother = () => {
    setStep(singleLocation ? 1 : 0);
    setSelectedService(null);
    setSelectedDate(undefined);
    setSelectedTime(null);
    setSelectedTherapist(null);
    setNoTherapistPreference(false);
    setCustomerData(null);
    setConfirmationNumber("");
    setBookingComplete(false);
    setServiceFromParam(false);
    serviceParamHandled.current = false;
    if (!singleLocation) setSelectedLocation(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    if (step <= 0) return;
    let prev = step - 1;
    while (prev >= 0 && hidden.includes(prev)) {
      prev--;
    }
    if (prev < 0) return;
    setStep(prev);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNext = () => {
    if (step === 2 && selectedDate && selectedTime) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (step === 3 && (selectedTherapist || noTherapistPreference)) {
      setStep(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const canContinue = () => {
    if (step === 2) return !!selectedDate && !!selectedTime;
    if (step === 3) return !!selectedTherapist || noTherapistPreference;
    return false;
  };

  const showBack = () => {
    if (step <= 0) return false;
    let prev = step - 1;
    while (prev >= 0 && hidden.includes(prev)) prev--;
    return prev >= 0;
  };

  if (loadingLocations || loadingServices) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="pt-32 pb-20 text-center text-muted-foreground">Loading...</div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="pt-28 pb-20 spa-section">
        <div className="spa-container">
          {bookingComplete ? (
            <BookingConfirmation
              confirmationNumber={confirmationNumber}
              service={selectedService!}
              date={selectedDate!}
              time={selectedTime!}
              therapist={selectedTherapist}
              customerName={customerData!.name}
              onBookAnother={handleBookAnother}
            />
          ) : (
            <>
              <BookingProgress currentStep={currentVisibleStep} steps={visibleSteps} />

              {showBack() && (
                <Button variant="ghost" size="sm" onClick={goBack} className="mb-6">
                  <ArrowLeft className="h-4 w-4 mr-1" /> Back
                </Button>
              )}

              {step === 0 && (
                <LocationSelection
                  locations={availableLocations}
                  selectedLocation={selectedLocation}
                  onSelect={handleLocationSelect}
                  unavailableLocationIds={unavailableLocationIds}
                  preselectedServiceName={preselectedService?.name}
                />
              )}

              {step === 1 && (
                <ServiceSelection
                  services={services}
                  selectedService={selectedService}
                  onSelect={handleServiceSelect}
                />
              )}

              {step === 2 && selectedService && (
                <>
                  <DateTimeSelection
                    service={selectedService}
                    selectedDate={selectedDate}
                    selectedTime={selectedTime}
                    selectedTherapistId={selectedTherapist?.id || null}
                    locationId={selectedLocation?.id}
                    onDateChange={handleDateChange}
                    onTimeChange={handleTimeSelect}
                  />
                  {canContinue() && (
                    <div className="flex justify-center mt-8">
                      <Button size="lg" onClick={goNext}>
                        Continue
                      </Button>
                    </div>
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  <TherapistSelection
                    therapists={therapists}
                    selectedTherapist={selectedTherapist}
                    noPreference={noTherapistPreference}
                    onSelect={handleTherapistSelect}
                    selectedTime={selectedTime}
                    serviceDuration={selectedService?.duration_minutes}
                    appointments={dateAppointments || []}
                    blockedTimes={dateBlockedTimes || []}
                  />
                  {canContinue() && (
                    <div className="flex justify-center mt-8">
                      <Button size="lg" onClick={goNext}>
                        Continue
                      </Button>
                    </div>
                  )}
                </>
              )}

              {step === 4 && (
                <CustomerForm onSubmit={handleCustomerSubmit} defaultValues={customerData || undefined} />
              )}

              {step === 5 && selectedService && selectedDate && selectedTime && customerData && (
                <BookingSummary
                  service={selectedService}
                  date={selectedDate}
                  time={selectedTime}
                  therapist={selectedTherapist}
                  customer={customerData}
                  isSubmitting={isSubmitting}
                  onConfirm={handleConfirm}
                  onBack={goBack}
                />
              )}
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default BookingPage;
