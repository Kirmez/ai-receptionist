"use client";

import { useRouter } from "next/navigation";
import { useDictionary } from "@/lib/i18n/LocaleContext";

export default function AdminLogoutButton() {
  const router = useRouter();
  const t = useDictionary();

  async function handleLogout() {
    // Once the session cookie is httpOnly, supabase.auth.signOut() called
    // from the browser can no longer clear it at all — script can't
    // overwrite an httpOnly cookie of the same name — so this also goes
    // through a server route (app/api/admin/logout) that can.
    await fetch("/api/admin/logout", { method: "POST" });

    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-100"
    >
      {t.nav.logout}
    </button>
  );
}
