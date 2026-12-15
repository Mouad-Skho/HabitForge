import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "../../components/Spinner";
import { dashboardApi } from "../../lib/api";

export default function AnalyticsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.summary,
  });

  const completion =
    data && data.totalHabits > 0
      ? Math.round((data.todayCompleted / data.totalHabits) * 100)
      : 0;

  return (
    <div className="space-y-7">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Insights
        </p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">Analytics</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          A quick snapshot of how your habits are going.
        </p>
      </section>

      {isLoading ? <Spinner label="Loading analytics..." /> : null}

      {isError || (!isLoading && !data) ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Unable to load analytics.
        </div>
      ) : null}

      {data ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total habits" value={data.totalHabits} />
            <StatCard label="Completed today" value={data.todayCompleted} accent />
            <StatCard label="Pending today" value={data.todayPending} />
            <StatCard label="Best streak" value={`${data.bestCurrentStreak} d`} accent />
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Completion today</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {data.todayCompleted} of {data.totalHabits} habits done
                </span>
                <span className="font-semibold tabular-nums text-primary">{completion}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary">
                <BarChart3 size={22} />
              </span>
              <p className="text-base font-semibold">Detailed charts are on the way.</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Trends, streaks and weekly breakdowns will appear here soon.
              </p>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <Card className="p-5">
      <p
        className={
          accent
            ? "text-2xl font-semibold leading-none tabular-nums text-primary sm:text-3xl"
            : "text-2xl font-semibold leading-none tabular-nums sm:text-3xl"
        }
      >
        {value}
      </p>
      <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
    </Card>
  );
}
