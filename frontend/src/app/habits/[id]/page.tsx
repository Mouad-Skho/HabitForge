import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Spinner } from "../../../components/Spinner";
import { CheckInBadge, HabitStatusBadge } from "../../../components/StatusBadge";
import { habitsApi } from "../../../lib/api";
import type { CheckInStatus } from "../../../types";

const preferredLabels: Record<string, string> = {
  MORNING: "Matin",
  AFTERNOON: "Après-midi",
  EVENING: "Soir",
};

export default function HabitDetailPage() {
  const { id } = useParams();
  const habitId = id ?? "";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reflectionNote, setReflectionNote] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["habit", habitId],
    queryFn: () => habitsApi.get(habitId),
    enabled: Boolean(habitId),
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["habit", habitId] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  const checkIn = useMutation({
    mutationFn: (status: CheckInStatus) =>
      habitsApi.checkIn(habitId, {
        status,
        ...(reflectionNote.trim() ? { reflectionNote: reflectionNote.trim() } : {}),
      }),
    onSuccess: () => {
      setReflectionNote("");
      refresh();
    },
  });

  const pause = useMutation({ mutationFn: () => habitsApi.pause(habitId), onSuccess: refresh });
  const resume = useMutation({ mutationFn: () => habitsApi.resume(habitId), onSuccess: refresh });
  const archive = useMutation({
    mutationFn: () => habitsApi.archive(habitId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate("/");
    },
  });

  if (isLoading) return <Spinner label="Chargement..." />;
  if (isError || !data) {
    return (
      <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
        Habitude introuvable.
      </p>
    );
  }

  const { habit, checkIns } = data;
  const canCheckIn = habit.status === "ACTIVE";

  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-slate-500 hover:text-indigo-600">
          ← Retour
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">{habit.title}</h1>
            <HabitStatusBadge status={habit.status} />
          </div>
          <p className="mt-1 max-w-2xl text-slate-600">{habit.goal}</p>
        </div>
        <Link
          to={`/habits/${habit.id}/edit`}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Modifier
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatBox label="Streak actuel" value={`🔥 ${habit.currentStreak} j`} />
        <StatBox label="Record" value={`${habit.bestStreak} j`} />
        <StatBox label="Total check-ins" value={habit.totalCheckIns} />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-700">Détails</h2>
        <dl className="mt-2 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
          <div>
            <dt className="text-slate-400">Fréquence</dt>
            <dd>
              {habit.frequency === "DAILY" ? "Tous les jours" : "Jours choisis"}{" "}
              {habit.frequency === "SELECTED_DAYS" && habit.scheduledDays.length > 0
                ? `(${habit.scheduledDays.map(dayName).join(", ")})`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Heure</dt>
            <dd>{habit.scheduledTime?.match(/\d{2}:\d{2}/)?.[0] ?? habit.scheduledTime}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Moment préféré</dt>
            <dd>{preferredLabels[habit.preferredTime] ?? habit.preferredTime}</dd>
          </div>
        </dl>
      </div>

      {canCheckIn ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-700">Check-in du jour</h2>
          <textarea
            rows={2}
            value={reflectionNote}
            onChange={(e) => setReflectionNote(e.target.value)}
            placeholder="Note de réflexion (optionnel)"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          {checkIn.isError ? (
            <p className="mt-2 text-sm text-rose-600">
              {checkIn.error?.message ?? "Le check-in a échoué."}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate("FULL_COMPLETED")}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Complété
            </button>
            <button
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate("STARTER_COMPLETED")}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
            >
              Starter (2 min)
            </button>
            <button
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate("SKIPPED")}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-50"
            >
              Passer
            </button>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-700">Historique</h2>
        {checkIns.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">Aucun check-in pour l'instant.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {checkIns.map((ci) => (
              <li key={ci.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-slate-600">
                  {new Date(ci.checkInDate).toLocaleDateString("fr-FR")}
                </span>
                <div className="flex items-center gap-3">
                  {ci.reflectionNote ? (
                    <span className="hidden max-w-xs truncate text-slate-400 sm:inline">
                      {ci.reflectionNote}
                    </span>
                  ) : null}
                  <CheckInBadge status={ci.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {habit.status === "ACTIVE" ? (
          <button
            disabled={pause.isPending}
            onClick={() => pause.mutate()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Mettre en pause
          </button>
        ) : null}
        {habit.status === "PAUSED" ? (
          <button
            disabled={resume.isPending}
            onClick={() => resume.mutate()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Reprendre
          </button>
        ) : null}
        {habit.status !== "ARCHIVED" ? (
          <button
            disabled={archive.isPending}
            onClick={() => archive.mutate()}
            className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            Archiver
          </button>
        ) : null}
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-800">{value}</p>
    </div>
  );
}

function dayName(day: number): string {
  return ["", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][day] ?? "";
}
