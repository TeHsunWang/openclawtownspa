import { describe, expect, it } from "vitest";
import {
  Appointment,
  BlockedTime,
  Therapist,
  findAvailableTherapist,
  formatTime,
  generateConfirmationNumber,
  generateTimeSlots,
  isTherapistAvailable,
} from "@/hooks/useBookingData";

const therapists: Therapist[] = [
  { id: "t1", name: "Alice", bio: "", specialties: [], location_id: "loc1" },
  { id: "t2", name: "Bob", bio: "", specialties: [], location_id: "loc1" },
];

const appointments: Appointment[] = [
  {
    id: "a1",
    confirmation_number: "TS-ABC123",
    service_id: "svc1",
    therapist_id: "t1",
    appointment_date: "2026-04-01",
    start_time: "10:00",
    end_time: "11:00",
    customer_name: "Test Customer",
    customer_email: "test@example.com",
    customer_phone: "5550001111",
    special_requests: "",
    status: "confirmed",
    created_at: "",
    updated_at: "",
    location_id: "loc1",
  },
];

const blockedTimes: BlockedTime[] = [
  {
    id: "b1",
    blocked_date: "2026-04-01",
    start_time: "11:00",
    end_time: "11:30",
    therapist_id: "t2",
    reason: "Break",
  },
];

describe("booking utilities", () => {
  it("detects therapist conflicts correctly", () => {
    expect(isTherapistAvailable("t1", "10:00", "10:30", appointments, blockedTimes)).toBe(false);
    expect(isTherapistAvailable("t2", "10:00", "10:30", appointments, blockedTimes)).toBe(true);
    expect(isTherapistAvailable("t2", "11:00", "11:30", appointments, blockedTimes)).toBe(false);
  });

  it("returns slots when any therapist is available", () => {
    const slots = generateTimeSlots(
      "10:00",
      "12:00",
      30,
      appointments,
      blockedTimes,
      null,
      therapists
    );

    expect(slots).toContain("10:00"); // t2 available
    expect(slots).toContain("10:30"); // t2 available
    expect(slots).toContain("11:00"); // t1 available while t2 blocked
    expect(slots).toContain("11:30");
  });

  it("finds an available therapist for a slot", () => {
    const therapist = findAvailableTherapist("10:00", 30, appointments, blockedTimes, therapists);
    expect(therapist?.id).toBe("t2");
  });

  it("formats time in 12-hour format", () => {
    expect(formatTime("00:00")).toBe("12:00 AM");
    expect(formatTime("12:30")).toBe("12:30 PM");
    expect(formatTime("15:45")).toBe("3:45 PM");
  });

  it("generates reservation codes in the expected format", () => {
    const confirmation = generateConfirmationNumber();
    expect(confirmation).toMatch(/^TS-[A-Z2-9]{6}$/);
  });
});
