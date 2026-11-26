import { redirect } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { es as esLocale } from "date-fns/locale";
import AdminLayout from "@/components/AdminLayout";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { channelBadgeClass, channelDictKey } from "@/lib/channelBadge";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function conversationStatusLabel(status: string, t: Dictionary): string {
  return (
    t.conversationStatus[status as keyof Dictionary["conversationStatus"]] ||
    status
  );
}

export default async function AdminConversationsPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const t = getDictionary(business.uiLanguage);
  const dateFnsLocale = business.uiLanguage === "es" ? esLocale : undefined;

  const { data: conversations, error } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      id,
      channel,
      status,
      visitor_id,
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
    .eq("business_id", business.businessId)
    .order("updated_at", { ascending: false });

  const conversationIds = (conversations || []).map((c) => c.id);

  // conversations.updated_at only reflects changes to the conversation row
  // itself (status/takeover toggles) — not new messages — so the "last
  // message" shown on each card comes from conversation_messages directly.
  const lastMessageByConversation = new Map<
    string,
    { content: string; created_at: string }
  >();

  if (conversationIds.length > 0) {
    const { data: recentMessages } = await supabaseAdmin
      .from("conversation_messages")
      .select("conversation_id, content, created_at")
      .in("conversation_id", conversationIds)
      .order("created_at", { ascending: false });

    for (const message of recentMessages || []) {
      if (!lastMessageByConversation.has(message.conversation_id)) {
        lastMessageByConversation.set(message.conversation_id, message);
      }
    }
  }

  const rows = (conversations || [])
    .map((conversation) => {
      const lead = Array.isArray(conversation.leads)
        ? conversation.leads[0]
        : conversation.leads;
      const lastMessage = lastMessageByConversation.get(conversation.id);

      return {
        ...conversation,
        lead,
        lastMessage,
        lastActivityAt: lastMessage?.created_at || conversation.updated_at,
      };
    })
    // Photos waiting for a human first, then most recent activity.
    .sort(
      (a, b) =>
        Number(Boolean(b.pending_photo_review_at)) -
          Number(Boolean(a.pending_photo_review_at)) ||
        new Date(b.lastActivityAt).getTime() -
          new Date(a.lastActivityAt).getTime(),
    );

  const pendingBadge = (
    <span className="inline-flex shrink-0 items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
      {t.conversations.pendingReview}
    </span>
  );

  return (
    <AdminLayout
      title={t.conversations.title}
      description={t.conversations.description}
      activePage="conversations"
      locale={business.uiLanguage}>
      {error ? (
        <p className="text-red-600">{t.conversations.loadError}</p>
      ) : (
        <>
          {/* Desktop: table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-pine/10 bg-white md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-pine-soft">
                <tr>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.lead}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.phone}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.service}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.channel}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.status}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.lastActivity}
                  </th>
                  <th className="border-b px-4 py-3">
                    {t.conversations.columns.action}
                  </th>
                </tr>
              </thead>

              <tbody>
                {rows.map((conversation) => (
                  <tr key={conversation.id} className="hover:bg-pine-soft/40">
                    <td className="border-b px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>
                          {conversation.lead?.name || t.conversations.newVisitor}
                        </span>
                        {conversation.pending_photo_review_at && pendingBadge}
                      </div>
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversation.lead?.phone || "-"}
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversation.lead?.service || "-"}
                    </td>
                    <td className="border-b px-4 py-3">
                      {t.channels[channelDictKey(conversation.channel)]}
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversationStatusLabel(conversation.status, t)}
                    </td>
                    <td className="border-b px-4 py-3">
                      {new Date(conversation.lastActivityAt).toLocaleString()}
                    </td>
                    <td className="border-b px-4 py-3">
                      <Link
                        href={`/admin/conversations/${conversation.id}`}
                        className="rounded-lg border border-pine/15 px-3 py-1 text-xs font-medium hover:bg-pine-soft">
                        {t.conversations.open}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: card list */}
          <div className="space-y-3 md:hidden">
            {rows.map((conversation) => (
              <Link
                key={conversation.id}
                href={`/admin/conversations/${conversation.id}`}
                className="block rounded-2xl border border-pine/10 bg-white p-4 shadow-sm transition active:scale-[0.99]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {conversation.lead?.name || t.conversations.newVisitor}
                    </p>
                    {conversation.lead?.phone && (
                      <p className="truncate text-sm text-pine/60">
                        {conversation.lead.phone}
                      </p>
                    )}
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${channelBadgeClass(
                      conversation.channel,
                    )}`}>
                    {t.channels[channelDictKey(conversation.channel)]}
                  </span>
                </div>

                {conversation.pending_photo_review_at && (
                  <div className="mt-2">{pendingBadge}</div>
                )}

                <p className="mt-2 truncate text-sm text-pine/70">
                  {conversation.lastMessage
                    ? truncate(conversation.lastMessage.content, 70)
                    : t.conversations.noMessagesYet}
                </p>

                <div className="mt-2 flex items-center justify-between text-xs text-pine/45">
                  <span>{conversationStatusLabel(conversation.status, t)}</span>
                  <span>
                    {formatDistanceToNow(new Date(conversation.lastActivityAt), {
                      addSuffix: true,
                      locale: dateFnsLocale,
                    })}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {!rows.length && (
            <p className="mt-6 text-pine/60">{t.conversations.empty}</p>
          )}
        </>
      )}
    </AdminLayout>
  );
}
