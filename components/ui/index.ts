// Plain class strings for the places a string is easier than a component.
// The button strings come from the same variants as <Button>, so everything
// that uses either one looks identical.
import { buttonVariants } from "./button";

export const card = "rounded-xl border border-zinc-200/80 bg-white p-5 shadow-xs";

export const label = "block text-sm font-medium text-zinc-700";

export const input =
  "mt-1 block w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900";

export const select =
  "mt-1 block w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900";

export const btnPrimary = buttonVariants({ variant: "default" });

export const btnSecondary = buttonVariants({ variant: "outline" });

export const btnDanger = buttonVariants({ variant: "danger" });

export const pageTitle = "text-2xl font-semibold tracking-tight text-zinc-950";

export const muted = "text-sm text-zinc-500";
