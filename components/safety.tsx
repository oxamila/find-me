"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";

const SEEN_KEY = "found-it-safety-seen";

const TIPS = [
  "Found It never asks for money — no deposits, delivery fees or top-ups.",
  "Keep chatting inside the app so an admin can review the conversation.",
  "Meet in a busy campus place: the library, the canteen or the main hall.",
  "Something feels off? Report the listing or claim and an admin will review it.",
];

// Bottom-right shield button that opens on the first item page of a browser
// session (once) and stays available afterwards — replaces the old banner that
// sat above every report and pushed the content down.
export default function SafetyButton() {
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
      // Flag is written when the card really opens, not when the timer is
      // scheduled: Strict Mode mounts, cleans up (clearing the timer) and
      // mounts again, so setting it early would suppress the second attempt
      // and the tips would never show.
      const timer = window.setTimeout(() => {
        localStorage.setItem(SEEN_KEY, "1");
        setOpen(true);
      }, 600);
      return () => window.clearTimeout(timer);
    } catch {
      return; // storage blocked (private mode) — the button still works
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const closeOnOutside = (event: MouseEvent) => {
    if (
      cardRef.current?.contains(event.target as Node) ||
      buttonRef.current?.contains(event.target as Node)
    ) {
      return;
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, [open]);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          ref={cardRef}
          role="dialog"
          aria-label="Safety reminders"
          className="w-[min(21rem,calc(100vw-2.5rem))] rounded-xl border border-zinc-200/80 bg-white p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900">
                <ShieldCheck className="h-4 w-4 text-white" />
              </span>
              <p className="text-sm font-semibold text-zinc-900">
                Stay safe on Found It
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close safety tips"
              className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <ul className="mt-3 space-y-2">
            {TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-2 text-xs leading-5 text-zinc-600">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-400" />
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Hide safety tips" : "Show safety tips"}
        aria-expanded={open}
        className={`flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-all ${
          open
            ? "border-zinc-900 bg-zinc-900 text-white"
            : "border-zinc-200/80 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-900"
        }`}
      >
        <ShieldCheck className="h-5 w-5" />
      </button>
    </div>
  );
}
