/** One chat message. Shared by the dashboard preview and the real demo
 * widget, so both look the same. */
export default function ChatBubble({
  from,
  children,
}: {
  from: "patient" | "assistant";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5 text-sm leading-snug ${
        from === "patient"
          ? "ml-auto rounded-br-md bg-violet-strong text-white"
          : "mr-auto rounded-bl-md border border-charcoal/10 bg-white text-charcoal"
      }`}
    >
      {children}
    </div>
  );
}
