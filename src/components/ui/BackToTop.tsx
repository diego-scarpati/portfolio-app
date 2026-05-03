"use client";

import { useEffect, useState } from "react";
import { getScrollRoot, getScrollTop, scrollToTop } from "@/lib/scrollRoot";

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = getScrollRoot();
    const onScroll = () => setVisible(getScrollTop(target) > 400);

    onScroll();

    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      onClick={() => scrollToTop(getScrollRoot())}
      aria-label="Back to top"
      className="fixed bottom-6 right-6 z-40 md:hidden p-3 rounded-full bg-[var(--accent)] text-[var(--accent-text)] shadow-lg hover:bg-[var(--accent-hover)] transition-colors"
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="18 15 12 9 6 15" />
      </svg>
    </button>
  );
}
