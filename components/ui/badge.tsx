import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        secondary: "border-transparent bg-zinc-100 text-zinc-700",
        rose: "border-rose-200/60 bg-rose-50 text-rose-700",
        emerald: "border-emerald-200/60 bg-emerald-50 text-emerald-700",
        sky: "border-sky-200/60 bg-sky-50 text-sky-700",
        amber: "border-amber-200/60 bg-amber-50 text-amber-700",
        outline: "border-zinc-200 bg-white text-zinc-700",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
