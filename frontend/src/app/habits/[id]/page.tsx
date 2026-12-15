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
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  EVENING: "Evening",
};

const sourceLabels: Record<string, string> = {
  AI: "AI",
  TEMPLATE: "Fallback template",
  USER: "Personalized",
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

  if (isLoading) return <Spinner label="Loading..." />;
  if (isError || !data) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        Habit not found.
      </div>
    );
  }

  const { habit, checkIns, starterAction } = data;
  const canCheckIn = habit.status === "ACTIVE";

  return (
    <div className="space-y-7">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> Back to Today
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {habit.title}
            </h1>
            <HabitStatusBadge status={habit.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {habit.goal}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link to={`/habits/${habit.id}/edit`}>
            <Pencil size={15} /> Edit
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card">
        <StatCell label="Current streak" value={`${habit.currentStreak} d`} highlight />
        <StatCell label="Record" value={`${habit.bestStreak} d`} />
        <StatCell label="Check-ins" value={habit.totalCheckIns} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <Sparkles size={17} className="text-primary" /> Starter action
                </CardTitle>
                <CardDescription className="mt-1.5">
                  2 minutes ·{" "}
                  {starterAction
                    ? sourceLabels[starterAction.source] ?? starterAction.source
                    : "AI coach"}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => generate.mutate()}
                disabled={generate.isPending}
              >
                <RefreshCw size={14} className={generate.isPending ? "animate-spin" : ""} />
                {starterAction ? "Regenerate" : "Generate"}
              </Button>
            </CardHeader>
            <CardContent>
              {generate.isPending ? (
                <Spinner label="The coach is preparing your action..." />
              ) : starterAction ? (
                <div className="space-y-3">
                  <p className="text-lg leading-snug text-foreground">{starterAction.actionText}</p>
                  {starterAction.explanation ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {starterAction.explanation}
                    </p>
                  ) : null}
                  {starterAction.nextStep ? (
                    <p className="rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm">
                      <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                        Next step
                      </span>
                      <br />
                      <span className="text-foreground/90">{starterAction.nextStep}</span>
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-surface-2 p-5">
                  <p className="text-sm text-muted-foreground">
                    No action generated yet. Click “Generate” to get a 2-minute micro-action. A
                    fallback template takes over if the AI is unavailable.
                  </p>
                </div>
              )}
              {generate.isError ? (
                <p className="mt-3 text-sm text-destructive">
                  {generate.error?.message ?? "Generation failed."}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {canCheckIn ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Today&apos;s check-in</CardTitle>
                <CardDescription>
                  Mark your action as done as soon as you complete it, even on low-energy days.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  rows={2}
                  value={reflectionNote}
                  onChange={(e) => setReflectionNote(e.target.value)}
                  placeholder="Reflection note (optional)"
                />
                {checkIn.isError ? (
                  <p className="text-sm text-destructive">
                    {checkIn.error?.message ?? "Check-in failed."}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={checkIn.isPending}
                    onClick={() => checkIn.mutate("FULL_COMPLETED")}
                  >
                    <Check size={14} /> Done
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
                    Skip
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">This week</CardTitle>
              <CardDescription>Your consistency over the last 7 days.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ActivityStrip checkIns={checkIns} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
                <LegendDot className="bg-primary" label="Complete" />
                <LegendDot className="bg-sky-500" label="Starter" />
                <LegendDot className="bg-highlight" label="Skipped" />
                <LegendDot className="bg-destructive" label="Missed" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Recent history</CardTitle>
            </CardHeader>
            <CardContent>
              {checkIns.length === 0 ? (
                <p className="text-sm text-muted-foreground">No check-ins yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {checkIns.map((ci) => (
                    <li key={ci.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm text-foreground/90">
                          {new Date(ci.checkInDate).toLocaleDateString("en-US", {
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
              <CardTitle className="text-base font-semibold">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Frequency
                  </dt>
                  <dd className="mt-1 text-foreground/90">
                    {habit.frequency === "DAILY" ? "Every day" : "Selected days"}{" "}
                    {habit.frequency === "SELECTED_DAYS" && habit.scheduledDays.length > 0
                      ? `(${habit.scheduledDays.map(dayName).join(", ")})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Time
                  </dt>
                  <dd className="mt-1 text-foreground/90">
                    {habit.scheduledTime?.match(/\d{2}:\d{2}/)?.[0] ?? habit.scheduledTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Preferred time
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
              <CardTitle className="text-base font-semibold">Manage</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {habit.status === "ACTIVE" ? (
                <Button variant="outline" disabled={pause.isPending} onClick={() => pause.mutate()}>
                  <Pause size={16} /> Pause
                </Button>
              ) : null}
              {habit.status === "PAUSED" ? (
                <Button
                  variant="outline"
                  disabled={resume.isPending}
                  onClick={() => resume.mutate()}
                >
                  <Play size={16} /> Resume
                </Button>
              ) : null}
              {habit.status !== "ARCHIVED" ? (
                <Button
                  variant="outline"
                  disabled={archive.isPending}
                  onClick={() => archive.mutate()}
                  className="border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive"
                >
                  <Archive size={16} /> Archive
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
          "text-2xl font-semibold leading-none tabular-nums sm:text-3xl",
          highlight ? "text-highlight" : "text-foreground",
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
  FULL_COMPLETED: "border-primary/25 bg-primary/10 text-primary",
  STARTER_COMPLETED: "border-sky-600/25 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:text-sky-300",
  SKIPPED: "border-highlight/25 bg-highlight/10 text-highlight",
  MISSED: "border-destructive/25 bg-destructive/10 text-destructive",
  SCHEDULED_OFF: "border-border bg-secondary text-muted-foreground",
};

const statusTitles: Record<CheckInStatus, string> = {
  FULL_COMPLETED: "Complete",
  STARTER_COMPLETED: "Starter",
  SKIPPED: "Skipped",
  MISSED: "Missed",
  SCHEDULED_OFF: "Rest",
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
        const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" })
          .format(d)
          .replace(".", "");
        return (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {weekday}
            </span>
            <div
              title={status ? statusTitles[status] : "No check-in"}
              className={cn(
                "grid h-11 w-full place-items-center rounded-xl border text-sm tabular-nums",
                status ? statusCellStyles[status] : "border-border bg-secondary text-muted-foreground",
                key === todayKey ? "ring-1 ring-primary/40" : "",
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
  return ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][day] ?? "";
}
