import { useState, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Service,
  useBusinessHours,
  useAppointments,
  useBlockedTimes,
  useTherapists,
  generateTimeSlots,
  formatTime,
  getDayOfWeek,
} from "@/hooks/useBookingData";

interface DateTimeSelectionProps {
  service: Service;
  selectedDate: Date | undefined;
  selectedTime: string | null;
  selectedTherapistId: string | null;
  locationId?: string | null;
  onDateChange: (date: Date | undefined) => void;
  onTimeChange: (time: string) => void;
}

const LEAD_TIME_MINUTES = 30;

const DateTimeSelection = ({
  service,
  selectedDate,
  selectedTime,
  selectedTherapistId,
  locationId,
  onDateChange,
  onTimeChange,
}: DateTimeSelectionProps) => {
  const dateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined;
  const { data: businessHours } = useBusinessHours();
  const { data: appointments } = useAppointments(dateStr, locationId);
  const { data: blockedTimes } = useBlockedTimes(dateStr, locationId);
  const { data: therapists } = useTherapists();

  const todayHours = useMemo(() => {
    if (!selectedDate || !businessHours) return null;
    const dow = getDayOfWeek(selectedDate);
    return businessHours.find((bh) => bh.day_of_week === dow);
  }, [selectedDate, businessHours]);

  const isToday = useMemo(() => {
    if (!selectedDate) return false;
    const now = new Date();
    return (
      selectedDate.getFullYear() === now.getFullYear() &&
      selectedDate.getMonth() === now.getMonth() &&
      selectedDate.getDate() === now.getDate()
    );
  }, [selectedDate]);

  const timeSlots = useMemo(() => {
    if (!todayHours || !todayHours.is_open) return [];
    const slots = generateTimeSlots(
      todayHours.open_time,
      todayHours.close_time,
      service.duration_minutes,
      appointments || [],
      blockedTimes || [],
      selectedTherapistId,
      therapists || []
    );

    // Filter out past time slots for today
    if (isToday) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes() + LEAD_TIME_MINUTES;
      return slots.filter((slot) => {
        const [h, m] = slot.split(":").map(Number);
        return h * 60 + m >= currentMinutes;
      });
    }

    return slots;
  }, [todayHours, service, appointments, blockedTimes, selectedTherapistId, therapists, isToday]);

  // Allow same-day booking: disable only dates before today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
          Choose Date & Time
        </h2>
        <p className="text-muted-foreground">
          {service.name} — {service.duration_minutes} minutes
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
        <div className="flex justify-center">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={onDateChange}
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
          {selectedDate ? (
            <>
              <h3 className="text-lg font-medium mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
                Available Times — {format(selectedDate, "EEEE, MMMM d")}
              </h3>
              {todayHours && !todayHours.is_open ? (
                <p className="text-muted-foreground text-sm">Closed on this day</p>
              ) : timeSlots.length === 0 ? (
                <p className="text-muted-foreground text-sm">No available time slots for this date</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-1">
                  {timeSlots.map((slot) => (
                    <Button
                      key={slot}
                      variant={selectedTime === slot ? "default" : "outline"}
                      size="sm"
                      onClick={() => onTimeChange(slot)}
                      className="text-xs"
                    >
                      {formatTime(slot)}
                    </Button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <p>Select a date to see available times</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DateTimeSelection;
