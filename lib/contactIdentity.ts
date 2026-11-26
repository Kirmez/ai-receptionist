/**
 * Who the person in a conversation is, for the dashboard. Pure (no I/O),
 * shared by the conversations list, the conversation header, and search.
 *
 * Main line, first available:
 *   1. the linked lead's name (the customer told us)
 *   2. the channel profile name (WhatsApp profile / Instagram name)
 *   3. phone (WhatsApp) or @username (Instagram)
 *   4. "Website visitor #a1b2c3" — short id so visitors can be told apart
 * Secondary line: the phone or @username when the main line is a name.
 */

export type ContactSource = {
  channel: string | null;
  visitor_id: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_username?: string | null;
  lead?: { name?: string | null; phone?: string | null; instagram_username?: string | null } | null;
};

export type ContactDisplay = {
  primary: string;
  secondary: string | null;
  /** Everything searchable for this contact, lowercased. */
  searchText: string;
};

/** "+34661626171" → "+34 661 62 61 71". Other countries: country code +
 * groups of three. Leaves anything that isn't a phone number unchanged. */
export function formatPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 7) return raw;

  if (digits.startsWith("34") && digits.length === 11) {
    const n = digits.slice(2);
    return `+34 ${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7)}`;
  }

  // Unknown country-code length: show "+" and groups of three.
  return `+${digits.replace(/(\d{1,3})(?=(\d{3})+$)/g, "$1 ").trim()}`;
}

/** A lead's "phone" is an "instagram:<igsid>" placeholder for Instagram
 * leads until the customer types a real one — never show that. */
function realPhone(phone: string | null | undefined): string | null {
  if (!phone || phone.startsWith("instagram:")) return null;
  return phone;
}

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function shortVisitorId(visitorId: string | null | undefined): string {
  return (visitorId || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toLowerCase() || "------";
}

/** The contact's real phone (E.164-ish), if known. */
export function resolveContactPhone(source: ContactSource): string | null {
  return (
    realPhone(clean(source.contact_phone)) ||
    realPhone(clean(source.lead?.phone)) ||
    (source.channel === "whatsapp" && source.visitor_id
      ? `+${source.visitor_id.replace(/^\+/, "")}`
      : null)
  );
}

export function resolveContactDisplay(
  source: ContactSource,
  labels: { websiteVisitor: string; instagramUser: string },
): ContactDisplay {
  const leadName = clean(source.lead?.name);
  const profileName = clean(source.contact_name);
  const username = clean(source.contact_username) || clean(source.lead?.instagram_username);
  const phone = resolveContactPhone(source);

  const handle = username ? `@${username.replace(/^@/, "")}` : null;
  const formattedPhone = formatPhone(phone);
  const contactLine = source.channel === "instagram" ? handle || formattedPhone : formattedPhone || handle;

  const name = leadName || profileName;
  let primary: string;
  let secondary: string | null;

  if (name) {
    primary = name;
    secondary = contactLine;
  } else if (contactLine) {
    primary = contactLine;
    // e.g. Instagram with both: @username on top, phone below
    secondary = contactLine === handle ? formattedPhone : contactLine === formattedPhone ? handle : null;
  } else {
    // Nothing known yet. Label by channel so an Instagram chat never reads
    // "Website visitor" (its @username arrives once the profile lookup or
    // backfill succeeds).
    const fallbackLabel =
      source.channel === "instagram" ? labels.instagramUser : labels.websiteVisitor;
    primary = `${fallbackLabel} #${shortVisitorId(source.visitor_id)}`;
    secondary = null;
  }

  if (secondary === primary) secondary = null;

  const searchText = [
    leadName,
    profileName,
    username,
    handle,
    phone,
    phone?.replace(/[^\d]/g, ""),
    formattedPhone,
    primary,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return { primary, secondary, searchText };
}

/** Search box match: "661 62", "+34661", "@doctora", "Laura" all work.
 * Digits are compared without spaces/symbols so any phone format matches. */
export function matchesContactSearch(display: ContactDisplay, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  if (display.searchText.includes(q)) return true;

  // A phone typed with different spacing ("661 62 61", "+34661626171"):
  // compare digits only. searchText always contains the phone's bare
  // digits as one token, so this never matches across two fields.
  const qDigits = q.replace(/[^\d]/g, "");
  if (qDigits.length >= 3 && /^[\d\s+().-]+$/.test(q)) {
    return display.searchText.split(" ").some((token) => /^\d+$/.test(token) && token.includes(qDigits));
  }

  return false;
}
