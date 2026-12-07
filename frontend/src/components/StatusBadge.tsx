import { Badge } from "@/components/ui/badge";
import type { CheckInStatus, HabitStatus } from "../types";

const checkInStyles: Record<CheckInStatus, { label: string; className: string }> = {
  FULL_COMPLETED: {
    label: "Complet",
    className: "border-transparent bg-emerald-100 text-emerald-700",
  },
  STARTER_COMPLETED: {
    label: "Starter",
    className: "border-transparent bg-teal-100 text-teal-700",
  },
  MISSED: {
    label: "Manqué",
    className: "border-transparent bg-red-100 text-red-700",
  },
  SKIPPED: {
    label: "Passé",
    className: "border-transparent bg-amber-100 text-amber-700",
  },
  SCHEDULED_OFF: {
    label: "Repos",
    className: "border-transparent bg-muted text-muted-foreground",
  },
};

export function CheckInBadge({ status }: { status: CheckInStatus | null }) {
  if (!status) {
    return <Badge variant="secondary">À faire</Badge>;
  }
  const style = checkInStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}

const habitStyles: Record<HabitStatus, { label: string; className: string }> = {
  ACTIVE: {
    label: "Active",
    className: "border-transparent bg-blue-100 text-blue-700",
  },
  PAUSED: {
    label: "En pause",
    className: "border-transparent bg-amber-100 text-amber-700",
  },
  ARCHIVED: {
    label: "Archivée",
    className: "border-transparent bg-muted text-muted-foreground",
  },
};

export function HabitStatusBadge({ status }: { status: HabitStatus }) {
  const style = habitStyles[status];
  return <Badge className={style.className}>{style.label}</Badge>;
}
