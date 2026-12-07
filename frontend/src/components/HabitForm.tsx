import { useState } from "react";
import type { FormEvent } from "react";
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

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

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
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Titre</label>
        <input
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex : Lire 10 pages"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Objectif</label>
        <textarea
          required
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Pourquoi cette habitude ? Que veux-tu accomplir ?"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Fréquence</label>
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
          className={inputClass}
        >
          <option value="DAILY">Tous les jours</option>
          <option value="SELECTED_DAYS">Jours choisis</option>
        </select>
      </div>

      {frequency === "SELECTED_DAYS" ? (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Jours</label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => {
              const active = scheduledDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Heure</label>
          <input
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Moment préféré</label>
          <select
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value as PreferredTime)}
            className={inputClass}
          >
            {PREFERRED.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        {submitting ? "Enregistrement..." : submitLabel}
      </button>
    </form>
  );
}
