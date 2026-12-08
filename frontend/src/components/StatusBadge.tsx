import { Badge } from "@/components/ui/badge";
import type { CheckInStatus, HabitStatus } from "../types";

const checkInStyles: Record<CheckInStatus, { label: string; className: string }> = {
  FULL_COMPLETED: {
    label: "Complet",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  STARTER_COMPLETED: {
    label: "Starter",
    className: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  },
  MISSED: {
    label: "Manqué",
    className: "border-red-400/25 bg-red-400/10 text-red-300",
  },
  SKIPPED: {
    label: "Passé",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  },
  SCHEDULED_OFF: {
    label: "Repos",
    className: "border-border bg-secondary text-muted-foreground",
  },
};

export function CheckInBadge({ status }: { status: CheckInStatus | null }) {
  if (!status) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        À faire
      </Badge>
    );
  }
  const style = checkInStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}

const habitStyles: Record<HabitStatus, { label: string; className: string }> = {
  ACTIVE: {
    label: "Active",
    className: "border-lime/25 bg-lime/10 text-lime",
  },
  PAUSED: {
    label: "En pause",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  },
  ARCHIVED: {
    label: "Archivée",
    className: "border-border bg-secondary text-muted-foreground",
  },
};

export function HabitStatusBadge({ status }: { status: HabitStatus }) {
  const style = habitStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}
