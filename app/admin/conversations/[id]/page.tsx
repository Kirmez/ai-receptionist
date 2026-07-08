import { redirect } from "next/navigation";
import AdminLayout from "@/components/AdminLayout";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import ConversationStatusSelect from "@/components/ConversationStatusSelect";
import TakeoverPanel from "@/components/TakeoverPanel";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function ConversationDetailPage({ params }: PageProps) {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const { id } = await params;

  const { data: conversation, error: conversationError } = await supabaseAdmin
    .from("conversations")
    .select(
      `
        id,
        channel,
        status,
        visitor_id,
        ai_enabled,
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
    .eq("id", id)
    .eq("business_id", business.businessId)
    .single();

  const { data: messages, error: messagesError } = await supabaseAdmin
    .from("conversation_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (conversationError || !conversation || messagesError) {
    return (
      <AdminLayout
        title="Conversation"
        description="Conversation details."
        activePage="conversations">
        <p className="text-red-600">Could not load conversation.</p>
      </AdminLayout>
    );
  }

  const lead = Array.isArray(conversation.leads)
    ? conversation.leads[0]
    : conversation.leads;

  return (
    <AdminLayout
      title={lead?.name || "Anonymous conversation"}
      description={`${conversation.channel} conversation`}
      activePage="conversations">
      <TakeoverPanel
        conversationId={conversation.id}
        initialAiEnabled={conversation.ai_enabled ?? true}
      />

      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-white px-3 py-1">
          Phone: {lead?.phone || "-"}
        </span>

        <span className="rounded-full bg-white px-3 py-1">
          Service: {lead?.service || "-"}
        </span>

        <ConversationStatusSelect
          conversationId={conversation.id}
          currentStatus={conversation.status || "open"}
        />
      </div>

      <div className="max-w-3xl space-y-3 rounded-2xl border border-gray-200 bg-white p-6">
        {messages?.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                message.role === "user"
                  ? "bg-black text-white"
                  : "bg-gray-100 text-black"
              }`}>
              <p>{message.content}</p>

              <p className="mt-2 text-[11px] opacity-60">
                {new Date(message.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        ))}

        {!messages?.length && (
          <p className="text-sm text-gray-500">No messages yet.</p>
        )}
      </div>
    </AdminLayout>
  );
}
