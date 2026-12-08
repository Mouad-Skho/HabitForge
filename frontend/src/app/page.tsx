import { Flame, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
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
      <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        Impossible de charger le tableau de bord.
      </div>
    );
  }

  const completion =
    data.totalHabits > 0 ? Math.round((data.todayCompleted / data.totalHabits) * 100) : 0;
  const nudgeData = nudgeQuery.data?.nudge ?? null;
  const nudgeStats = nudgeData?.stats ?? {};
  const weeklyCompleted = nudgeStats.completedCheckIns ?? 0;
  const weeklyMissed = nudgeStats.missedCheckIns ?? 0;
  const weeklyTracked = weeklyCompleted + weeklyMissed;
  const weeklyPct = weeklyTracked > 0 ? Math.round((weeklyCompleted / weeklyTracked) * 100) : 0;

  const firstName = user?.name?.split(" ")[0] ?? "toi";
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-10 animate-fade-up">
      {/* Hero */}
      <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-lime shadow-[0_0_12px_rgba(198,242,78,0.8)]" />
            <span className="capitalize">{dateLabel}</span>
          </div>
          <h1 className="mt-3 text-balance text-4xl leading-[1.02] sm:text-5xl">
            {greeting()}, <span className="italic text-lime">{firstName}.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {data.todayPending > 0
              ? `${data.todayPending} habitude(s) t'attendent aujourd'hui. Un petit pas suffit pour garder l'élan.`
              : "Tout est validé pour aujourd'hui. Savoure l'élan et reviens demain."}
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link to="/habits/new">
            <Plus size={16} /> Nouvelle habitude
          </Link>
        </Button>
      </section>

      {/* Overview */}
      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                Progression du jour
              </p>
              <CardTitle className="mt-1.5 font-display text-2xl font-normal">Aujourd&apos;hui</CardTitle>
            </div>
            <Badge className="border-lime/25 bg-lime/10 text-lime">{completion}%</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <ProgressRing value={completion} size={150}>
                <div className="text-center">
                  <p className="font-display text-4xl leading-none tabular-nums">
                    {completion}
                    <span className="text-lg text-muted-foreground">%</span>
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    complété
                  </p>
                </div>
              </ProgressRing>

              <div className="w-full flex-1 space-y-3">
                <MetricRow label="Faites" value={data.todayCompleted} highlight />
                <div className="h-px bg-border/70" />
                <MetricRow label="En attente" value={data.todayPending} />
                <div className="h-px bg-border/70" />
                <MetricRow label="Total" value={data.totalHabits} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal">
                <Sparkles size={18} className="text-lime" /> Bilan de la semaine
              </CardTitle>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Coach IA
                {nudgeData
                  ? ` · semaine du ${new Intl.DateTimeFormat("fr-FR", {
                      day: "numeric",
                      month: "long",
                    }).format(new Date(`${nudgeData.weekStart}T00:00:00`))}`
                  : ""}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => nudge.mutate()}
              disabled={nudge.isPending || nudgeQuery.isLoading}
            >
              <RefreshCw size={14} className={nudge.isPending ? "animate-spin" : ""} />
              {nudgeData ? "Régénérer" : "Générer"}
            </Button>
          </CardHeader>
          <CardContent>
            {nudge.isPending ? (
              <Spinner label="Le coach analyse ta semaine..." />
            ) : nudgeData ? (
              <div className="space-y-5">
                {weeklyTracked > 0 ? (
                  <div className="rounded-xl border border-border/70 bg-surface-2/50 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Activité de la semaine</span>
                      <span className="tabular-nums text-foreground">{weeklyPct}%</span>
                    </div>
                    <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-lime transition-[width] duration-700 ease-out"
                        style={{ width: `${weeklyPct}%` }}
                      />
                      <div
                        className="h-full bg-destructive/60"
                        style={{ width: `${100 - weeklyPct}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-lime" />
                        <span className="tabular-nums text-foreground">{weeklyCompleted}</span>{" "}
                        complétés
                      </span>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-destructive/60" />
                        <span className="tabular-nums text-foreground">{weeklyMissed}</span> manqués
                      </span>
                    </div>
                  </div>
                ) : null}

                {nudgeData.highlights.length > 0 ? (
                  <ul className="space-y-2.5 text-sm">
                    {nudgeData.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lime" />
                        <span className="text-foreground/90">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {nudgeData.frictionPoints.length > 0 ? (
                  <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3.5 text-sm text-amber-200/90">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-amber-300/80">
                      Points de friction
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {nudgeData.frictionPoints.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {nudgeData.nextWeekActions.length > 0 ? (
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      Actions pour la semaine prochaine
                    </p>
                    <ol className="mt-2 space-y-1.5 text-sm">
                      {nudgeData.nextWeekActions.map((item, i) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-[11px] tabular-nums text-muted-foreground">
                            {i + 1}
                          </span>
                          <span className="text-foreground/90">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 bg-surface-2/40 p-5">
                <p className="text-sm text-muted-foreground">
                  Génère ton premier bilan : le coach IA analysera tes check-ins et te proposera des
                  actions concrètes pour la semaine.
                </p>
              </div>
            )}

            {nudge.isError ? (
              <p className="mt-3 text-sm text-destructive">
                {nudge.error?.message ?? "La génération du bilan a échoué."}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      {/* Stat strip */}
      <section className="grid grid-cols-3 divide-x divide-border/70 rounded-2xl border border-border/80 bg-card/50">
        <StatCell label="Habitudes" value={data.totalHabits} />
        <StatCell label="Meilleure série" value={`${data.bestCurrentStreak} j`} />
        <StatCell label="Régularité" value={`${completion}%`} />
      </section>

      {checkIn.isError ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {checkIn.error?.message ?? "Le check-in a échoué. Réessaie."}
        </div>
      ) : null}

      {/* Habits */}
      <section id="habits" className="scroll-mt-24">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
              Ton rituel
            </p>
            <h2 className="mt-1.5 text-3xl">Mes habitudes</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/habits/new">
              <Plus size={15} /> Ajouter
            </Link>
          </Button>
        </div>

        {data.habits.length === 0 ? (
          <Card className="border-dashed bg-card/40">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-lime/10 text-lime">
                <Flame size={22} />
              </span>
              <p className="font-display text-2xl">Aucune habitude pour l&apos;instant.</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Commence par une action de 2 minutes : c&apos;est suffisant pour créer
                l&apos;élan.
              </p>
              <Button asChild className="mt-2">
                <Link to="/habits/new">
                  <Plus size={16} /> Créer ma première habitude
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

function MetricRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={
          highlight
            ? "font-display text-xl tabular-nums text-lime"
            : "font-display text-xl tabular-nums text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="px-4 py-5 text-center sm:px-6">
      <p className="font-display text-2xl leading-none tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
