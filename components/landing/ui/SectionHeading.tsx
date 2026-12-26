export default function SectionHeading({
  title,
  description,
  className = "",
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <h2 className="font-display text-3xl leading-tight tracking-tight text-charcoal sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-charcoal-soft sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}
