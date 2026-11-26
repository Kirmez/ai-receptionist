import { redirect } from "next/navigation";
import AdminLayout from "@/components/AdminLayout";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import ConversationStatusSelect from "@/components/ConversationStatusSelect";
import TakeoverPanel from "@/components/TakeoverPanel";
import MessagePhoto from "@/components/MessagePhoto";
import NeedsHumanBadge from "@/components/NeedsHumanBadge";
import MarkResolvedButton from "@/components/MarkResolvedButton";
import {
  formatPhone,
  resolveContactDisplay,
  resolveContactPhone,
} from "@/lib/contactIdentity";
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
        needs_human,
        needs_human_reason,
        needs_human_since,
        contact_name,
        contact_phone,
        contact_username,
        created_at,
        updated_at,
        leads (
          id,
          name,
          phone,
          service,
          instagram_username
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

  const contactSource = { ...conversation, lead };
  const contact = resolveContactDisplay(contactSource, {
    websiteVisitor: t.conversations.websiteVisitor,
    instagramUser: t.conversations.instagramUser,
  });
  const phoneLabel = formatPhone(resolveContactPhone(contactSource));
  const channelDescription = t.conversationDetail.channelDescription(
    t.channels[channelDictKey(conversation.channel)],
  );

  return (
    <AdminLayout
      title={contact.primary}
      description={
        contact.secondary ? `${contact.secondary} · ${channelDescription}` : channelDescription
      }
      activePage="conversations"
      locale={business.uiLanguage}>
      {conversation.needs_human && (
        <div
          role="status"
          className="mb-4 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <NeedsHumanBadge
              reason={conversation.needs_human_reason}
              since={conversation.needs_human_since}
              t={t}
            />
            {conversation.needs_human_reason &&
              conversation.needs_human_reason in t.needsHuman.bannerHelp && (
                <p>
                  {
                    t.needsHuman.bannerHelp[
                      conversation.needs_human_reason as keyof typeof t.needsHuman.bannerHelp
                    ]
                  }
                </p>
              )}
          </div>
          <MarkResolvedButton conversationId={conversation.id} />
        </div>
      )}

      <TakeoverPanel
        conversationId={conversation.id}
        initialAiEnabled={conversation.ai_enabled ?? true}
      />

      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-white px-3 py-1">
          {t.conversationDetail.phoneLabel}: {phoneLabel || "-"}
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
