import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "default" | "accent" | "success" | "warning" | "outline";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-muted text-foreground border border-transparent",
  accent: "bg-accent text-accent-foreground border border-primary/20",
  success:
    "bg-emerald-500/15 text-emerald-800 border border-emerald-500/25 dark:text-emerald-300",
  warning:
    "bg-amber-500/15 text-amber-800 border border-amber-500/25 dark:text-amber-300",
  outline: "border border-border text-muted-foreground bg-transparent",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
