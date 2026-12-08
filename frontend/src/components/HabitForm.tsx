import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Habit, HabitFrequency, HabitInput, PreferredTime } from "../types";

const DAYS = [
  { value: 1, label: "Lun" },
  { value: 2, label: "Mar" },
  { value: 3, label: "Mer" },
  { value: 4, label: "Jeu" },
  { value: 5, label: "Ven" },
  { value: 6, label: "Sam" },
  { value: 7, label: "Dim" },
];

const PREFERRED: { value: PreferredTime; label: string }[] = [
  { value: "MORNING", label: "Matin" },
  { value: "AFTERNOON", label: "Après-midi" },
  { value: "EVENING", label: "Soir" },
];

function toTimeInput(value: string | undefined): string {
  if (!value) return "08:00";
  const match = value.match(/(\d{2}:\d{2})/);
  return match?.[1] ?? "08:00";
}

interface Props {
  initial?: Habit;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (input: HabitInput) => void;
}

export function HabitForm({ initial, submitting, submitLabel, onSubmit }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [goal, setGoal] = useState(initial?.goal ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(initial?.frequency ?? "DAILY");
  const [scheduledDays, setScheduledDays] = useState<number[]>(initial?.scheduledDays ?? []);
  const [scheduledTime, setScheduledTime] = useState(toTimeInput(initial?.scheduledTime));
  const [preferredTime, setPreferredTime] = useState<PreferredTime>(
    initial?.preferredTime ?? "MORNING",
  );

  function toggleDay(day: number) {
    setScheduledDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({
      title: title.trim(),
      goal: goal.trim(),
      frequency,
      scheduledDays: frequency === "DAILY" ? [] : scheduledDays,
      scheduledTime,
      preferredTime,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2.5">
        <Label htmlFor="habit-title">Titre</Label>
        <Input
          id="habit-title"
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex : Lire 10 pages"
        />
      </div>

      <div className="space-y-2.5">
        <Label htmlFor="habit-goal">Objectif</Label>
        <Textarea
          id="habit-goal"
          required
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Pourquoi cette habitude ? Que veux-tu accomplir ?"
        />
      </div>

      <div className="space-y-2.5">
        <Label htmlFor="habit-frequency">Fréquence</Label>
        <Select
          id="habit-frequency"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
        >
          <option value="DAILY">Tous les jours</option>
          <option value="SELECTED_DAYS">Jours choisis</option>
        </Select>
      </div>

      {frequency === "SELECTED_DAYS" ? (
        <div className="space-y-2.5">
          <Label>Jours</Label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => {
              const active = scheduledDays.includes(day.value);
              return (
                <Button
                  key={day.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="min-w-11"
                  onClick={() => toggleDay(day.value)}
                >
                  {day.label}
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2.5">
          <Label htmlFor="habit-time">Heure</Label>
          <Input
            id="habit-time"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
          />
        </div>
        <div className="space-y-2.5">
          <Label htmlFor="habit-moment">Moment préféré</Label>
          <Select
            id="habit-moment"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value as PreferredTime)}
          >
            {PREFERRED.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-end border-t border-border/70 pt-5">
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? "Enregistrement..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
