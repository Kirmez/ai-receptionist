import Image from "next/image";
import Link from "next/link";
import AdminLogoutButton from "@/components/AdminLogoutButton";
import AdminBottomNav from "@/components/AdminBottomNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";

type ActivePage = "leads" | "appointments" | "conversations" | "settings";

type AdminLayoutProps = {
  title: string;
  description: string;
  activePage: ActivePage;
  locale: Locale;
  children: React.ReactNode;
};

export default function AdminLayout({
  title,
  description,
  activePage,
  locale,
  children,
}: AdminLayoutProps) {
  const t = getDictionary(locale);

  const navItems: { href: string; label: string; page: ActivePage }[] = [
    { href: "/admin/leads", label: t.nav.leads, page: "leads" },
    {
      href: "/admin/appointments",
      label: t.nav.appointments,
      page: "appointments",
    },
    {
      href: "/admin/conversations",
      label: t.nav.conversations,
      page: "conversations",
    },
    { href: "/admin/settings", label: t.nav.settings, page: "settings" },
  ];

  return (
    <LocaleProvider locale={locale}>
      <div className="min-h-screen bg-ivory text-pine">
        {/* Compact sticky header — mobile only. No subtitle: that's for the
            desktop header below, not prime mobile real estate. */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-pine/10 bg-ivory/95 px-4 py-3 backdrop-blur md:hidden">
          <Image
            src="/images/small-logo.png"
            alt="AIrila"
            width={512}
            height={512}
            className="h-7 w-7 rounded-lg"
          />
          <h1 className="truncate text-base font-semibold">{title}</h1>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-4 sm:p-8 md:pb-8">
          {/* Full header — desktop only */}
          <div className="mb-8 hidden flex-wrap items-start justify-between gap-4 md:flex">
            <div>
              <Image
                src="/images/small-logo.png"
                alt="AIrila"
                width={512}
                height={512}
                className="mb-4 h-9 w-9 rounded-lg"
              />

              <h1 className="text-3xl font-bold">{title}</h1>

              <p className="mt-2 text-pine/60">{description}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {navItems.map((item) => (
                  <Link
                    key={item.page}
                    href={item.href}
                    className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                      activePage === item.page
                        ? "bg-pine text-white"
                        : "border border-pine/15 bg-white text-pine hover:bg-pine-soft"
                    }`}>
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <LanguageSwitcher currentLocale={locale} />
              <AdminLogoutButton />
            </div>
          </div>

          {children}
        </main>

        <AdminBottomNav activePage={activePage} labels={t.nav} />
      </div>
    </LocaleProvider>
  );
}
