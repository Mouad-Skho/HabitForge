import type { CheckInStatus, HabitStatus } from "../types";

const checkInStyles: Record<CheckInStatus, { label: string; className: string }> = {
  FULL_COMPLETED: { label: "Complet", className: "bg-emerald-100 text-emerald-700" },
  STARTER_COMPLETED: { label: "Starter", className: "bg-teal-100 text-teal-700" },
  MISSED: { label: "Manqué", className: "bg-rose-100 text-rose-700" },
  SKIPPED: { label: "Passé", className: "bg-amber-100 text-amber-700" },
  SCHEDULED_OFF: { label: "Repos", className: "bg-slate-100 text-slate-600" },
};

export function CheckInBadge({ status }: { status: CheckInStatus | null }) {
  if (!status) {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        À faire
      </span>
    );
  }
  const style = checkInStyles[status];
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style.className}`}>
      {style.label}
    </span>
  );
}

const habitStyles: Record<HabitStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-indigo-100 text-indigo-700" },
  PAUSED: { label: "En pause", className: "bg-amber-100 text-amber-700" },
  ARCHIVED: { label: "Archivée", className: "bg-slate-100 text-slate-600" },
};

export function HabitStatusBadge({ status }: { status: HabitStatus }) {
  const style = habitStyles[status];
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style.className}`}>
      {style.label}
    </span>
  );
}
