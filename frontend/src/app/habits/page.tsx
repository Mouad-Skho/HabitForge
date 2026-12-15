import { Flame, Plus, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HabitStatusBadge } from "../../components/StatusBadge";
import { Spinner } from "../../components/Spinner";
import { habitsApi } from "../../lib/api";

const frequencyLabels = {
  DAILY: "Daily",
  SELECTED_DAYS: "Selected days",
} as const;

export default function HabitsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["habits"],
    queryFn: habitsApi.list,
  });

  const habits = data?.habits ?? [];

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Your ritual
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">Habits</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Every habit you are building, in one place.
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link to="/habits/new">
            <Plus size={16} /> New habit
          </Link>
        </Button>
      </section>

      {isLoading ? <Spinner label="Loading your habits..." /> : null}

      {isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Unable to load your habits.
        </div>
      ) : null}

      {!isLoading && !isError && habits.length === 0 ? (
        <Card className="border-dashed">
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary">
              <Target size={22} />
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
          </div>
        </Card>
      ) : null}

      {habits.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {habits.map((habit) => (
            <Card
              key={habit.id}
              className="p-5 transition-colors hover:border-muted-foreground/30"
            >
              <Link to={`/habits/${habit.id}`} className="block">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="truncate text-lg font-semibold transition-colors hover:text-primary">
                    {habit.title}
                  </h2>
                  <HabitStatusBadge status={habit.status} />
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {habit.goal}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="gap-1">
                    <Flame size={12} className="text-highlight" />
                    <span className="tabular-nums text-highlight">{habit.currentStreak}</span> days
                  </Badge>
                  <Badge variant="outline" className="tabular-nums">
                    Record {habit.bestStreak}
                  </Badge>
                  <Badge variant="outline">{frequencyLabels[habit.frequency]}</Badge>
                </div>
              </Link>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
