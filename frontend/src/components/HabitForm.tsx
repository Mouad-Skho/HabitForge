import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Habit, HabitFrequency, HabitInput, PreferredTime } from "../types";

const DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

const PREFERRED: { value: PreferredTime; label: string }[] = [
  { value: "MORNING", label: "Morning" },
  { value: "AFTERNOON", label: "Afternoon" },
  { value: "EVENING", label: "Evening" },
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
      <div className="space-y-2">
        <Label htmlFor="habit-title">Title</Label>
        <Input
          id="habit-title"
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="E.g. Read 10 pages"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="habit-goal">Goal</Label>
        <Textarea
          id="habit-goal"
          required
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Why this habit? What do you want to achieve?"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="habit-frequency">Frequency</Label>
        <Select
          id="habit-frequency"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
        >
          <option value="DAILY">Every day</option>
          <option value="SELECTED_DAYS">Selected days</option>
        </Select>
      </div>

      {frequency === "SELECTED_DAYS" ? (
        <div className="space-y-2">
          <Label>Days</Label>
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
        <div className="space-y-2">
          <Label htmlFor="habit-time">Time</Label>
          <Input
            id="habit-time"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="habit-moment">Preferred time</Label>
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

      <div className="flex items-center justify-end border-t border-border pt-5">
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
