import Image from "next/image";
import AdminLogoutButton from "@/components/AdminLogoutButton";

type AdminLayoutProps = {
  title: string;
  description: string;
  activePage: "leads" | "appointments" | "conversations" | "settings";
  children: React.ReactNode;
};

export default function AdminLayout({
  title,
  description,
  activePage,
  children,
}: AdminLayoutProps) {
  return (
    <main className="min-h-screen bg-gray-50 p-8 text-black">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <Image
              src="/images/small-logo.png"
              alt="AIrila"
              width={512}
              height={512}
              className="mb-4 h-9 w-9 rounded-lg"
            />

            <h1 className="text-3xl font-bold">{title}</h1>

            <p className="mt-2 text-gray-600">{description}</p>

            <div className="mt-4 flex gap-3">
              <a
                href="/admin/leads"
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activePage === "leads"
                    ? "bg-black text-white"
                    : "border border-gray-300 bg-white text-black hover:bg-gray-100"
                }`}>
                Leads
              </a>

              <a
                href="/admin/appointments"
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activePage === "appointments"
                    ? "bg-black text-white"
                    : "border border-gray-300 bg-white text-black hover:bg-gray-100"
                }`}>
                Appointments
              </a>

              <a
                href="/admin/conversations"
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activePage === "conversations"
                    ? "bg-black text-white"
                    : "border border-gray-300 bg-white text-black hover:bg-gray-100"
                }`}>
                Conversations
              </a>

              <a
                href="/admin/settings"
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activePage === "settings"
                    ? "bg-black text-white"
                    : "border border-gray-300 bg-white text-black hover:bg-gray-100"
                }`}>
                Settings
              </a>
            </div>
          </div>

          <AdminLogoutButton />
        </div>

        {children}
      </div>
    </main>
  );
}
