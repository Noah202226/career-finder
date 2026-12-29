import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({
  className,
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground",
        interactive &&
          "transition-colors duration-150 motion-reduce:transition-none hover:border-primary/40",
        className,
      )}
      {...props}
    />
  );
}
