import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, CalendarDays, Clock, User, Sparkles, Link2, CreditCard } from "lucide-react";
import { Service, Therapist, formatTime, formatPrice } from "@/hooks/useBookingData";
import { format } from "date-fns";
import { Link } from "react-router-dom";

interface BookingConfirmationProps {
  confirmationNumber: string;
  service: Service;
  date: Date;
  time: string;
  therapist: Therapist | null;
  customerName: string;
  onBookAnother?: () => void;
}

const BookingConfirmation = ({
  confirmationNumber,
  service,
  date,
  time,
  therapist,
  customerName,
  onBookAnother,
}: BookingConfirmationProps) => {
  const manageUrl = `/manage-booking?ref=${confirmationNumber}`;

  return (
    <div className="text-center space-y-6">
      <div className="flex justify-center">
        <CheckCircle className="h-16 w-16 text-primary" />
      </div>

      <div>
        <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
          Your Reservation is Confirmed
        </h2>
        <p className="text-muted-foreground">
          Thank you, {customerName}! Your appointment has been reserved.
        </p>
      </div>

      <Card className="max-w-md mx-auto">
        <CardContent className="p-6 space-y-4">
          <div className="bg-muted rounded-lg p-4 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Confirmation Number</p>
            <p className="text-2xl font-semibold tracking-wider">{confirmationNumber}</p>
            <span className="inline-block mt-2 text-xs px-3 py-1 rounded-full bg-primary/10 text-primary font-medium uppercase tracking-wider">
              Reserved
            </span>
          </div>

          <div className="space-y-3 text-left text-sm">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>{service.name} — {service.duration_minutes} min</span>
            </div>
            <div className="flex items-center gap-3">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span>{format(date, "EEEE, MMMM d, yyyy")}</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-primary" />
              <span>{formatTime(time)}</span>
            </div>
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-primary" />
              <span>{therapist ? therapist.name : "Assigned at visit"}</span>
            </div>
          </div>

          <div className="bg-accent/50 rounded-lg p-3 flex items-start gap-3">
            <CreditCard className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs text-foreground">
              <span className="font-medium">Payment will be made at the spa location.</span>
              {" "}Service price: {formatPrice(service.price_cents)}
            </p>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-muted-foreground mb-3">
              Manage your reservation anytime using the link below:
            </p>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link to={manageUrl}>
                <Link2 className="h-4 w-4 mr-2" />
                Manage Reservation
              </Link>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground pt-2">
            A confirmation email has been sent. Please arrive 10 minutes before your appointment.
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-center gap-4 pt-2">
        <Button variant="ghost" asChild>
          <Link to="/">Back to Home</Link>
        </Button>
        <Button onClick={onBookAnother}>Book Another</Button>
      </div>
    </div>
  );
};

export default BookingConfirmation;
