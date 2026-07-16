import Link from "next/link";
import { Users, CalendarDays, MessageCircle, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type ActivePage = "leads" | "appointments" | "conversations" | "settings";

type Tab = {
  href: string;
  page: ActivePage;
  icon: LucideIcon;
};

const TABS: Tab[] = [
  { href: "/admin/leads", page: "leads", icon: Users },
  { href: "/admin/appointments", page: "appointments", icon: CalendarDays },
  { href: "/admin/conversations", page: "conversations", icon: MessageCircle },
  { href: "/admin/settings", page: "settings", icon: Settings },
];

/**
 * Fixed bottom tab bar, mobile only (md:hidden — desktop keeps the pill nav
 * in AdminLayout's header). Logout lives inside Settings instead of taking
 * a 5th tab slot.
 */
export default function AdminBottomNav({
  activePage,
  labels,
}: {
  activePage: ActivePage;
  labels: Dictionary["nav"];
}) {
  const tabLabels: Record<ActivePage, string> = {
    leads: labels.leads,
    appointments: labels.appointments,
    conversations: labels.chats,
    settings: labels.settings,
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-pine/10 bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary">
      <div className="mx-auto flex max-w-md">
        {TABS.map(({ href, page, icon: Icon }) => {
          const active = activePage === page;

          return (
            <Link
              key={page}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition ${
                active ? "text-coral" : "text-pine/45"
              }`}>
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-coral" />
              )}

              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />

              {tabLabels[page]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
