/**
 * Renders the brand name with "AI" called out in the accent color.
 * Sora (like most geometric sans fonts) draws capital "I" and lowercase
 * "l" almost identically, so a plain "AIrila" reads as "Alrila" — this
 * keeps the wordplay legible everywhere the logo is displayed.
 */
export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      <span className="text-violet-strong">AI</span>rila
    </span>
  );
}
