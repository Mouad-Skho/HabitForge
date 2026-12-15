import { Flame, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { HabitCard } from "../components/HabitCard";
import { HeaderLeaves } from "../components/Botanical";
import { Spinner } from "../components/Spinner";
import { useAuth } from "../context/auth-context";
import { aiApi, dashboardApi, habitsApi } from "../lib/api";
import type { CheckInStatus } from "../types";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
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

  if (isLoading) return <Spinner label="Loading your dashboard..." />;
  if (isError || !data) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        Unable to load the dashboard.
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

  const firstName = user?.name?.split(" ")[0] ?? "there";
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-9">
      {/* Botanical header */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(112deg,#e8f5ec_0%,#f3faf6_46%,#ffffff_100%)] dark:bg-[linear-gradient(112deg,#16342a_0%,#13201a_58%,#161d19_100%)]"
        />
        <HeaderLeaves className="pointer-events-none absolute -right-12 -top-12 h-60 w-[28rem] text-leaf sm:-right-8 sm:-top-16 sm:h-72" />
        <div className="relative flex flex-col gap-5 px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-9">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary/80">
              {dateLabel}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Today</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {greeting()}, {firstName}.{" "}
              {data.todayPending > 0
                ? `${data.todayPending} habit${data.todayPending === 1 ? "" : "s"} waiting. A small step is enough to keep the momentum.`
                : "Everything is done for today. Enjoy the momentum and come back tomorrow."}
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0 self-start sm:self-auto">
            <Link to="/habits/new">
              <Plus size={16} /> New habit
            </Link>
          </Button>
        </div>
      </section>

      {/* Overview */}
      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="text-base font-semibold">Today&apos;s progress</CardTitle>
            <Badge variant="secondary" className="text-primary">
              {completion}%
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <ProgressRing value={completion} size={144}>
                <div className="text-center">
                  <p className="text-3xl font-semibold leading-none tabular-nums">
                    {completion}
                    <span className="text-base text-muted-foreground">%</span>
                  </p>
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    complete
                  </p>
                </div>
              </ProgressRing>

              <div className="w-full flex-1 space-y-3">
                <MetricRow label="Done" value={data.todayCompleted} highlight />
                <div className="h-px bg-border" />
                <MetricRow label="Pending" value={data.todayPending} />
                <div className="h-px bg-border" />
                <MetricRow label="Total" value={data.totalHabits} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Sparkles size={17} className="text-primary" /> Weekly review
              </CardTitle>
              <p className="mt-1.5 text-sm text-muted-foreground">
                AI coach
                {nudgeData
                  ? ` · week of ${new Intl.DateTimeFormat("en-US", {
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
              {nudgeData ? "Regenerate" : "Generate"}
            </Button>
          </CardHeader>
          <CardContent>
            {nudge.isPending ? (
              <Spinner label="The coach is reviewing your week..." />
            ) : nudgeData ? (
              <div className="space-y-5">
                {weeklyTracked > 0 ? (
                  <div className="rounded-xl border border-border bg-surface-2 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Weekly activity</span>
                      <span className="tabular-nums text-foreground">{weeklyPct}%</span>
                    </div>
                    <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-primary transition-[width] duration-700 ease-out"
                        style={{ width: `${weeklyPct}%` }}
                      />
                      <div
                        className="h-full bg-highlight/40"
                        style={{ width: `${100 - weeklyPct}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-primary" />
                        <span className="tabular-nums text-foreground">{weeklyCompleted}</span>{" "}
                        completed
                      </span>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-highlight/40" />
                        <span className="tabular-nums text-foreground">{weeklyMissed}</span> missed
                      </span>
                    </div>
                  </div>
                ) : null}

                {nudgeData.highlights.length > 0 ? (
                  <ul className="space-y-2.5 text-sm">
                    {nudgeData.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span className="text-foreground/90">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {nudgeData.frictionPoints.length > 0 ? (
                  <div className="rounded-xl border border-highlight/20 bg-highlight/5 p-3.5 text-sm text-highlight">
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-highlight">
                      Friction points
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
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      Actions for next week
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
              <div className="rounded-xl border border-dashed border-border bg-surface-2 p-5">
                <p className="text-sm text-muted-foreground">
                  Generate your first review: the AI coach will analyze your check-ins and suggest
                  concrete actions for the week ahead.
                </p>
              </div>
            )}

            {nudge.isError ? (
              <p className="mt-3 text-sm text-destructive">
                {nudge.error?.message ?? "Generating the review failed."}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      {/* Stat strip */}
      <section className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card">
        <StatCell label="Habits" value={data.totalHabits} />
        <StatCell label="Best streak" value={`${data.bestCurrentStreak} d`} highlight />
        <StatCell label="Completion" value={`${completion}%`} />
      </section>

      {checkIn.isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {checkIn.error?.message ?? "Check-in failed. Please try again."}
        </div>
      ) : null}

      {/* Habits */}
      <section id="habits" className="scroll-mt-24">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Your ritual
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight">My habits</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/habits/new">
              <Plus size={15} /> Add
            </Link>
          </Button>
        </div>

        {data.habits.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Flame size={22} />
              </span>
              <p className="text-xl font-semibold">No habits yet.</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Start with a 2-minute action. That is enough to build momentum.
              </p>
              <Button asChild className="mt-2">
                <Link to="/habits/new">
                  <Plus size={16} /> Create my first habit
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
            ? "text-lg font-semibold tabular-nums text-highlight"
            : "text-lg font-semibold tabular-nums text-foreground"
        }
      >
        {value}
      </span>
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
        className={
          highlight
            ? "text-2xl font-semibold leading-none tabular-nums text-highlight sm:text-3xl"
            : "text-2xl font-semibold leading-none tabular-nums sm:text-3xl"
        }
      >
        {value}
      </p>
      <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
