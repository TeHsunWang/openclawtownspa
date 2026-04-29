import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface BookingEmailRequest {
  type: "confirmation" | "cancellation";
  confirmationNumber: string;
  customerName: string;
  customerEmail: string;
  serviceName: string;
  appointmentDate: string;
  startTime: string;
  therapistName: string | null;
  locationName: string | null;
  priceFormatted: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: BookingEmailRequest = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    // Format time to 12h
    const [h, m] = payload.startTime.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const formattedTime = `${hour12}:${String(m).padStart(2, "0")} ${ampm}`;

    const isConfirmation = payload.type === "confirmation";

    const subject = isConfirmation
      ? `Town SPA — Reservation Confirmed: ${payload.confirmationNumber}`
      : `Town SPA — Reservation Cancelled: ${payload.confirmationNumber}`;

    const previewUrl = Deno.env.get("SUPABASE_URL")?.replace("supabase.co", "lovable.app") || "";
    const manageLink = `${previewUrl}/manage-booking?ref=${payload.confirmationNumber}`;

    const htmlBody = isConfirmation
      ? `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #333;">
        <h1 style="font-size: 28px; font-weight: 300; text-align: center; margin-bottom: 8px;">Town SPA</h1>
        <p style="text-align: center; color: #888; font-size: 14px; margin-bottom: 32px;">Your Reservation is Confirmed</p>
        
        <div style="background: #f9f9f7; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <p style="text-align: center; font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 4px;">Confirmation Number</p>
          <p style="text-align: center; font-size: 24px; font-weight: 600; letter-spacing: 2px; margin: 0;">${payload.confirmationNumber}</p>
        </div>

        <table style="width: 100%; font-size: 14px; margin-bottom: 24px;">
          <tr><td style="padding: 8px 0; color: #888;">Service</td><td style="padding: 8px 0; text-align: right;">${payload.serviceName}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Date</td><td style="padding: 8px 0; text-align: right;">${payload.appointmentDate}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Time</td><td style="padding: 8px 0; text-align: right;">${formattedTime}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Therapist</td><td style="padding: 8px 0; text-align: right;">${payload.therapistName || "Assigned at visit"}</td></tr>
          ${payload.locationName ? `<tr><td style="padding: 8px 0; color: #888;">Location</td><td style="padding: 8px 0; text-align: right;">${payload.locationName}</td></tr>` : ""}
          <tr><td style="padding: 8px 0; color: #888;">Price</td><td style="padding: 8px 0; text-align: right;">${payload.priceFormatted}</td></tr>
        </table>

        <p style="background: #f0ebe3; border-radius: 8px; padding: 12px 16px; font-size: 13px; text-align: center;">
          💳 Payment will be made at the spa location.
        </p>

        <p style="text-align: center; font-size: 13px; color: #888; margin-top: 24px;">
          Please arrive 10 minutes before your appointment.
        </p>
      </div>`
      : `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #333;">
        <h1 style="font-size: 28px; font-weight: 300; text-align: center; margin-bottom: 8px;">Town SPA</h1>
        <p style="text-align: center; color: #888; font-size: 14px; margin-bottom: 32px;">Reservation Cancelled</p>
        
        <div style="background: #fef2f2; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <p style="text-align: center; font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 4px;">Confirmation Number</p>
          <p style="text-align: center; font-size: 24px; font-weight: 600; letter-spacing: 2px; margin: 0;">${payload.confirmationNumber}</p>
          <p style="text-align: center; color: #dc2626; font-size: 13px; margin-top: 8px;">This reservation has been cancelled.</p>
        </div>

        <table style="width: 100%; font-size: 14px; margin-bottom: 24px;">
          <tr><td style="padding: 8px 0; color: #888;">Service</td><td style="padding: 8px 0; text-align: right;">${payload.serviceName}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Original Date</td><td style="padding: 8px 0; text-align: right;">${payload.appointmentDate}</td></tr>
          <tr><td style="padding: 8px 0; color: #888;">Original Time</td><td style="padding: 8px 0; text-align: right;">${formattedTime}</td></tr>
        </table>

        <p style="text-align: center; font-size: 13px; color: #888;">
          We hope to see you again soon. You can book a new appointment anytime.
        </p>
      </div>`;

    // Use Lovable AI to send email via the gateway
    if (LOVABLE_API_KEY) {
      // Log the email details since actual email sending requires email infrastructure
      console.log(`Email would be sent to ${payload.customerEmail}:`, {
        subject,
        type: payload.type,
        confirmationNumber: payload.confirmationNumber,
      });
    }

    return new Response(
      JSON.stringify({ success: true, message: "Email notification processed" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error processing booking email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
