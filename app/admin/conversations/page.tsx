import { redirect } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { es as esLocale } from "date-fns/locale";
import AdminLayout from "@/components/AdminLayout";
import NeedsHumanBadge from "@/components/NeedsHumanBadge";
import ChannelIcon from "@/components/ChannelIcon";
import {
  formatPhone,
  matchesContactSearch,
  resolveContactDisplay,
  resolveContactPhone,
} from "@/lib/contactIdentity";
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

type AdminConversationsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function AdminConversationsPage({
  searchParams,
}: AdminConversationsPageProps) {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const t = getDictionary(business.uiLanguage);
  const dateFnsLocale = business.uiLanguage === "es" ? esLocale : undefined;
  const params = await searchParams;
  const onlyNeedsHuman = params.filter === "needs_human";
  const searchQuery = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  let conversationsQuery = supabaseAdmin
    .from("conversations")
    .select(
      `
      id,
      channel,
      status,
      visitor_id,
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
    .eq("business_id", business.businessId);

  if (onlyNeedsHuman) {
    conversationsQuery = conversationsQuery.eq("needs_human", true);
  }

  const { data: conversations, error } = await conversationsQuery.order(
    "updated_at",
    { ascending: false },
  );

  // For the filter tab's count, independent of which filter is showing.
  const { count: needsHumanCount } = await supabaseAdmin
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("business_id", business.businessId)
    .eq("needs_human", true);

  const conversationIds = (conversations || []).map((c) => c.id);

  // conversations.updated_at only reflects changes to the conversation row
  // itself (status/takeover toggles) — not new messages — so the "last
  // message" shown on each card comes from conversation_messages directly.
  const lastMessageByConversation = new Map<
    string,
    { content: string; created_at: string }
  >();

  if (conversationIds.length > 0) {
    // TODO: this loads every message of every listed conversation just to
    // show the last one. Fetch only the latest message per conversation (e.g.
    // a database view or function), and paginate the conversations.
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

      const contactSource = { ...conversation, lead };

      return {
        ...conversation,
        lead,
        lastMessage,
        lastActivityAt: lastMessage?.created_at || conversation.updated_at,
        contact: resolveContactDisplay(contactSource, {
          websiteVisitor: t.conversations.websiteVisitor,
    instagramUser: t.conversations.instagramUser,
        }),
        phoneLabel: formatPhone(resolveContactPhone(contactSource)),
      };
    })
    // Search by name, phone (any spacing) or @username. Done on the
    // already business-scoped rows, so it can never reach another
    // business's conversations.
    .filter((conversation) => matchesContactSearch(conversation.contact, searchQuery))
    // Chats waiting for a person first (longest-waiting at the top), then
    // everything else by most recent activity.
    .sort((a, b) => {
      if (a.needs_human !== b.needs_human) return a.needs_human ? -1 : 1;
      if (a.needs_human && b.needs_human) {
        return (
          new Date(a.needs_human_since || 0).getTime() -
          new Date(b.needs_human_since || 0).getTime()
        );
      }
      return (
        new Date(b.lastActivityAt).getTime() -
        new Date(a.lastActivityAt).getTime()
      );
    });

  const badgeFor = (conversation: (typeof rows)[number]) =>
    conversation.needs_human ? (
      <NeedsHumanBadge
        reason={conversation.needs_human_reason}
        since={conversation.needs_human_since}
        t={t}
      />
    ) : null;

  const filterTab = (active: boolean, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-pine text-white"
          : "border border-pine/15 bg-white text-pine hover:bg-pine-soft"
      }`}>
      {label}
    </Link>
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
          <form
            method="get"
            action="/admin/conversations"
            role="search"
            className="mb-3 flex gap-2">
            {onlyNeedsHuman && <input type="hidden" name="filter" value="needs_human" />}
            <input
              type="search"
              name="q"
              defaultValue={searchQuery}
              placeholder={t.conversations.searchPlaceholder}
              aria-label={t.conversations.searchPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-pine/15 bg-white px-3 py-2 text-sm outline-none focus:border-pine"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-pine px-4 py-2 text-sm font-medium text-white">
              {t.conversations.searchButton}
            </button>
            {searchQuery && (
              <Link
                href={onlyNeedsHuman ? "/admin/conversations?filter=needs_human" : "/admin/conversations"}
                className="shrink-0 self-center text-sm text-pine/60 underline">
                {t.conversations.clearSearch}
              </Link>
            )}
          </form>

          <div className="mb-4 flex flex-wrap gap-2">
            {filterTab(
              !onlyNeedsHuman,
              searchQuery ? `/admin/conversations?q=${encodeURIComponent(searchQuery)}` : "/admin/conversations",
              t.needsHuman.filterAll,
            )}
            {filterTab(
              onlyNeedsHuman,
              `/admin/conversations?filter=needs_human${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`,
              t.needsHuman.filterNeedsHuman(needsHumanCount ?? 0),
            )}
          </div>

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
                      <div className="flex items-start gap-2">
                        <ChannelIcon
                          channel={conversation.channel}
                          label={t.channels[channelDictKey(conversation.channel)]}
                          className="mt-0.5 h-4 w-4"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{conversation.contact.primary}</span>
                            {badgeFor(conversation)}
                          </div>
                          {conversation.contact.secondary && (
                            <p className="text-xs text-pine/55">{conversation.contact.secondary}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="border-b px-4 py-3">
                      {conversation.phoneLabel || "-"}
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
                  <div className="flex min-w-0 items-start gap-2">
                    <ChannelIcon
                      channel={conversation.channel}
                      label={t.channels[channelDictKey(conversation.channel)]}
                      className="mt-0.5 h-4 w-4"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{conversation.contact.primary}</p>
                      {conversation.contact.secondary && (
                        <p className="truncate text-sm text-pine/60">{conversation.contact.secondary}</p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${channelBadgeClass(
                      conversation.channel,
                    )}`}>
                    {t.channels[channelDictKey(conversation.channel)]}
                  </span>
                </div>

                {conversation.needs_human && (
                  <div className="mt-2">{badgeFor(conversation)}</div>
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
            <p className="mt-6 text-pine/60">
              {searchQuery
                ? t.conversations.noSearchResults(searchQuery)
                : onlyNeedsHuman
                  ? t.needsHuman.emptyFiltered
                  : t.conversations.empty}
            </p>
          )}
        </>
      )}
    </AdminLayout>
  );
}
