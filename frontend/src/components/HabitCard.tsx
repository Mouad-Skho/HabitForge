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
  MORNING: "Matin",
  AFTERNOON: "Après-midi",
  EVENING: "Soir",
};

export function HabitCard({ habit, busy, onCheckIn }: Props) {
  return (
    <Card className="group relative flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_28px_56px_-34px_rgba(0,0,0,0.95)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate text-[17px]">
              <Link
                to={`/habits/${habit.id}`}
                className="transition-colors hover:text-lime"
              >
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
          <Badge variant="secondary" className="gap-1 text-foreground">
            <Flame size={12} className="text-lime" />
            <span className="tabular-nums">{habit.currentStreak}</span> j
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            Record {habit.bestStreak}
          </Badge>
          <Badge variant="outline">{whenLabels[habit.preferredTime]}</Badge>
        </div>

        {habit.canCheckIn ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() => onCheckIn("FULL_COMPLETED")}
            >
              <Check size={14} /> Complété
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
              Passer
            </Button>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="grid size-5 place-items-center rounded-full bg-lime/10 text-lime">
              <Check size={12} />
            </span>
            Journée validée — reviens demain.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
