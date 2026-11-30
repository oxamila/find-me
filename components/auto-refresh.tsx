"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Silently re-fetches the current route on an interval so the server-rendered
// chat thread picks up new messages without anyone hitting refresh. The App
// Router refresh keeps the client tree alive (a half-typed message survives),
// and the timer pauses while the tab is hidden so background tabs do no work.
export default function AutoRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(tick, intervalMs);
    return () => clearInterval(timer);
  }, [router, intervalMs]);

  return null;
}
