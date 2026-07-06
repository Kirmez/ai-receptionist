import { google } from "googleapis";

const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!clientEmail) {
  throw new Error("Missing GOOGLE_CLIENT_EMAIL");
}

if (!privateKey) {
  throw new Error("Missing GOOGLE_PRIVATE_KEY");
}

const auth = new google.auth.JWT({
  email: clientEmail,
  key: privateKey,
  scopes: ["https://www.googleapis.com/auth/calendar"],
});

export const calendar = google.calendar({
  version: "v3",
  auth,
});

/**
 * Each business can have its own Google Calendar (the shared service
 * account above must be invited to it). Falls back to GOOGLE_CALENDAR_ID
 * (dev/demo convenience) or "primary" if a business hasn't set one yet.
 */
export function getCalendarId(business: {
  google_calendar_id: string | null;
}): string {
  return (
    business.google_calendar_id || process.env.GOOGLE_CALENDAR_ID || "primary"
  );
}