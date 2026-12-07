import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { HabitCard } from "../components/HabitCard";
import { Spinner } from "../components/Spinner";
import { dashboardApi, habitsApi } from "../lib/api";
import type { CheckInStatus } from "../types";

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.summary,
  });

  const checkIn = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CheckInStatus }) =>
      habitsApi.checkIn(id, { status }),
    onMutate: ({ id }) => setBusyId(id),
    onSettled: () => setBusyId(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  if (isLoading) return <Spinner label="Chargement du tableau de bord..." />;
  if (isError || !data) {
    return (
      <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
        Impossible de charger le tableau de bord.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Aujourd'hui</h1>
        <Link
          to="/habits/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Nouvelle habitude
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Habitudes" value={data.totalHabits} />
        <Stat label="Faites aujourd'hui" value={`${data.todayCompleted}/${data.totalHabits}`} />
        <Stat label="Meilleur streak" value={`🔥 ${data.bestCurrentStreak} j`} />
      </div>

      {checkIn.isError ? (
        <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {checkIn.error?.message ?? "Le check-in a échoué. Réessaie."}
        </p>
      ) : null}

      {data.habits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">Aucune habitude pour l'instant.</p>
          <Link
            to="/habits/new"
            className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Créer ma première habitude
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              busy={busyId === habit.id}
              onCheckIn={(status) => checkIn.mutate({ id: habit.id, status })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-800">{value}</p>
    </div>
  );
}
