import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-xl border border-zinc-200/80 bg-white text-zinc-950 shadow-xs",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

export { Card };
