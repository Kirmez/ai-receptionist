import Reveal from "./Reveal";

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  id,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "center" | "left";
  id?: string;
}) {
  const isCenter = align === "center";

  return (
    <Reveal
      className={`mx-auto max-w-2xl ${isCenter ? "text-center" : "text-left"}`}
    >
      {eyebrow && (
        <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet-soft/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-violet-strong">
          <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3" aria-hidden>
            <path
              d="M10 2l1.7 4.3L16 8l-4.3 1.7L10 14l-1.7-4.3L4 8l4.3-1.7z"
              fill="currentColor"
            />
          </svg>
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className="font-display text-3xl leading-tight tracking-tight text-charcoal sm:text-4xl"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-charcoal-soft sm:text-lg">
          {description}
        </p>
      )}
    </Reveal>
  );
}
