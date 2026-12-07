import { IconLoader2 } from "@tabler/icons-react";

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
      <IconLoader2 size={18} className="animate-spin" />
      {label ? <span>{label}</span> : null}
    </div>
  );
}
