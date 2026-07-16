export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

const APPOINTMENT_STATUS_BADGE: Record<AppointmentStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-teal-50 text-teal-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
  no_show: "bg-red-50 text-red-700",
};

export function appointmentStatusBadgeClass(status: string): string {
  return (
    APPOINTMENT_STATUS_BADGE[status as AppointmentStatus] ||
    "bg-gray-100 text-gray-500"
  );
}
