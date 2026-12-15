import { Badge } from "@/components/ui/badge";
import type { CheckInStatus, HabitStatus } from "../types";

const checkInStyles: Record<CheckInStatus, { label: string; className: string }> = {
  FULL_COMPLETED: {
    label: "Complete",
    className: "border-primary/20 bg-primary/10 text-primary",
  },
  STARTER_COMPLETED: {
    label: "Starter",
    className: "border-sky-600/20 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:text-sky-300",
  },
  MISSED: {
    label: "Missed",
    className: "border-destructive/20 bg-destructive/10 text-destructive",
  },
  SKIPPED: {
    label: "Skipped",
    className: "border-highlight/20 bg-highlight/10 text-highlight",
  },
  SCHEDULED_OFF: {
    label: "Rest",
    className: "border-border bg-secondary text-muted-foreground",
  },
};

export function CheckInBadge({ status }: { status: CheckInStatus | null }) {
  if (!status) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        To do
      </Badge>
    );
  }
  const style = checkInStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}

const habitStyles: Record<HabitStatus, { label: string; className: string }> = {
  ACTIVE: {
    label: "Active",
    className: "border-primary/20 bg-primary/10 text-primary",
  },
  PAUSED: {
    label: "Paused",
    className: "border-highlight/20 bg-highlight/10 text-highlight",
  },
  ARCHIVED: {
    label: "Archived",
    className: "border-border bg-secondary text-muted-foreground",
  },
};

export function HabitStatusBadge({ status }: { status: HabitStatus }) {
  const style = habitStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}
