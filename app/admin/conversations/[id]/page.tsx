import { redirect } from "next/navigation";
import AdminLayout from "@/components/AdminLayout";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import ConversationStatusSelect from "@/components/ConversationStatusSelect";
import TakeoverPanel from "@/components/TakeoverPanel";
import MessagePhoto from "@/components/MessagePhoto";
import { PHOTO_MESSAGE_PLACEHOLDER } from "@/lib/inboundMedia";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { channelDictKey } from "@/lib/channelBadge";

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

  const t = getDictionary(business.uiLanguage);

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
        pending_photo_review_at,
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

  // Only fetch messages once ownership of the conversation is confirmed —
  // `id` is a URL param, so querying by it alone (before knowing the
  // conversation actually belongs to this business) would fetch another
  // tenant's message content into memory even though it's discarded below.
  const { data: messages, error: messagesError } = conversation
    ? await supabaseAdmin
        .from("conversation_messages")
        .select("id, role, content, created_at, attachment_path, attachment_type")
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: true })
    : { data: null, error: null };

  if (conversationError || !conversation || messagesError) {
    return (
      <AdminLayout
        title={t.conversations.title}
        description={t.conversationDetail.couldNotLoad}
        activePage="conversations"
        locale={business.uiLanguage}>
        <p className="text-red-600">{t.conversationDetail.couldNotLoad}</p>
      </AdminLayout>
    );
  }

  const lead = Array.isArray(conversation.leads)
    ? conversation.leads[0]
    : conversation.leads;

  return (
    <AdminLayout
      title={lead?.name || t.conversationDetail.anonymous}
      description={t.conversationDetail.channelDescription(
        t.channels[channelDictKey(conversation.channel)],
      )}
      activePage="conversations"
      locale={business.uiLanguage}>
      {conversation.pending_photo_review_at && (
        <p className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t.conversationDetail.pendingReviewBanner}
        </p>
      )}

      <TakeoverPanel
        conversationId={conversation.id}
        initialAiEnabled={conversation.ai_enabled ?? true}
      />

      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-white px-3 py-1">
          {t.conversationDetail.phoneLabel}: {lead?.phone || "-"}
        </span>

        <span className="rounded-full bg-white px-3 py-1">
          {t.conversationDetail.serviceLabel}: {lead?.service || "-"}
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
              {message.attachment_type &&
                (message.attachment_path ? (
                  <MessagePhoto messageId={message.id} />
                ) : (
                  <p className="text-xs opacity-80">
                    {t.conversationDetail.photoUnavailable}
                  </p>
                ))}

              {/* A photo with no caption stores a placeholder as content
                  (content is NOT NULL) — don't repeat it under the image. */}
              {!(
                message.attachment_type &&
                message.content === PHOTO_MESSAGE_PLACEHOLDER
              ) && (
                <p className={message.attachment_type ? "mt-2" : undefined}>
                  {message.content}
                </p>
              )}

              <p className="mt-2 text-[11px] opacity-60">
                {new Date(message.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        ))}

        {!messages?.length && (
          <p className="text-sm text-gray-500">
            {t.conversationDetail.noMessagesYet}
          </p>
        )}
      </div>
    </AdminLayout>
  );
}
