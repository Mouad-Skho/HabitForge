import { IconPlus, IconRefresh, IconSparkles } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { HabitCard } from "../components/HabitCard";
import { Spinner } from "../components/Spinner";
import { useAuth } from "../context/auth-context";
import { aiApi, dashboardApi, habitsApi } from "../lib/api";
import type { CheckInStatus } from "../types";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return "Bonne nuit";
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.summary,
  });

  const nudgeQuery = useQuery({
    queryKey: ["weekly-nudge"],
    queryFn: aiApi.latestNudge,
  });

  const checkIn = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CheckInStatus }) =>
      habitsApi.checkIn(id, { status }),
    onMutate: ({ id }) => setBusyId(id),
    onSettled: () => setBusyId(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-nudge"] });
    },
  });

  const nudge = useMutation({
    mutationFn: aiApi.weeklyNudge,
    onSuccess: (res) => {
      queryClient.setQueryData(["weekly-nudge"], res);
    },
  });

  if (isLoading) return <Spinner label="Chargement du tableau de bord..." />;
  if (isError || !data) {
    return (
      <div className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        Impossible de charger le tableau de bord.
      </div>
    );
  }

  const completion =
    data.totalHabits > 0 ? Math.round((data.todayCompleted / data.totalHabits) * 100) : 0;
  const nudgeData = nudgeQuery.data?.nudge ?? null;
  const firstName = user?.name?.split(" ")[0] ?? "toi";
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{dateLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold">
            {greeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.todayPending > 0
              ? `${data.todayPending} habitude(s) t'attendent aujourd'hui.`
              : "Tout est validé pour aujourd'hui. Continue comme ça !"}
          </p>
        </div>
        <Button asChild>
          <Link to="/habits/new">
            <IconPlus size={16} /> Nouvelle habitude
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Habitudes" value={data.totalHabits} />
        <StatCard label="Faites aujourd'hui" value={`${data.todayCompleted}/${data.totalHabits}`} />
        <StatCard label="Meilleure série" value={`${data.bestCurrentStreak} j`} />
        <StatCard label="Progression" value={`${completion}%`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Progression du jour</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-semibold">{completion}%</span>
              <span className="text-sm text-muted-foreground">
                {data.todayCompleted}/{data.totalHabits}
              </span>
            </div>
            <Progress value={completion} />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground">Faites</p>
                <p className="mt-1 text-lg font-semibold">{data.todayCompleted}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground">En attente</p>
                <p className="mt-1 text-lg font-semibold">{data.todayPending}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconSparkles size={16} /> Bilan de la semaine
              </CardTitle>
              <CardDescription>
                Coach IA
                {nudgeData
                  ? ` · semaine du ${new Intl.DateTimeFormat("fr-FR", {
                      day: "numeric",
                      month: "long",
                    }).format(new Date(`${nudgeData.weekStart}T00:00:00`))}`
                  : ""}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => nudge.mutate()}
              disabled={nudge.isPending || nudgeQuery.isLoading}
            >
              <IconRefresh size={14} className={nudge.isPending ? "animate-spin" : ""} />
              {nudgeData ? "Régénérer" : "Générer"}
            </Button>
          </CardHeader>
          <CardContent>
            {nudge.isPending ? (
              <Spinner label="Le coach analyse ta semaine..." />
            ) : nudgeData ? (
              <div className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {nudgeData.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {nudgeData.frictionPoints.length > 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-medium">Points de friction</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      {nudgeData.frictionPoints.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Actions pour la semaine prochaine
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                    {nudgeData.nextWeekActions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Génère ton premier bilan : le coach IA analysera tes check-ins et te proposera des
                actions concrètes.
              </p>
            )}

            {nudge.isError ? (
              <p className="mt-3 text-sm text-destructive">
                {nudge.error?.message ?? "La génération du bilan a échoué."}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {checkIn.isError ? (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {checkIn.error?.message ?? "Le check-in a échoué. Réessaie."}
        </div>
      ) : null}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Mes habitudes</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/habits/new">+ Ajouter</Link>
          </Button>
        </div>

        {data.habits.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
              <p className="font-medium">Aucune habitude pour l&apos;instant.</p>
              <p className="text-sm text-muted-foreground">
                Commence par une action de 2 minutes : c&apos;est suffisant pour créer l&apos;élan.
              </p>
              <Button asChild className="mt-2">
                <Link to="/habits/new">
                  <IconPlus size={16} /> Créer ma première habitude
                </Link>
              </Button>
            </CardContent>
          </Card>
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
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
