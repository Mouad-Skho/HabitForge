import {
  IconArchive,
  IconArrowLeft,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "../../../components/Spinner";
import { CheckInBadge, HabitStatusBadge } from "../../../components/StatusBadge";
import { aiApi, habitsApi } from "../../../lib/api";
import type { CheckInStatus, PreferredTime } from "../../../types";

const preferredLabels: Record<PreferredTime, string> = {
  MORNING: "Matin",
  AFTERNOON: "Après-midi",
  EVENING: "Soir",
};

const sourceLabels: Record<string, string> = {
  AI: "IA",
  TEMPLATE: "Modèle de secours",
  USER: "Personnalisée",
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

  const generate = useMutation({
    mutationFn: () => aiApi.starterAction(habitId),
    onSuccess: refresh,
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
      <div className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        Habitude introuvable.
      </div>
    );
  }

  const { habit, checkIns, starterAction } = data;
  const canCheckIn = habit.status === "ACTIVE";

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <IconArrowLeft size={16} /> Retour au tableau de bord
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{habit.title}</h1>
            <HabitStatusBadge status={habit.status} />
          </div>
          <p className="mt-1 max-w-2xl text-muted-foreground">{habit.goal}</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={`/habits/${habit.id}/edit`}>
            <IconPencil size={16} /> Modifier
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Série actuelle" value={`${habit.currentStreak} j`} />
        <StatCard label="Record" value={`${habit.bestStreak} j`} />
        <StatCard label="Check-ins" value={habit.totalCheckIns} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <IconSparkles size={16} /> Action de démarrage
                </CardTitle>
                <CardDescription>
                  2 minutes ·{" "}
                  {starterAction
                    ? sourceLabels[starterAction.source] ?? starterAction.source
                    : "coach IA"}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => generate.mutate()}
                disabled={generate.isPending}
              >
                <IconRefresh size={14} className={generate.isPending ? "animate-spin" : ""} />
                {starterAction ? "Régénérer" : "Générer"}
              </Button>
            </CardHeader>
            <CardContent>
              {generate.isPending ? (
                <Spinner label="Le coach prépare ton action..." />
              ) : starterAction ? (
                <div className="space-y-3">
                  <p className="text-base font-medium">{starterAction.actionText}</p>
                  {starterAction.explanation ? (
                    <p className="text-sm text-muted-foreground">{starterAction.explanation}</p>
                  ) : null}
                  {starterAction.nextStep ? (
                    <p className="rounded-lg border bg-muted/50 px-3 py-2 text-sm">
                      <span className="font-medium">Prochaine étape : </span>
                      {starterAction.nextStep}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune action générée. Clique sur « Générer » pour obtenir une micro-action de 2
                  minutes. Un modèle de secours prend le relais si l&apos;IA est indisponible.
                </p>
              )}
              {generate.isError ? (
                <p className="mt-3 text-sm text-destructive">
                  {generate.error?.message ?? "La génération a échoué."}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {canCheckIn ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Check-in du jour</CardTitle>
                <CardDescription>
                  Valide ton action dès qu&apos;elle est faite, même les jours de faible énergie.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  rows={2}
                  value={reflectionNote}
                  onChange={(e) => setReflectionNote(e.target.value)}
                  placeholder="Note de réflexion (optionnel)"
                />
                {checkIn.isError ? (
                  <p className="text-sm text-destructive">
                    {checkIn.error?.message ?? "Le check-in a échoué."}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="success"
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("FULL_COMPLETED")}
                  >
                    Complété
                  </Button>
                  <Button
                    size="sm"
                    variant="teal"
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("STARTER_COMPLETED")}
                  >
                    Starter 2 min
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("SKIPPED")}
                  >
                    Passer
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Historique récent</CardTitle>
            </CardHeader>
            <CardContent>
              {checkIns.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun check-in pour l&apos;instant.</p>
              ) : (
                <ul className="divide-y">
                  {checkIns.map((ci) => (
                    <li key={ci.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm">
                          {new Date(ci.checkInDate).toLocaleDateString("fr-FR", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                        {ci.reflectionNote ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {ci.reflectionNote}
                          </p>
                        ) : null}
                      </div>
                      <CheckInBadge status={ci.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Détails</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Fréquence
                  </dt>
                  <dd className="mt-0.5">
                    {habit.frequency === "DAILY" ? "Tous les jours" : "Jours choisis"}{" "}
                    {habit.frequency === "SELECTED_DAYS" && habit.scheduledDays.length > 0
                      ? `(${habit.scheduledDays.map(dayName).join(", ")})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Heure
                  </dt>
                  <dd className="mt-0.5">
                    {habit.scheduledTime?.match(/\d{2}:\d{2}/)?.[0] ?? habit.scheduledTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Moment préféré
                  </dt>
                  <dd className="mt-0.5">
                    {preferredLabels[habit.preferredTime] ?? habit.preferredTime}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Gérer</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {habit.status === "ACTIVE" ? (
                <Button variant="outline" disabled={pause.isPending} onClick={() => pause.mutate()}>
                  <IconPlayerPause size={16} /> Mettre en pause
                </Button>
              ) : null}
              {habit.status === "PAUSED" ? (
                <Button
                  variant="outline"
                  disabled={resume.isPending}
                  onClick={() => resume.mutate()}
                >
                  <IconPlayerPlay size={16} /> Reprendre
                </Button>
              ) : null}
              {habit.status !== "ARCHIVED" ? (
                <Button
                  variant="destructive"
                  disabled={archive.isPending}
                  onClick={() => archive.mutate()}
                >
                  <IconArchive size={16} /> Archiver
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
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

function dayName(day: number): string {
  return ["", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][day] ?? "";
}
