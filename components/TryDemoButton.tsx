"use client";

export default function TryDemoButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  function focusWidget() {
    const widget = document.getElementById("chat-widget");
    const input = document.getElementById("chat-input");

    widget?.scrollIntoView({ behavior: "smooth", block: "end" });
    widget?.classList.add("ring-4", "ring-black");

    window.setTimeout(() => {
      widget?.classList.remove("ring-4", "ring-black");
    }, 1500);

    input?.focus();
  }

  function handleClick() {
    const bubble = document.getElementById("chat-widget-bubble");

    if (bubble) {
      bubble.click();
      window.requestAnimationFrame(focusWidget);
      return;
    }

    focusWidget();
  }

  return (
    <button type="button" onClick={handleClick} className={className}>
      {children}
    </button>
  );
}
