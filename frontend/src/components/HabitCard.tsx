import { IconFlame } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate text-base">
              <Link to={`/habits/${habit.id}`} className="hover:underline">
                {habit.title}
              </Link>
            </CardTitle>
            <CardDescription className="mt-1 line-clamp-2">{habit.goal}</CardDescription>
          </div>
          <CheckInBadge status={habit.todayStatus} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            <IconFlame size={12} /> {habit.currentStreak} j
          </Badge>
          <Badge variant="outline">Record {habit.bestStreak}</Badge>
          <Badge variant="outline">{whenLabels[habit.preferredTime]}</Badge>
        </div>

        {habit.canCheckIn ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="success"
              disabled={busy}
              onClick={() => onCheckIn("FULL_COMPLETED")}
            >
              Complété
            </Button>
            <Button
              size="sm"
              variant="teal"
              disabled={busy}
              onClick={() => onCheckIn("STARTER_COMPLETED")}
            >
              Starter 2 min
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onCheckIn("SKIPPED")}
            >
              Passer
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Journée validée — reviens demain.</p>
        )}
      </CardContent>
    </Card>
  );
}
