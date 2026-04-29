import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, AlertCircle } from "lucide-react";
import { Therapist, Appointment, BlockedTime, isTherapistAvailable } from "@/hooks/useBookingData";
import { cn } from "@/lib/utils";

interface TherapistSelectionProps {
  therapists: Therapist[];
  selectedTherapist: Therapist | null;
  noPreference: boolean;
  onSelect: (therapist: Therapist | null) => void;
  selectedTime?: string | null;
  serviceDuration?: number;
  appointments?: Appointment[];
  blockedTimes?: BlockedTime[];
}

const TherapistSelection = ({
  therapists,
  selectedTherapist,
  noPreference,
  onSelect,
  selectedTime,
  serviceDuration,
  appointments,
  blockedTimes,
}: TherapistSelectionProps) => {
  const getAvailability = (therapistId: string): boolean => {
    if (!selectedTime || !serviceDuration || !appointments || !blockedTimes) return true;
    const [h, m] = selectedTime.split(":").map(Number);
    const endM = h * 60 + m + serviceDuration;
    const slotEnd = `${String(Math.floor(endM / 60)).padStart(2, "0")}:${String(endM % 60).padStart(2, "0")}`;
    return isTherapistAvailable(therapistId, selectedTime, slotEnd, appointments, blockedTimes);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
          Choose Your Therapist
        </h2>
        <p className="text-muted-foreground">Select a preferred therapist or let us assign one for you</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 max-w-3xl mx-auto">
        <Card
          className={cn(
            "cursor-pointer transition-all hover:shadow-md",
            noPreference ? "ring-2 ring-primary shadow-md" : "hover:border-primary/30"
          )}
          onClick={() => onSelect(null)}
        >
          <CardContent className="p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto">
              <User className="h-7 w-7 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium" style={{ fontFamily: "'Cormorant', serif" }}>
              No Preference
            </h3>
            <p className="text-sm text-muted-foreground">
              We'll assign the best available therapist
            </p>
            <Button variant={noPreference ? "default" : "outline"} className="w-full" size="sm">
              {noPreference ? "Selected" : "Select"}
            </Button>
          </CardContent>
        </Card>

        {therapists.map((therapist) => {
          const available = getAvailability(therapist.id);
          return (
            <Card
              key={therapist.id}
              className={cn(
                "transition-all",
                available ? "cursor-pointer hover:shadow-md" : "opacity-50 cursor-not-allowed",
                selectedTherapist?.id === therapist.id
                  ? "ring-2 ring-primary shadow-md"
                  : available ? "hover:border-primary/30" : ""
              )}
              onClick={() => available && onSelect(therapist)}
            >
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-lg font-medium text-accent-foreground" style={{ fontFamily: "'Cormorant', serif" }}>
                    {therapist.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <h3 className="text-lg font-medium" style={{ fontFamily: "'Cormorant', serif" }}>
                      {therapist.name}
                    </h3>
                    {!available && (
                      <span className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Unavailable at this time
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{therapist.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {therapist.specialties.map((s) => (
                    <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                      {s}
                    </span>
                  ))}
                </div>
                <Button
                  variant={selectedTherapist?.id === therapist.id ? "default" : "outline"}
                  className="w-full"
                  size="sm"
                  disabled={!available}
                >
                  {!available ? "Unavailable" : selectedTherapist?.id === therapist.id ? "Selected" : "Select"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default TherapistSelection;
