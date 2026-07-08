import Image from "next/image";

/**
 * Wraps a local /public/images placeholder so real clinic photography can
 * later replace the `src` without touching layout or markup elsewhere.
 */
export default function PlaceholderPhoto({
  src,
  alt,
  className = "",
  priority = false,
  sizes = "(min-width: 1024px) 480px, 90vw",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-[28px] border border-white/60 bg-ivory-soft shadow-[0_30px_60px_-25px_rgba(34,29,26,0.35)] ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
    </div>
  );
}
