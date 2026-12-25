import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeError } from "@/lib/logSafe";

const CreateBusinessSchema = z.object({
  name: z.string().trim().min(1),
  location: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  website: z.string().trim().optional(),
  timezone: z.string().trim().min(1).default("Europe/Madrid"),
  default_language: z.string().trim().min(1).default("es"),
  workday_start: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Expected HH:MM")
    .default("10:00"),
  workday_end: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Expected HH:MM")
    .default("20:00"),
  slot_interval_minutes: z.number().int().min(5).max(240).default(60),
  open_weekdays: z
    .array(z.number().int().min(0).max(6))
    .default([1, 2, 3, 4, 5]),
  owner_email: z.string().trim().email().optional().or(z.literal("")),
  booking_enabled: z.boolean().default(true),
  // Set once the caller has seen a duplicate-name warning and wants to
  // proceed anyway — see the near-duplicate check below. Absent/false on
  // the first submission.
  confirm_duplicate: z.boolean().optional().default(false),
});

/** Loose normalization for the near-duplicate check: case/whitespace only —
 * deliberately simple, not fuzzy/trigram matching, per "a simple check." */
function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Internal-only: creates a business (+ its business_working_hours rows)
 * from the admin onboarding form, replacing the manual SQL INSERTs this
 * was built to stop — see app/admin/onboarding/new/page.tsx. Also
 * optionally links an owner by email to business_members, either
 * directly (if that auth user already exists) or via Supabase's
 * built-in inviteUserByEmail (if it doesn't — there is no self-serve
 * signup flow in this app, so this is the only real "invite" mechanism
 * available; it creates the auth user and emails them a link to set
 * their password).
 */
export async function POST(req: NextRequest) {
  const business = await getCurrentBusiness();

  if (
    !business ||
    !process.env.INTERNAL_ADMIN_USER_ID ||
    business.userId !== process.env.INTERNAL_ADMIN_USER_ID
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = CreateBusinessSchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid business data", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  if (!data.confirm_duplicate) {
    const normalized = normalizeName(data.name);

    const { data: existingBusinesses, error: lookupError } = await supabaseAdmin
      .from("businesses")
      .select("id, name");

    if (lookupError) {
      return NextResponse.json({ error: lookupError.message }, { status: 500 });
    }

    const similar = (existingBusinesses || []).filter((b) => {
      const other = normalizeName(b.name);
      return (
        other === normalized ||
        other.includes(normalized) ||
        normalized.includes(other)
      );
    });

    if (similar.length > 0) {
      return NextResponse.json(
        {
          duplicateWarning: true,
          similarBusinesses: similar,
        },
        { status: 200 },
      );
    }
  }

  const { data: created, error: createError } = await supabaseAdmin
    .from("businesses")
    .insert({
      name: data.name,
      location: data.location || null,
      phone: data.phone || null,
      email: data.email || null,
      website: data.website || null,
      timezone: data.timezone,
      default_language: data.default_language,
      workday_start: data.workday_start,
      workday_end: data.workday_end,
      slot_interval_minutes: data.slot_interval_minutes,
      open_weekdays: data.open_weekdays,
      booking_enabled: data.booking_enabled,
    })
    .select("id, name")
    .single();

  if (createError || !created) {
    console.error("Business create error:", safeError(createError));
    return NextResponse.json(
      { error: createError?.message || "Could not create business" },
      { status: 500 },
    );
  }

  // One row per weekday (0-6), not just the open ones —
  // checkAppointmentAvailability() looks up a single row per weekday and
  // treats a missing row as an error, not "closed", so every weekday
  // needs a row regardless of is_open.
  const workingHoursRows = Array.from({ length: 7 }, (_, weekday) => ({
    business_id: created.id,
    weekday,
    is_open: data.open_weekdays.includes(weekday),
    start_time: data.workday_start,
    end_time: data.workday_end,
  }));

  const { error: hoursError } = await supabaseAdmin
    .from("business_working_hours")
    .insert(workingHoursRows);

  if (hoursError) {
    console.error("Working hours create error:", safeError(hoursError));
    return NextResponse.json(
      {
        error: `Business created, but working hours setup failed: ${hoursError.message}`,
        business: created,
      },
      { status: 500 },
    );
  }

  let ownerLinkResult: string | null = null;

  if (data.owner_email) {
    ownerLinkResult = await linkOwnerByEmail(created.id, data.owner_email);
  }

  return NextResponse.json({
    success: true,
    business: created,
    ownerLinkResult,
  });
}

/**
 * Finds an existing auth user by email (listUsers has no email filter in
 * this SDK version, so this pages through and matches client-side — fine
 * at this app's user-count scale) and links them to business_members as
 * owner. If no such user exists, uses Supabase's built-in
 * inviteUserByEmail to create the account and email them a set-password
 * link, then links that new user.
 */
async function linkOwnerByEmail(
  businessId: string,
  email: string,
): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  let existingUserId: string | null = null;

  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      console.error("listUsers error while linking owner:", safeError(error));
      return `error: could not look up existing users (${error.message})`;
    }

    const match = data.users.find(
      (u) => u.email?.toLowerCase() === normalizedEmail,
    );
    if (match) {
      existingUserId = match.id;
      break;
    }

    if (data.users.length < perPage) break;
    page += 1;
  }

  let userId = existingUserId;
  let outcome: "linked_existing" | "invited";

  if (userId) {
    outcome = "linked_existing";
  } else {
    const { data: invited, error: inviteError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(email);

    if (inviteError || !invited?.user) {
      console.error("inviteUserByEmail error:", safeError(inviteError));
      return `error: could not invite ${email} (${inviteError?.message || "unknown error"})`;
    }

    userId = invited.user.id;
    outcome = "invited";
  }

  const { error: memberError } = await supabaseAdmin
    .from("business_members")
    .insert({
      business_id: businessId,
      user_id: userId,
      role: "owner",
    });

  if (memberError) {
    console.error("business_members insert error:", safeError(memberError));
    return `error: account ${outcome === "invited" ? "invited" : "found"} but could not be linked (${memberError.message})`;
  }

  return outcome;
}
