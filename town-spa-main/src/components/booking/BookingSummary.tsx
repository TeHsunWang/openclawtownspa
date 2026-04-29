import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, Clock, User, Sparkles, Mail, Phone, CreditCard } from "lucide-react";
import { Service, Therapist, formatTime, formatPrice } from "@/hooks/useBookingData";
import { format } from "date-fns";
import { CustomerFormData } from "./CustomerForm";

interface BookingSummaryProps {
  service: Service;
  date: Date;
  time: string;
  therapist: Therapist | null;
  customer: CustomerFormData;
  isSubmitting: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

const BookingSummary = ({
  service,
  date,
  time,
  therapist,
  customer,
  isSubmitting,
  onConfirm,
  onBack,
}: BookingSummaryProps) => {
  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
          Reservation Summary
        </h2>
        <p className="text-muted-foreground">Please review your reservation details</p>
      </div>

      <Card className="max-w-lg mx-auto">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm text-muted-foreground">Service</p>
              <p className="font-medium">{service.name}</p>
              <p className="text-sm text-muted-foreground">{service.duration_minutes} min — {formatPrice(service.price_cents)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm text-muted-foreground">Date & Time</p>
              <p className="font-medium">{format(date, "EEEE, MMMM d, yyyy")}</p>
              <p className="text-sm text-muted-foreground">{formatTime(time)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm text-muted-foreground">Therapist</p>
              <p className="font-medium">{therapist ? therapist.name : "No Preference"}</p>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <p className="font-medium text-sm text-muted-foreground">Your Information</p>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{customer.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{customer.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{customer.phone}</span>
            </div>
            {customer.specialRequests && (
              <p className="text-sm text-muted-foreground mt-2 italic">"{customer.specialRequests}"</p>
            )}
          </div>

          <div className="bg-accent/50 rounded-lg p-3 flex items-start gap-3">
            <CreditCard className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs text-foreground">
              <span className="font-medium">Payment will be collected at the spa location.</span>
              {" "}No online payment required.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={onBack} disabled={isSubmitting}>
              Back
            </Button>
            <Button className="flex-1" onClick={onConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Reserving..." : "Confirm Reservation"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookingSummary;
