import type { CheckIn, Habit } from "@prisma/client";

export function timeToHHmm(date: Date): string {
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function hhmmToDate(time: string): Date {
  const [hours, minutes] = time.split(":").map((part) => Number(part));
  return new Date(Date.UTC(1970, 0, 1, hours ?? 0, minutes ?? 0, 0));
}

export function serializeHabit(habit: Habit) {
  return {
    id: habit.id,
    title: habit.title,
    goal: habit.goal,
    frequency: habit.frequency,
    scheduledDays: habit.scheduledDays,
    scheduledTime: timeToHHmm(habit.scheduledTime),
    preferredTime: habit.preferredTime,
    status: habit.status,
    currentStreak: habit.currentStreak,
    bestStreak: habit.bestStreak,
    totalCheckIns: habit.totalCheckIns,
    categoryId: habit.categoryId,
    createdAt: habit.createdAt,
  };
}

export function serializeCheckIn(checkIn: CheckIn) {
  return {
    id: checkIn.id,
    habitId: checkIn.habitId,
    checkInDate: checkIn.checkInDate.toISOString(),
    status: checkIn.status,
    skipReason: checkIn.skipReason,
    reflectionNote: checkIn.reflectionNote,
    recordedAt: checkIn.recordedAt.toISOString(),
  };
}
