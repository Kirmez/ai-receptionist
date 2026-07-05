import { redirect } from "next/navigation";
import AdminLayout from "@/components/AdminLayout";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAdmin } from "@/lib/requireAdmin";

export const dynamic = "force-dynamic";

export default async function AdminConversationsPage() {
  const isAdmin = await requireAdmin();

  if (!isAdmin) {
    redirect("/admin/login");
  }

  const { data: conversations, error } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      id,
      channel,
      status,
      visitor_id,
      created_at,
      updated_at,
      leads (
        id,
        name,
        phone,
        service
      )
    `,
    )
    .eq("business_id", DEMO_BUSINESS_ID)
    .order("updated_at", { ascending: false });

  return (
    <AdminLayout
      title="Conversations"
      description="Website and future WhatsApp or Instagram conversations."
      activePage="conversations">
      {error ? (
        <p className="text-red-600">Could not load conversations.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="border-b px-4 py-3">Lead</th>
                <th className="border-b px-4 py-3">Phone</th>
                <th className="border-b px-4 py-3">Service</th>
                <th className="border-b px-4 py-3">Channel</th>
                <th className="border-b px-4 py-3">Status</th>
                <th className="border-b px-4 py-3">Updated</th>
                <th className="border-b px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {conversations?.map((conversation) => {
                const lead = Array.isArray(conversation.leads)
                  ? conversation.leads[0]
                  : conversation.leads;

                return (
                  <tr key={conversation.id} className="hover:bg-gray-50">
                    <td className="border-b px-4 py-3">
                      {lead?.name || "Anonymous"}
                    </td>
                    <td className="border-b px-4 py-3">{lead?.phone || "-"}</td>
                    <td className="border-b px-4 py-3">
                      {lead?.service || "-"}
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversation.channel}
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversation.status}
                    </td>
                    <td className="border-b px-4 py-3">
                      {new Date(conversation.updated_at).toLocaleString()}
                    </td>
                    <td className="border-b px-4 py-3">
                      <a
                        href={`/admin/conversations/${conversation.id}`}
                        className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium hover:bg-gray-100">
                        Open
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
