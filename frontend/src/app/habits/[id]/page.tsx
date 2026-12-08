import {
  Archive,
  ArrowLeft,
  Check,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "../../../components/Spinner";
import { CheckInBadge, HabitStatusBadge } from "../../../components/StatusBadge";
import { aiApi, habitsApi } from "../../../lib/api";
import { cn } from "@/lib/utils";
import type { CheckIn, CheckInStatus, PreferredTime } from "../../../types";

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
      <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        Habitude introuvable.
      </div>
    );
  }

  const { habit, checkIns, starterAction } = data;
  const canCheckIn = habit.status === "ACTIVE";

  return (
    <div className="space-y-7 animate-fade-up">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> Retour au tableau de bord
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-balance text-4xl leading-tight">{habit.title}</h1>
            <HabitStatusBadge status={habit.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {habit.goal}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link to={`/habits/${habit.id}/edit`}>
            <Pencil size={15} /> Modifier
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border/70 rounded-2xl border border-border/80 bg-card/50">
        <StatCell label="Série actuelle" value={`${habit.currentStreak} j`} highlight />
        <StatCell label="Record" value={`${habit.bestStreak} j`} />
        <StatCell label="Check-ins" value={habit.totalCheckIns} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 font-display text-2xl font-normal">
                  <Sparkles size={18} className="text-lime" /> Action de démarrage
                </CardTitle>
                <CardDescription className="mt-1.5">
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
                <RefreshCw size={14} className={generate.isPending ? "animate-spin" : ""} />
                {starterAction ? "Régénérer" : "Générer"}
              </Button>
            </CardHeader>
            <CardContent>
              {generate.isPending ? (
                <Spinner label="Le coach prépare ton action..." />
              ) : starterAction ? (
                <div className="space-y-3">
                  <p className="text-lg leading-snug text-foreground">{starterAction.actionText}</p>
                  {starterAction.explanation ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {starterAction.explanation}
                    </p>
                  ) : null}
                  {starterAction.nextStep ? (
                    <p className="rounded-xl border border-border/70 bg-surface-2/60 px-3.5 py-2.5 text-sm">
                      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        Prochaine étape
                      </span>
                      <br />
                      <span className="text-foreground/90">{starterAction.nextStep}</span>
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border/80 bg-surface-2/40 p-5">
                  <p className="text-sm text-muted-foreground">
                    Aucune action générée. Clique sur « Générer » pour obtenir une micro-action de 2
                    minutes. Un modèle de secours prend le relais si l&apos;IA est indisponible.
                  </p>
                </div>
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
                <CardTitle className="font-display text-2xl font-normal">Check-in du jour</CardTitle>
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
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("FULL_COMPLETED")}
                  >
                    <Check size={14} /> Complété
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("STARTER_COMPLETED")}
                  >
                    Starter 2 min
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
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
              <CardTitle className="font-display text-2xl font-normal">Cette semaine</CardTitle>
              <CardDescription>Ta régularité des 7 derniers jours.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ActivityStrip checkIns={checkIns} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
                <LegendDot className="bg-lime" label="Complet" />
                <LegendDot className="bg-sky-400" label="Starter" />
                <LegendDot className="bg-amber-400" label="Passé" />
                <LegendDot className="bg-destructive" label="Manqué" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl font-normal">Historique récent</CardTitle>
            </CardHeader>
            <CardContent>
              {checkIns.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Aucun check-in pour l&apos;instant.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {checkIns.map((ci) => (
                    <li key={ci.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm text-foreground/90">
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
              <CardTitle className="font-display text-xl font-normal">Détails</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Fréquence
                  </dt>
                  <dd className="mt-1 text-foreground/90">
                    {habit.frequency === "DAILY" ? "Tous les jours" : "Jours choisis"}{" "}
                    {habit.frequency === "SELECTED_DAYS" && habit.scheduledDays.length > 0
                      ? `(${habit.scheduledDays.map(dayName).join(", ")})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Heure
                  </dt>
                  <dd className="mt-1 text-foreground/90">
                    {habit.scheduledTime?.match(/\d{2}:\d{2}/)?.[0] ?? habit.scheduledTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Moment préféré
                  </dt>
                  <dd className="mt-1 text-foreground/90">
                    {preferredLabels[habit.preferredTime] ?? habit.preferredTime}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl font-normal">Gérer</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {habit.status === "ACTIVE" ? (
                <Button variant="outline" disabled={pause.isPending} onClick={() => pause.mutate()}>
                  <Pause size={16} /> Mettre en pause
                </Button>
              ) : null}
              {habit.status === "PAUSED" ? (
                <Button
                  variant="outline"
                  disabled={resume.isPending}
                  onClick={() => resume.mutate()}
                >
                  <Play size={16} /> Reprendre
                </Button>
              ) : null}
              {habit.status !== "ARCHIVED" ? (
                <Button
                  variant="outline"
                  disabled={archive.isPending}
                  onClick={() => archive.mutate()}
                  className="border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Archive size={16} /> Archiver
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function StatCell({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="px-4 py-5 text-center sm:px-6">
      <p
        className={cn(
          "font-display text-2xl leading-none tabular-nums sm:text-3xl",
          highlight ? "text-lime" : "text-foreground",
        )}
      >
        {value}
      </p>
      <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", className)} />
      {label}
    </span>
  );
}

const statusCellStyles: Record<CheckInStatus, string> = {
  FULL_COMPLETED: "border-lime/40 bg-lime/20 text-lime",
  STARTER_COMPLETED: "border-sky-400/30 bg-sky-400/15 text-sky-200",
  SKIPPED: "border-amber-400/30 bg-amber-400/15 text-amber-200",
  MISSED: "border-destructive/30 bg-destructive/15 text-red-200",
  SCHEDULED_OFF: "border-border bg-secondary/50 text-muted-foreground",
};

const statusTitles: Record<CheckInStatus, string> = {
  FULL_COMPLETED: "Complet",
  STARTER_COMPLETED: "Starter",
  SKIPPED: "Passé",
  MISSED: "Manqué",
  SCHEDULED_OFF: "Repos",
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function ActivityStrip({ checkIns }: { checkIns: CheckIn[] }) {
  const byDay = new Map<string, CheckInStatus>();
  for (const ci of checkIns) {
    byDay.set(ci.checkInDate.slice(0, 10), ci.status);
  }

  const today = new Date();
  const todayKey = dateKey(today);
  const days: Date[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }

  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((d) => {
        const key = dateKey(d);
        const status = byDay.get(key) ?? null;
        const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "short" })
          .format(d)
          .replace(".", "");
        return (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {weekday}
            </span>
            <div
              title={status ? statusTitles[status] : "Aucun check-in"}
              className={cn(
                "grid h-11 w-full place-items-center rounded-xl border text-sm tabular-nums",
                status ? statusCellStyles[status] : "border-border bg-secondary/50 text-muted-foreground",
                key === todayKey ? "ring-1 ring-lime/50" : "",
              )}
            >
              {d.getDate()}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function dayName(day: number): string {
  return ["", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][day] ?? "";
}
