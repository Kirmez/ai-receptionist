"use client";

import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabaseBrowser";
import { useDictionary } from "@/lib/i18n/LocaleContext";

export default function AdminLogoutButton() {
  const router = useRouter();
  const t = useDictionary();

  async function handleLogout() {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();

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
