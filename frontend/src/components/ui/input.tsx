import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-foreground shadow-[0_1px_0_rgba(255,255,255,0.02)_inset] transition-colors placeholder:text-muted-foreground/70 hover:border-foreground/15 focus-visible:border-lime/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
