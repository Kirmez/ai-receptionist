export function AiMark({
  className = "h-8 w-8 rounded-xl",
}: {
  className?: string;
}) {
  return (
    <span
      className={`ai-gradient-border inline-flex shrink-0 items-center justify-center text-ivory ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 20 20" fill="none" className="h-[55%] w-[55%]">
        <path
          d="M10 2.5l1.7 4.2L16 8.4l-4.3 1.7L10 14.3l-1.7-4.2L4 8.4l4.3-1.7z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export function LivePulseDot({ className = "" }: { className?: string }) {
  return (
    <span className={`relative flex h-2.5 w-2.5 ${className}`}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-strong/60" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet-strong" />
    </span>
  );
}
