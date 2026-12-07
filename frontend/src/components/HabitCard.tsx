import { Link } from "react-router-dom";
import type { CheckInStatus, HabitToday } from "../types";
import { CheckInBadge } from "./StatusBadge";

interface Props {
  habit: HabitToday;
  busy: boolean;
  onCheckIn: (status: CheckInStatus) => void;
}

export function HabitCard({ habit, busy, onCheckIn }: Props) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/habits/${habit.id}`}
            className="block truncate text-base font-semibold text-slate-800 hover:text-indigo-600"
          >
            {habit.title}
          </Link>
          <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{habit.goal}</p>
        </div>
        <CheckInBadge status={habit.todayStatus} />
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm">
        <span className="inline-flex items-center gap-1 font-medium text-orange-600">
          🔥 {habit.currentStreak} j
        </span>
        <span className="text-slate-400">record {habit.bestStreak}</span>
      </div>

      <div className="mt-auto pt-4">
        {habit.canCheckIn ? (
          <div className="flex flex-wrap gap-2">
            <button
              disabled={busy}
              onClick={() => onCheckIn("FULL_COMPLETED")}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Complété
            </button>
            <button
              disabled={busy}
              onClick={() => onCheckIn("STARTER_COMPLETED")}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
            >
              Starter (2 min)
            </button>
            <button
              disabled={busy}
              onClick={() => onCheckIn("SKIPPED")}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-50"
            >
              Passer
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-400">Check-in enregistré pour aujourd'hui.</p>
        )}
      </div>
    </div>
  );
}
