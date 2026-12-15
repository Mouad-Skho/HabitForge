import { Check, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CheckInStatus, HabitToday, PreferredTime } from "../types";
import { CheckInBadge } from "./StatusBadge";

interface Props {
  habit: HabitToday;
  busy: boolean;
  onCheckIn: (status: CheckInStatus) => void;
}

const whenLabels: Record<PreferredTime, string> = {
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  EVENING: "Evening",
};

export function HabitCard({ habit, busy, onCheckIn }: Props) {
  return (
    <Card className="flex flex-col justify-between transition-colors hover:border-muted-foreground/30">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate text-[17px]">
              <Link to={`/habits/${habit.id}`} className="transition-colors hover:text-primary">
                {habit.title}
              </Link>
            </CardTitle>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {habit.goal}
            </p>
          </div>
          <CheckInBadge status={habit.todayStatus} />
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            <Flame size={12} className="text-highlight" />
            <span className="tabular-nums text-highlight">{habit.currentStreak}</span> days
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            Record {habit.bestStreak}
          </Badge>
          <Badge variant="outline">{whenLabels[habit.preferredTime]}</Badge>
        </div>

        {habit.canCheckIn ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={busy} onClick={() => onCheckIn("FULL_COMPLETED")}>
              <Check size={14} /> Done
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onCheckIn("STARTER_COMPLETED")}
            >
              Starter 2 min
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => onCheckIn("SKIPPED")}
            >
              Skip
            </Button>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-primary">
              <Check size={12} />
            </span>
            Day complete — see you tomorrow.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
