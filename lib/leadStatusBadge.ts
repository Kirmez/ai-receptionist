export type LeadStatus =
  | "new"
  | "contacted"
  | "booked"
  | "cancelled"
  | "completed";

const LEAD_STATUS_BADGE: Record<LeadStatus, string> = {
  new: "bg-teal-50 text-teal-700",
  contacted: "bg-amber-50 text-amber-700",
  booked: "bg-green-50 text-green-700",
  completed: "bg-blue-50 text-blue-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export function leadStatusBadgeClass(status: string): string {
  return LEAD_STATUS_BADGE[status as LeadStatus] || "bg-gray-100 text-gray-500";
}
