import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Whether this business takes appointment bookings through the AI
 * receptionist (businesses.booking_enabled, migration 0024). Defaults to
 * true on a missing row/value so a lookup hiccup never silently switches a
 * booking business into no-booking mode.
 */
export async function isBookingEnabled(businessId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("businesses")
    .select("booking_enabled")
    .eq("id", businessId)
    .maybeSingle();

  if (error) {
    console.error("[bookingEnabled] lookup error:", error);
  }

  return data?.booking_enabled !== false;
}
